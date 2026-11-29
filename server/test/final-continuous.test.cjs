'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createRuntime } = require('../lib/runtime.cjs');
const { prepareView } = require('../lib/gateway.cjs');

function fixture() {
  const r = createRuntime(), c = r.context;
  const s = r.start(r.preset('KABUTOMUSHI'), r.preset('OKAMAKIRI'), () => 0);
  s.phase = 'MAIN_PHASE';
  s.turnNumber = 3;
  s.activePlayerId = 'P1';
  s.pendingEffect = null;
  for (const pid of s.playerOrder) {
    for (const zone of ['field','food','hand','discard']) s.player(pid)[zone] = [];
    s.player(pid).availableCost = 12;
  }
  function put(pid, id, zone, faceDown = false) {
    const d = c.getCardDefinition(id);
    assert.ok(d, id + " must be registered for battle");
    const card = new c.CardInstance({ cardId:id, ownerId:pid, controllerId:pid,
      instanceId:s.nextInstanceId(), zone, faceDown, baseHp:d.baseHp, currentHp:d.baseHp });
    s.player(pid)[zone.toLowerCase()].push(card);
    return card;
  }
  return { r, c, s, put };
}

function cpu(context,pid) {
  const src = require('node:fs').readFileSync(require.resolve('../../js/engine/cpu-agent.js'),'utf8');
  require('node:vm').runInContext(src,context);
  return new context.CpuAgent(pid,{rng:()=>0});
}

test('SET8-033 discounts before entry and changes both food zones while active', () => {
  const {r,c,s,put} = fixture();
  const green = 'set6_045';
  const a = put('P1','set8_033','HAND');
  const b = put('P1','set8_033','HAND');
  for(let i=0;i<5;i++) put('P1',green,'FOOD', i===4);
  const blue = put('P2','set5_020','FOOD');
  blue.runtimeFlags.colorOverride = 'RED';
  const cost = () => c.getEffectiveCardCost(s,'P1',c.getCardDefinition(b.cardId));
  assert.equal(cost(),3);
  const agent=cpu(c,'P1');
  const summon=agent.decideMainPhaseAction(s);
  assert.equal(summon.type,'SUMMON');
  assert.equal(agent.executeAction(s,summon),true);
  assert.equal(s.player('P1').availableCost,9);
  assert.equal(cost(),5);
  const restored = r.restore(s);
  for (const viewer of ['P1','P2','SPECTATOR']) {
    const {view} = prepareView(r,restored,viewer);
    assert.equal(view.players.P2.food[0].color,'COLORLESS');
    assert.equal(view.players.P1.food[0].color,'COLORLESS');
    assert.equal(view.players.P1.food[4].color,undefined);
  }
  a.faceDown=true;
  assert.equal(cost(),3);
  assert.equal(c.getEffectiveColor(blue,s),'RED');
  a.faceDown=false;
  assert.equal(cost(),5);
  a.runtimeFlags.suppressKeywordSkills=true;
  assert.equal(cost(),3);
  delete a.runtimeFlags.suppressKeywordSkills;
  c.moveCard(s,a.instanceId,'FIELD','DISCARD');
  assert.equal(cost(),3);
});

test('SET8-034 doubles the first stat-changing spell per stay, across turns and JSON restore', () => {
  const {r,c,s,put} = fixture();
  const a = put('P1','set8_034','FIELD'), b = put('P1','set8_034','FIELD');
  const protection = put('P1','set4_061','HAND'), gold = put('P1','set2_054','HAND');
  const swarm = put('P1','batta_no_kyousou','HAND'), hp = put('P1','set8_064','HAND');
  c.useSpell(s,'P1',protection.instanceId,a.instanceId);
  c.useSpell(s,'P1',gold.instanceId,a.instanceId);
  assert.equal(c.getEffectiveAP(s,a,300),1300);
  const restored = r.restore(s);
  restored.turnNumber += 2;
  restored.player('P1').availableCost = 12;
  c.useSpell(restored,'P1',swarm.instanceId);
  const field = restored.player('P1').field;
  assert.deepEqual(Array.from(field,x=>c.getEffectiveAP(restored,x,300)),[500,700]);
  c.moveCard(restored,a.instanceId,'FIELD','HAND');
  c.summonInsect(restored,'P1',a.instanceId);
  c.useSpell(restored,'P1',hp.instanceId,a.instanceId);
  const card = prepareView(r,restored,'SPECTATOR').view.players.P1.field.find(x=>x.maxHp>300);
  assert.equal(card.currentHp,1900);
  assert.equal(card.maxHp,1900);
});

