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
