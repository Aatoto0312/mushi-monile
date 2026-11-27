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