test('SET5-052 thresholds preserve damage, snapshot copied stats, and check lethal only after atomic swaps', () => {
  const {r,c,s,put} = fixture();
  const host=put('P1','set6_045','FIELD'), other=put('P1','set5_020','FIELD');
  const mirror=put('P1','set5_052','HAND'), copy=put('P1','set4_053','HAND');
  for(let i=0;i<5;i++) put('P1','set1_003','FOOD',i===0);
  const sixth=put('P1','set1_003','DISCARD'), replacement=put('P1','set1_003','DISCARD');
  assert.deepEqual(Array.from(c.getEnhancementTargetCandidates(s,'P1',mirror.instanceId),x=>x.instanceId),[host.instanceId]);
  c.useEnhancement(s,'P1',mirror.instanceId,host.instanceId);
  c.useEnhancement(s,'P1',copy.instanceId,other.instanceId,null,{copySourceId:mirror.instanceId});
  assert.equal(host.currentHp,host.baseHp+400);
  assert.equal(other.currentHp,other.baseHp+400);
  host.currentHp=100;
  c.moveCard(s,sixth.instanceId,'DISCARD','FOOD');
  assert.equal(c.getEffectiveAP(s,host,0),800);
  assert.equal(host.currentHp,500);
  assert.equal(c.getEffectiveAP(s,other,0),400);
  assert.equal(other.currentHp,other.baseHp+400);
  host.currentHp=300;
  c.batchMoveCards(s,[{instanceId:sixth.instanceId,from:'FOOD',to:'DISCARD'},{instanceId:replacement.instanceId,from:'DISCARD',to:'FOOD'}]);
  assert.equal(host.currentHp,300);
  const restored=r.restore(s);
  const territory=restored.player('P1').territory.length;
  c.moveCard(restored,replacement.instanceId,'FOOD','DISCARD');
  assert.equal(c.findAnywhere(restored,host.instanceId).zone,'DISCARD');
  assert.equal(restored.player('P1').territory.length,territory);
  assert.equal(restored.pendingEffect,null);
});

test('SET5-052 may attach to temporarily green host and is discarded when green expires', () => {
  const {c,s,put} = fixture();
  const host=put('P1','set5_020','FIELD'), mirror=put('P1','set5_052','HAND');
  host.runtimeFlags.colorOverride='GREEN';
  host.runtimeFlags.colorOverrideUntil='UNTIL_END_OF_TURN';
  const agent=cpu(c,'P1'), action=agent.decideMainPhaseAction(s);
  assert.equal(action.type,'USE_ENHANCEMENT');
  assert.equal(agent.executeAction(s,action),true);
  c.endTurn(s);
  assert.equal(mirror.zone,'DISCARD');
  assert.equal(host.currentHp,host.baseHp);
});

