'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createRuntime, ROOT} = require('../lib/runtime.cjs');
const {prepareView, applyCapability} = require('../lib/gateway.cjs');

function game(){
  const r = createRuntime(), c = r.context, deck = r.preset('KABUTOMUSHI');
  const s = r.start(deck, deck, () => 0);
  s.turnNumber = 3; s.phase = 'MAIN_PHASE'; s.activePlayerId = 'P1';
  for (const pid of s.playerOrder) {
    const p = s.player(pid);
    for (const zone of ['field','hand','food','territory','discard']) p[zone] = [];
    p.availableCost = 10;
  }
  function put(id, zone='FIELD', pid='P1') {
    const def=c.getCardDefinition(id), card=new c.CardInstance({instanceId:s.nextInstanceId(),cardId:id,ownerId:pid,controllerId:pid,zone,baseHp:def.baseHp,currentHp:def.baseHp});
    s.player(pid)[zone.toLowerCase()].push(card);
    return card;
  }
  return {r,c,s,put};
}
function act(r,s,pid,kind,choose=()=>true){
  const {view,capabilities}=prepareView(r,s,pid);
  const action=view.actions.find(a=>a.kind===kind && choose(a));
  assert.ok(action,kind+' '+JSON.stringify(view.actions));
  return applyCapability(r,s,capabilities,action.id);
}
function cpu(r,pid){
  if (!r.context.CpuAgent) vm.runInContext(fs.readFileSync(path.join(ROOT,'js/engine/cpu-agent.js'),'utf8'),r.context);
  return new r.context.CpuAgent(pid,{rng:()=>0});
}
test('命燃の鬼火 adds 700 to HP/AP, prevents enemy spell damage and destruction, allows allied spells and attack damage',()=>{
  const {r,c,s,put}=game(), host=put('namitentou'), flame=put('set6_055','HAND'), allySpell=put('set6_061','DISCARD'), enemySpell=put('set6_061','DISCARD','P2');
  const next=act(r,s,'P1','ENHANCE'), active=next.player('P1').field[0], skill=c.getEffectiveAttackSkills(next,active)[0];
  assert.equal(active.currentHp,host.currentHp+700);
  assert.equal(c.getEffectiveAP(next,active,skill.baseAp,skill),skill.baseAp+700);
  assert.equal(next.player('P1').availableCost,9);
  function damage(source,type){c.applyDamage(next,source,active,100,type,source.instanceId,active.instanceId,{});}
  damage(enemySpell,'SPELL');
  c.destroyInsect(next,active.instanceId,'SPELL',enemySpell.instanceId);
  assert.equal(active.zone,'FIELD'); assert.equal(active.currentHp,host.currentHp+700);
  damage(allySpell,'SPELL'); damage(enemySpell,'ATTACK');
  assert.equal(active.currentHp,host.currentHp+500);
  c.destroyInsect(next,active.instanceId,'SPELL',allySpell.instanceId);
  assert.equal(active.zone,'DISCARD');
  assert.ok(next.player('P1').discard.some(x=>x.instanceId===flame.instanceId));
});
test('命燃の鬼火 is consumed once at the next opponent end, including after armor replacement and JSON restore',()=>{
  for (const armor of [false,true]) {
    const {r,c,s,put}=game(), host=put('namitentou'), flame=put('set6_055','HAND');
    if (armor) c.useEnhancement(s,'P1',put('set1_102','HAND').instanceId,host.instanceId);
    const agent=cpu(r,'P1'), choice=agent.decideMainPhaseAction(s);
    assert.equal(choice.instanceId,flame.instanceId); assert.ok(agent.executeAction(s,choice));
    let next=act(r,s,'P1','END');
    assert.equal(next.player('P1').field.length,1);
    function turnEnd(pid){
      for(const kind of ['DRAW','TO_SET','MAIN']) {
        if(prepareView(r,next,pid).view.actions.some(x=>x.kind===kind)) next=act(r,next,pid,kind);
      }
      next=act(r,next,pid,'END');
    }
    turnEnd('P2');
    assert.equal(next.player('P1').field.length,armor?1:0);
    if(armor){
      assert.deepEqual(Array.from(next.player('P1').field[0].attachments,a=>a.cardId),['set6_055']);
      turnEnd('P1');turnEnd('P2');
      assert.equal(next.player('P1').field.length,1);
    }
  }
});