test('SET6-014 groups all active larval guards and loses its bonus lethally when the last cicada leaves', () => {
  const {r,c,s,put} = fixture();
  const first=put('P1','set6_014','HAND'), second=put('P1','set6_014','HAND');
  const cicada=put('P1','higurashi','HAND');
  put('P2','set1_003','FIELD');
  c.summonInsect(s,'P1',first.instanceId);
  assert.equal(first.currentHp,200);
  c.summonInsect(s,'P1',cicada.instanceId);
  c.summonInsect(s,'P1',second.instanceId);
  assert.equal(first.currentHp,300);
  assert.equal(second.currentHp,300);
  assert.equal(c.getEffectiveAP(s,first,200),300);
  s.activePlayerId='P2';
  const agent=cpu(c,'P2'), action=agent.decideMainPhaseAction(s);
  assert.ok([first.instanceId,second.instanceId].includes(action.targetInstanceId));
  const {view}=prepareView(r,s,'P2');
  const targets=new Set(view.actions.filter(x=>x.kind==='ATTACK').map(x=>x.targetRef));
  assert.deepEqual(targets,new Set(view.players.P1.field.filter(x=>x.cardId==='set6_014').map(x=>x.ref)));
  first.currentHp=100;
  const restored=r.restore(s);
  const territory=restored.player('P1').territory.length;
  c.destroyInsect(restored,cicada.instanceId,'EFFECT',null,null,{skipTerritoryDraw:true});
  assert.equal(c.findAnywhere(restored,first.instanceId).zone,'DISCARD');
  assert.equal(c.findAnywhere(restored,second.instanceId).instance.currentHp,200);
  assert.equal(restored.player('P1').territory.length,territory);
  assert.equal(restored.pendingEffect,null);
});

test('SET6-014 rechecks family visibility and survives simultaneous replacement of its support', () => {
  const {c,s,put}=fixture();
  const a=put('P1','set6_014','HAND'), cicada=put('P1','higurashi','FIELD');
  const replacement=put('P1','set1_052','HAND'), hide=put('P1','set3_053','HAND');
  c.summonInsect(s,'P1',a.instanceId);
  a.currentHp=100;
  c.batchMoveCards(s,[{instanceId:cicada.instanceId,from:'FIELD',to:'HAND'},{instanceId:replacement.instanceId,from:'HAND',to:'FIELD'}]);
  assert.equal(a.currentHp,100);
  c.useSpell(s,'P1',hide.instanceId,replacement.instanceId);
  assert.equal(a.zone,'DISCARD');
  assert.equal(replacement.faceDown,true);
  assert.equal(s.pendingEffect,null);
});

test('Suppression removes one larval bonus per host and retains each host damage', () => {
  const {c,s,put}=fixture();
  const a=put('P2','set6_014','HAND'), b=put('P2','set6_014','HAND');
  const suppress=put('P1','set8_063','HAND');
  put('P2','higurashi','FIELD');
  s.activePlayerId='P2';
  c.summonInsect(s,'P2',a.instanceId);
  c.summonInsect(s,'P2',b.instanceId);
  a.currentHp=110;b.currentHp=170;
  s.activePlayerId='P1';
  c.useSpell(s,'P1',suppress.instanceId);
  assert.deepEqual([a.currentHp,b.currentHp],[10,70]);
  assert.equal(c.getEffectiveAP(s,a,200),200);
});

test('SET5-052 observes a food enhancement forcibly attached to a different host', () => {
  const {c,s,put}=fixture();
  const mirrorHost=put('P1','set6_045','FIELD'), recipient=put('P1','set5_020','FIELD');
  const mirror=put('P1','set5_052','HAND'), deploy=put('P1','set4_062','HAND');
  const foodAttachment=put('P1','minomushi_no_kakuremino','FOOD');
  for(let i=0;i<5;i++) put('P1','set1_003','FOOD');
  c.useEnhancement(s,'P1',mirror.instanceId,mirrorHost.instanceId);
  mirrorHost.currentHp=200;
  c.useSpell(s,'P1',deploy.instanceId,[foodAttachment.instanceId]);
  c.resolveCardSelection(s,'P1',[recipient.instanceId],true);
  assert.equal(recipient.attachments[0].instanceId,foodAttachment.instanceId);
  assert.equal(mirrorHost.zone,'DISCARD');
});