test('草薙の紅剣 grants one immediate follow-up across duplicate swords; both attacks suppress territory draws',()=>{
  const {r,c,s,put}=game(), host=put('namitentou'), victim=put('namitentou','FIELD','P2');
  victim.currentHp=100;
  put('namitentou','TERRITORY','P2').faceDown=true;
  for(let i=0;i<2;i++) c.useEnhancement(s,'P1',put('set5_050','HAND').instanceId,host.instanceId);
  let next=act(r,s,'P1','ATTACK');
  assert.equal(next.player('P2').field.length,0);
  assert.equal(next.player('P2').territory.length,1);
  assert.equal(next.pendingEffect,null);
  const agent=cpu(r,'P1'), repeat=agent.decideMainPhaseAction(next);
  assert.equal(repeat.type,'ATTACK'); assert.ok(agent.executeAction(next,repeat));
  assert.equal(next.player('P2').territory.length,1);
  assert.equal(next.pendingEffect,null);
  assert.ok(!prepareView(r,next,'P1').view.actions.some(a=>a.kind==='ATTACK'));
});
test('草薙の紅剣 checks effective color, does not refresh a spent attacker, and expires when another action is taken',()=>{
  const {r,c,s,put}=game(), host=put('namitentou'), blue=put('kanabun'), sword=put('set5_050','HAND');
  assert.notEqual(c.getEffectiveColor(blue),'RED');
  assert.throws(()=>c.useEnhancement(s,'P1',sword.instanceId,blue.instanceId));
  blue.runtimeFlags.colorOverride='RED';blue.runtimeFlags.colorOverrideUntil='UNTIL_END_OF_TURN';
  c.useEnhancement(s,'P1',sword.instanceId,blue.instanceId);
  host.attackedThisTurn=true;
  c.useEnhancement(s,'P1',put('set5_050','HAND').instanceId,host.instanceId);
  assert.equal(c.getLegalAttackTargets(s,host.instanceId).length,0);
  put('namitentou','TERRITORY','P2');
  c.performAttack(s,blue.instanceId,null,'LEADER',c.getEffectiveAttackSkills(s,blue)[0].id);
  assert.ok(c.getLegalAttackTargets(s,blue.instanceId).length);
  c.useEnhancement(s,'P1',put('set1_102','HAND').instanceId,host.instanceId);
  assert.equal(c.getLegalAttackTargets(s,blue.instanceId).length,0);
  c.endTurn(s);assert.ok(s.player('P1').discard.some(x=>x.instanceId===sword.instanceId));
});

test('草薙の紅剣 permits four target hits over exactly two multi-target attacks',()=>{
  const {r,c,s,put}=game(), def=r.definitions.find(d=>d.name==='テナガカミキリ'), host=put(def.id);
  host.runtimeFlags.colorOverride='RED';
  c.useEnhancement(s,'P1',put('set5_050','HAND').instanceId,host.instanceId);
  const targets=[put('kabutomushi','FIELD','P2'),put('kabutomushi','FIELD','P2')];
  targets.forEach(t=>{t.baseHp=t.currentHp=3000;});
  const skill=c.getEffectiveAttackSkills(s,host).find(x=>x.name==='テナガ攻撃');
  let state=s;
  for(let i=0;i<2;i++){
    c.beginMultiTargetAttackSelection(state,host.instanceId,skill.id);
    state=r.restore(state);
    c.resolveCardSelection(state,'P1',targets.map(t=>t.instanceId),true);
  }
  assert.equal(state.battleEvents.filter(e=>e.type==='DAMAGE').length,4);
  assert.throws(()=>c.beginMultiTargetAttackSelection(state,host.instanceId,skill.id));
});

test('玉虫の色真似巻 uses two visible allies and copies the selected current color independently of later donor changes',()=>{
  const {r,c,s,put}=game(), host=put('namitentou'), scroll=put('set8_054','HAND');
  const enemy=put('kanabun','FIELD','P2'), hidden=put('kanabun');hidden.faceDown=true;
  assert.equal(c.getEnhancementTargetCandidates(s,'P1',scroll.instanceId).length,0);
  const donor=put('kanabun');donor.runtimeFlags.colorOverride='GREEN';
  let next=act(r,s,'P1','ENHANCE',a=>a.label.includes('ナミテントウ'));
  const {view,capabilities}=prepareView(r,next,'P1'), decision=view.decision;
  assert.equal(decision.options.length,1);assert.equal(prepareView(r,next,'SPECTATOR').view.decision,null);
  assert.throws(()=>c.resolveCardSelection(next,'P1',[enemy.instanceId],true));
  next=applyCapability(r,next,capabilities,decision.actionId,[decision.options[0].ref]);
  const equipped=next.player('P1').field[0];
  assert.equal(c.getEffectiveColor(equipped),'GREEN');
  c.moveCard(next,donor.instanceId,'FIELD','HAND',{playerId:'P1'});
  assert.equal(c.getEffectiveColor(equipped),'GREEN');
  assert.equal(next.player('P1').availableCost,10);
});
test('玉虫の色真似巻 CPU resolves or cancels stale private choice after JSON',()=>{
  for(const stale of [false,true]){
    const {r,c,s,put}=game(), host=put('namitentou'),donor=put('kanabun'), scroll=put('set8_054','HAND'),agent=cpu(r,'P1');
    assert.ok(agent.executeAction(s,agent.decideMainPhaseAction(s)));
    if(stale)c.moveCard(s,donor.instanceId,'FIELD','HAND',{playerId:'P1'});
    const next=r.restore(s);
    assert.ok(agent.executeAction(next,agent.getPendingAction(next)));
    assert.equal(next.pendingEffect,null);
    assert.equal(c.getEffectiveColor(next.player('P1').field[0]),stale?'RED':'BLUE');
    assert.equal(next.player('P1').hand.some(x=>x.instanceId===scroll.instanceId),stale);
  }
});

test('傀儡の冬虫夏草 revives only visible cost 3 or lower; the revived mantis attacks without its sacrifice at 500 AP',()=>{
  const {r,c,s,put}=game(), host=put('set1_020','DISCARD'), puppet=put('set8_053','HAND');
  put('kabutomushi','DISCARD');put('namitentou','DISCARD').faceDown=true;
  const enemy=put('kabutomushi','FIELD','P2');enemy.currentHp=enemy.baseHp=3000;
  let next=act(r,s,'P1','ENHANCE');
  const {view,capabilities}=prepareView(r,next,'P1'),decision=view.decision;
  assert.equal(decision.options.length,1);assert.equal(decision.options[0].name,'ハラビロカマキリ');
  next=applyCapability(r,next,capabilities,decision.actionId,[decision.options[0].ref]);
  const revived=next.player('P1').field[0];
  assert.equal(revived.currentHp,c.getCardDefinition(host.cardId).baseHp-100);
  assert.equal(revived.currentHp,c.calculateMaxHp(revived,next));
  const skill=c.getEffectiveAttackSkills(next,revived).find(x=>x.name==='共食い');
  assert.equal(c.getEffectiveAP(next,revived,skill.baseAp,skill),500);
  next=act(r,next,'P1','ATTACK',a=>a.label.includes('共食い'));
  assert.equal(next.pendingEffect,null);
  assert.equal(next.player('P1').field[0].attachments[0].instanceId,puppet.instanceId);
  const spell=put('set5_063','HAND');
  next.player('P1').hand.push(spell);
  c.useSpell(next,'P1',spell.instanceId);
  c.resolveCardSelection(next,'P1',[puppet.instanceId],true);
  assert.equal(next.player('P1').field.length,0);
  assert.ok(next.player('P1').discard.some(x=>x.instanceId===host.instanceId));
});
test('傀儡の冬虫夏草 CPU revival at 100 printed HP destroys the host and equipment with no territory draw',()=>{
  const {r,c,s,put}=game(), host=put('set8_029','DISCARD'), puppet=put('set8_053','HAND');
  put('namitentou','TERRITORY');const agent=cpu(r,'P1');
  assert.ok(agent.executeAction(s,agent.decideMainPhaseAction(s)));
  assert.equal(s.player('P1').field.length,0);
  assert.equal(s.player('P1').territory.length,1);
  assert.equal(s.player('P1').discard.length,2);
  assert.equal(s.pendingEffect,null);
  assert.equal(host.runtimeFlags.loseSkillEffects,undefined);
});

test('影武者の魔鏡 uses printed information, retains cost, damage and restrictions and forces attacks only onto targetable hosts',()=>{
  const {r,c,s,put}=game(), host=put('namitentou'), donor=put('set5_018'), spell=put('set8_051','HAND'), enemy=put('kabutomushi','FIELD','P2');
  const original=c.getCardDefinition(host.cardId), copied=c.getCardDefinition(donor.cardId);
  host.currentHp-=50;host.runtimeFlags.attackRestrictions=[{startTurn:3,endTurn:3}];
  donor.runtimeFlags.colorOverride='GREEN';donor.runtimeFlags.suppressKeywordSkills=true;
  let next=act(r,s,'P1','ENHANCE',a=>a.label.includes('ナミテントウ'));
  const agent=cpu(r,'P1');assert.ok(agent.executeAction(next,agent.getPendingAction(next)));
  const clone=next.player('P1').field[0], effective=c.getInstanceDefinition(clone);
  assert.equal(effective.name,copied.name); assert.equal(effective.cost,original.cost);assert.equal(clone.cardId,host.cardId);
  assert.equal(c.getEffectiveColor(clone,next),copied.color);
  assert.equal(clone.currentHp,copied.baseHp-50);assert.equal(c.calculateMaxHp(clone,next),copied.baseHp);
  assert.equal(c.getLegalAttackTargets(next,host.instanceId).length,0);
  delete clone.runtimeFlags.attackRestrictions;
  const chorus=c.getEffectiveAttackSkills(next,clone).find(k=>k.name==='合唱');
  assert.ok(c.getLegalAttackTargets(next,clone.instanceId,chorus.id).length);
  assert.ok(effective.tags.includes('セミ科'));assert.equal(prepareView(r,next,'SPECTATOR').view.players.P1.field[0].name,copied.name);
  next.activePlayerId='P2';next.turnNumber++;
  assert.deepEqual(Array.from(c.getLegalAttackTargets(next,enemy.instanceId),x=>x.instance.instanceId),[host.instanceId]);
  clone.runtimeFlags.preventAttackTargetTurn=next.turnNumber;
  assert.deepEqual(Array.from(c.getLegalAttackTargets(next,enemy.instanceId),x=>x.instance.instanceId),[donor.instanceId]);
  c.moveCard(next,donor.instanceId,'FIELD','HAND',{playerId:'P1'});
  assert.equal(clone.attachments.length,0);assert.equal(clone.currentHp,original.baseHp-50);assert.equal(c.getInstanceDefinition(clone).name,original.name);
});
test('影武者の魔鏡 overlays last-first; face-down host keeps its snapshot when a visible donor leaves and returns',()=>{
  const {r,c,s,put}=game(), host=put('namitentou'), first=put('kanabun'), second=put('kabutomushi');
  const a=put('set8_051','HAND'), b=put('set8_051','HAND');
  c.useEnhancement(s,'P1',a.instanceId,host.instanceId,null,{referenceId:first.instanceId});
  c.useEnhancement(s,'P1',b.instanceId,host.instanceId,null,{referenceId:second.instanceId});
  assert.equal(c.getInstanceDefinition(host).name,c.getCardDefinition(second.cardId).name);
  c.moveCard(s,second.instanceId,'FIELD','HAND',{playerId:'P1'});
  assert.equal(c.getInstanceDefinition(host).name,c.getCardDefinition(first.cardId).name);
  host.faceDown=true;
  c.moveCard(s,first.instanceId,'FIELD','HAND',{playerId:'P1'});
  host.faceDown=false;
  c.moveCard(s,first.instanceId,'HAND','FIELD',{playerId:'P1'});
  c.moveCard(s,first.instanceId,'FIELD','HAND',{playerId:'P1'});
  assert.equal(host.attachments.length,1);
  assert.equal(c.getInstanceDefinition(host).name,c.getCardDefinition(first.cardId).name);
});
test('影武者の魔鏡 copies current on-destruction skill, and its original host card goes to food',()=>{
  const {r,c,s,put}=game(), host=put('set5_013'), donor=put('set3_037'), mirror=put('set8_051','HAND'), enemy=put('kabutomushi','FIELD','P2');
  c.useEnhancement(s,'P1',mirror.instanceId,host.instanceId,null,{referenceId:donor.instanceId});
  s.activePlayerId='P2';
  c.destroyInsect(s,host.instanceId,'ATTACK',enemy.instanceId,{}, {skipTerritoryDraw:true});
  assert.equal(host.zone,'FOOD');assert.equal(host.cardId,'set5_013');assert.equal(s.pendingEffect,null);
  assert.equal(c.getInstanceDefinition(host).name,'クロスズメバチ');
});

test('影武者の魔鏡 transfer restores original host, preserves donor, and cannot be directly attached by a discard effect',()=>{
  const {r,c,s,put}=game(), original=put('set3_028'), donor=put('kabutomushi'), dest=put('kanabun');
  const mirror=put('set8_051','HAND'), unused=put('set8_051','DISCARD'), sword=put('set7_064','HAND');
  original.attackedThisTurn=true;
  assert.throws(()=>c.useSpell(s,'P1',sword.instanceId,[original.instanceId,unused.instanceId]));
  c.useEnhancement(s,'P1',mirror.instanceId,original.instanceId,null,{referenceId:donor.instanceId});
  const move=put('set1_104','HAND');
  c.useSpell(s,'P1',move.instanceId,[mirror.instanceId,dest.instanceId]);
  assert.equal(original.attachments.length,0);
  assert.equal(original.currentHp,c.getCardDefinition(original.cardId).baseHp);
  assert.equal(dest.attachments[0].instanceId,mirror.instanceId);
  assert.equal(c.getInstanceDefinition(dest).name,c.getCardDefinition(donor.cardId).name);
  c.moveCard(s,donor.instanceId,'FIELD','HAND',{playerId:'P1'});
  assert.equal(dest.attachments.length,0);assert.equal(c.getInstanceDefinition(dest).name,'カナブン');
});
