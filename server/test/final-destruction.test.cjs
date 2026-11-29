'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const {createRuntime} = require('../lib/runtime.cjs');
const {prepareView, applyCapability} = require('../lib/gateway.cjs');

function fixture(territory = ['namitentou', 'namitentou', 'namitentou']) {
  const runtime = createRuntime();
  const c = runtime.context, deck = runtime.preset('KABUTOMUSHI');
  let state = runtime.start(deck, deck, () => 0);
  state.turnNumber = 3;
  state.activePlayerId = 'P1';
  state.phase = 'MAIN_PHASE';
  function card(id, player, zone, hp) {
    const def = c.getCardDefinition(id);
    return new c.CardInstance({cardId:id, ownerId:player, controllerId:player, zone,
      instanceId:state.nextInstanceId(), baseHp:def.baseHp, currentHp:hp ?? def.baseHp,
      faceDown:zone === 'TERRITORY', enteredFieldTurn:1});
  }
  const host = card('set6_031','P2','FIELD',100), attacker = card('set1_003','P1','FIELD');
  state.player('P1').field = [attacker];
  state.player('P2').field = [host];
  state.player('P2').territory = territory.map(id => card(id,'P2','TERRITORY'));
  function action(player, kind, option = 0) {
    const {view, capabilities} = prepareView(runtime,state,player);
    let selected = [], id;
    if (kind === 'TERRITORY' || kind === 'CARDS') {
      assert(view.decision);
      id = view.decision.actionId;
      selected = option === null ? [] : [view.decision.options[option].ref];
    } else {
      const actions = view.actions.filter(a => a.kind === kind);
      assert(actions[option], JSON.stringify(view));
      id = actions[option].id;
    }
    state = applyCapability(runtime,state,capabilities,id,selected);
  }
  return {runtime,c,action,card,hostId:host.instanceId,attackId:attacker.instanceId,
    get state(){return state;}, get host(){return c.findAnywhere(state,host.instanceId).instance;},
    get pending(){return state.pendingEffect;}, restore(){state=runtime.restore(state);}};
}

test('SET6-031 resolves two effect draws serially across private server choices and restoration', () => {
  const f = fixture(['minminzemi','set5_058','namitentou']);
  f.action('P1','ATTACK');
  assert.equal(f.pending.selectionPurpose,'ATTACK_DESTRUCTION_REPLACEMENT');
  assert.equal(prepareView(f.runtime,f.state,'P1').view.actions.length,0);
  assert.equal(prepareView(f.runtime,f.state,'SPECTATOR').view.actions.length,0);
  f.action('P2','CHOICE');
  const before = f.state.player('P2').hand.length;
  f.action('P2','TERRITORY');
  assert.equal(f.pending.type,'TERRITORY_DRAW_CHOICE');
  f.restore();
  f.action('P2','TERRITORY_CHOICE');
  assert(f.state.player('P2').field.some(c=>c.cardId==='minminzemi'));
  assert.equal(f.host.currentHp <= 0,true);
  f.action('P2','TERRITORY');
  assert.equal(f.pending,null);
  assert.equal(f.host.currentHp,1600);
  assert.equal(f.state.player('P2').territory.length,1);
  assert.equal(f.state.player('P2').hand.length,before+1);
  assert.equal(f.state.battleEvents.filter(e=>e.type==='DESTROY').length,0);
});

test('SET6-031 can choose either simultaneous replacement and does not consume the other', () => {
  for (const armorFirst of [true,false]) {
    const f=fixture();
    const armor=f.runtime.definitions.find(d=>d.enhancementEffects.some(e=>e.type==='DESTRUCTION_REPLACEMENT'));
    f.host.attachments.push(f.card(armor.id,'P2','FIELD'));
    f.action('P1','ATTACK');
    f.action('P2','CHOICE',armorFirst?1:0);
    if(!armorFirst) { f.action('P2','TERRITORY'); f.action('P2','TERRITORY'); }
    assert.equal(f.host.attachments.length,armorFirst?0:1);
    assert.equal(f.state.player('P2').territory.length,armorFirst?3:1);
    assert.equal(f.host.currentHp,1600);
    assert.equal(f.pending,null);
  }
});

test('SET6-031 requires two territory, active trait, attack destruction and permission to draw', () => {
  for (const scenario of ['one','zero','suppressed','blocked','effect','decline']) {
    const f=fixture(scenario==='one'?['namitentou']:scenario==='zero'?[]:undefined);
    if(scenario==='suppressed')f.host.runtimeFlags.suppressKeywordSkills=true;
    if(scenario==='blocked'){
      const shield=f.runtime.definitions.find(d=>d.enhancementEffects.some(e=>e.type==='SUPPRESS_TERRITORY_DRAW_WHILE_ATTACHED'));
      const ally=f.card('namitentou','P2','FIELD');
      ally.attachments.push(f.card(shield.id,'P2','FIELD'));
      f.state.player('P2').field.push(ally);
    }
    if(scenario==='effect')f.c.destroyInsect(f.state,f.hostId,'SPELL',null);
    else f.action('P1','ATTACK');
    if(scenario==='decline')f.action('P2','CHOICE',1);
    assert.equal(f.host.zone,'DISCARD',scenario);
    if(['one','suppressed','decline'].includes(scenario))assert.equal(f.pending.type,'TERRITORY_DRAW_SELECTION');
    else assert.equal(f.pending,null);
  }
});

test('SET6-031 counts poison mist and face-up wax wall as payments and leaves no attack-draw trigger', () => {
  const f=fixture();
  const [mist,wax]=f.state.player('P2').territory;
  mist.runtimeFlags.replaceNextTerritoryDraw=true;
  mist.faceDown=false;
  wax.runtimeFlags.specialTerritoryDrawDestination='DISCARD';
  wax.faceDown=false;
  f.action('P1','ATTACK');
  f.action('P2','CHOICE');
  assert.equal(f.c.findAnywhere(f.state,mist.instanceId).zone,'DISCARD');
  assert.equal(f.host.currentHp <= 0,true);
  f.action('P2','TERRITORY');
  assert.equal(f.c.findAnywhere(f.state,wax.instanceId).zone,'DISCARD');
  assert.equal(f.host.currentHp,1600);
});

test('SET6-031 Moonlight skipping the second payment resumes actual attack destruction', () => {
  const f=fixture();
  f.state.player('P2').optionalTerritoryDrawTurn=f.state.turnNumber;
  f.action('P1','ATTACK');
  f.action('P2','CHOICE');
  f.action('P2','CHOICE',1);
  f.action('P2','TERRITORY');
  f.action('P2','CHOICE',0);
  assert.equal(f.host.zone,'DISCARD');
  assert.equal(f.state.player('P2').territory.length,2);
  assert.equal(f.pending.selectionPurpose,'OPTIONAL_TERRITORY_DRAW');
  f.action('P2','CHOICE',0);
  assert.equal(f.pending,null);
});

test('SET6-031 unhealable damage reopens the replacement and CPU completes all choices after restore', () => {
  const f=fixture(Array(5).fill('namitentou'));
  f.host.runtimeFlags.unhealableDamage=1700;
  f.action('P1','ATTACK');
  f.action('P2','CHOICE');
  f.action('P2','TERRITORY');
  f.action('P2','TERRITORY');
  assert.equal(f.pending.selectionPurpose,'ATTACK_DESTRUCTION_REPLACEMENT');
  f.restore();
  vm.runInContext(fs.readFileSync(require.resolve('../../js/engine/cpu-agent.js'),'utf8'),f.c);
  const cpu=new f.c.CpuAgent('P2',{rng:()=>0});
  for(let n=0;f.pending&&n<12;n++)assert(cpu.executeAction(f.state,cpu.getPendingAction(f.state)));
  assert.equal(f.pending,null);
  assert.equal(f.host.zone,'DISCARD');
  assert.equal(f.state.player('P2').territory.length,0);
});

test('SET5-007 two canonical watchers trigger serial draws and skip replaced destruction', () => {
  const f=fixture();
  for(let i=0;i<2;i++) f.state.player('P2').field.push(f.card('set5_007','P2','FIELD'));
  const firstHand=f.state.player('P1').hand.length;
  f.action('P1','ATTACK');
  f.action('P2','CHOICE',1);
  assert.equal(f.pending.selectionPurpose,'SIMULTANEOUS_TRIGGER_ORDER');
  f.action('P2','CHOICE');
  f.action('P1','TERRITORY');
  f.restore();
  assert.equal(f.pending.playerId,'P1');
  f.action('P1','TERRITORY');
  assert.equal(f.state.player('P1').hand.length,firstHand+2);
  f.action('P2','TERRITORY');
  assert.equal(f.pending,null);
});

test('SET5-007 provisional timing checks Flycatcher hand threshold in the chosen order', () => {
  for(const watcherFirst of [true,false]){
    const f=fixture();
    f.state.player('P2').field=[f.card('set3_015','P2','FIELD',50),f.card('set5_007','P2','FIELD')];
    f.state.player('P1').territory=[f.card('namitentou','P1','TERRITORY')];
    assert.equal(f.state.player('P1').hand.length,4);
    f.action('P1','ATTACK');
    const order=f.pending.options.findIndex(o=>o.label.includes(watcherFirst?'捕食':'蠅取り'));
    assert(order>=0);
    f.action('P2','CHOICE',order);
    f.action('P1','TERRITORY');
    if(watcherFirst) {
      assert.equal(f.pending.selectionPurpose,'OPPONENT_HAND_DISCARD');
      f.action('P1','CARDS');
    }
    assert.equal(f.state.player('P1').hand.length,watcherFirst?4:5);
    assert.equal(f.pending.playerId,'P2');
  }
});

function castDestructionFood(f) {
  f.state.activePlayerId='P2';
  f.state.player('P2').hand=[f.card('set7_062','P2','HAND')];
  f.state.player('P2').availableCost=1;
  f.action('P2','SPELL');
  assert.equal(f.state.player('P2').availableCost,0);
  assert(f.state.player('P2').discard.some(c=>c.cardId==='set7_062'));
  f.action('P2','END');
  assert.equal(f.state.activePlayerId,'P1');
  f.state.phase='MAIN_PHASE';
}

test('SET7-062 offers every confirmed attack death next opponent turn, including a decline and a restore', () => {
  const f=fixture();
  castDestructionFood(f);
  f.state.player('P2').field=[f.card('namitentou','P2','FIELD',50),f.card('namitentou','P2','FIELD',50)];
  for(const accept of [true,false]){
    f.state.player('P1').field.push(f.card('set1_003','P1','FIELD'));
    f.action('P1','ATTACK');
    assert.equal(f.pending.selectionPurpose,'DESTROYED_INSECT_TO_FOOD');
    assert.equal(prepareView(f.runtime,f.state,'SPECTATOR').view.decision,null);
    f.restore();
    f.action('P2','CARDS',accept?0:null);
    f.action('P2','TERRITORY');
    assert.equal(f.state.player('P2').food.filter(c=>c.cardId==='namitentou').length,1);
  }
});

test('SET7-062 does not move a replaced kill, effect destruction or a kill outside its turn', () => {
  for(const situation of ['replacement','effect','expired']){
    const f=fixture();
    castDestructionFood(f);
    f.host.currentHp=100;
    if(situation==='effect')f.c.destroyInsect(f.state,f.hostId,'SPELL',null);
    else {
      if(situation==='expired')f.state.turnNumber+=2;
      f.action('P1','ATTACK');
      f.action('P2','CHOICE',situation==='expired'?1:0);
      if(situation==='replacement'){f.action('P2','TERRITORY');f.action('P2','TERRITORY');}
      else f.action('P2','TERRITORY');
    }
    assert.equal(f.pending,null,situation);
    assert.equal(f.state.player('P2').food.length,0);
  }
});

function setupRevival(f, playerId='P1') {
  const player=f.state.player(playerId), insect=f.card('set8_001',playerId,'DISCARD');
  player.discard.push(insect);
  player.availableCost=6;
  return insect.instanceId;
}

test('SET8-001 absolute six-cost revival is a private voluntary main action, legal through CPU and gateway', () => {
  const f=fixture(), id=setupRevival(f);
  const player=f.state.player('P1');
  player.field=[];
  player.nextUseCostModifiers=[{cardType:'INSECT',amount:3,endTurn:f.state.turnNumber}];
  const available=()=>prepareView(f.runtime,f.state,'P1').view.actions.some(a=>a.kind==='DISCARD_ABILITY');
  assert(available());
  for(const condition of ['poor','phase','inactive','pending','facedown','blocker']){
    const g=fixture(), target=setupRevival(g);
    if(condition==='poor')g.state.player('P1').availableCost=5;
    if(condition==='phase')g.state.phase='SET_PHASE';
    if(condition==='inactive')g.state.activePlayerId='P2';
    if(condition==='pending')g.c.triggerTerritoryDrawSelection(g.state,'P2');
    if(condition==='facedown')g.c.findAnywhere(g.state,target).instance.faceDown=true;
    if(condition==='blocker'){
      const blocker=g.runtime.definitions.find(d=>d.passiveAbilities.some(a=>a.effects?.some(e=>e.type==='BLOCK_DISCARD_TO_FIELD_INSECT_SUMMONS')));
      g.state.player('P2').field.push(g.card(blocker.id,'P2','FIELD'));
    }
    assert.equal(g.c.getDiscardAbilityActions(g.state,'P1').length,0,condition);
    assert.throws(()=>g.c.activateDiscardAbility(g.state,'P1',target,0));
    assert.equal(g.c.findAnywhere(g.state,target).zone,'DISCARD');
  }
  vm.runInContext(fs.readFileSync(require.resolve('../../js/engine/cpu-agent.js'),'utf8'),f.c);
  const cpu=new f.c.CpuAgent('P1',{rng:()=>0});
  const move=cpu.decideMainPhaseAction(f.state);
  assert.equal(move.type,'ACTIVATE_DISCARD_ABILITY');
  const saved=f.runtime.restore(f.state);
  assert(cpu.executeAction(saved,move));
  assert.equal(saved.player('P1').availableCost,0);
  f.action('P1','DISCARD_ABILITY');
  assert.equal(f.state.player('P1').availableCost,0);
  assert.equal(f.c.findAnywhere(f.state,id).instance.currentHp,1700);
  const target=f.card('set1_003','P2','FIELD',4000);
  f.state.player('P2').field=[target];
  f.action('P1','ATTACK');
  assert.equal(f.c.findAnywhere(f.state,target.instanceId).instance.runtimeFlags.unhealableDamage,1100);
});

test('SET8-001 marks only its own revival and confirmed destruction, surviving loss of its trait', () => {
  for(const route of ['revived','other-revival','hand-return','armor']){
    const f=fixture(),id=setupRevival(f);
    if(route==='other-revival')f.c.moveCard(f.state,id,'DISCARD','FIELD',{playerId:'P1'});
    else f.action('P1','DISCARD_ABILITY');
    const insect=f.c.findAnywhere(f.state,id).instance;
    insect.runtimeFlags.suppressKeywordSkills=true;
    if(route==='hand-return'){
      f.c.moveCard(f.state,id,'FIELD','HAND',{playerId:'P1'});
      f.c.moveCard(f.state,id,'HAND','FIELD',{playerId:'P1'});
    }
    if(route==='armor'){
      const armor=f.runtime.definitions.find(d=>d.enhancementEffects.some(e=>e.type==='DESTRUCTION_REPLACEMENT'));
      insect.attachments.push(f.card(armor.id,'P1','FIELD'));
      f.c.destroyInsect(f.state,id,'SPELL',null);
      assert.equal(insect.zone,'FIELD');
    }
    f.c.destroyInsect(f.state,id,'SPELL',null);
    assert.equal(insect.zone,'DISCARD');
    assert.equal(insect.faceDown,route==='revived'||route==='armor');
    if(insect.faceDown){
      f.state.player('P1').availableCost=6;
      assert.equal(f.c.getDiscardAbilityActions(f.state,'P1').length,0);
      for(const viewer of ['P1','P2','SPECTATOR']){
        const card=prepareView(f.runtime,f.state,viewer).view.players.P1.discard.at(-1);
        assert.equal(card.hidden,true);assert.equal(card.cardId,undefined);
      }
    }
  }
});

test('SET7-062 / SET8-001 official same-controller order decides food or face-down discard after restore', () => {
  for(const treasureFirst of [true,false]){
    const f=fixture();
    f.state.activePlayerId='P2';
    const id=setupRevival(f,'P2');
    f.action('P2','DISCARD_ABILITY');
    castDestructionFood(f);
    f.state.player('P2').field=f.state.player('P2').field.filter(card=>card.instanceId===id);
    f.c.findAnywhere(f.state,id).instance.currentHp=10;
    f.action('P1','ATTACK');
    assert.equal(f.pending.selectionPurpose,'SIMULTANEOUS_TRIGGER_ORDER');
    const order=f.pending.options.findIndex(o=>o.label.includes(treasureFirst?'置き土産':'奈落復活'));
    assert(order>=0);
    f.restore();
    f.action('P2','CHOICE',order);
    if(treasureFirst)f.action('P2','CARDS');
    f.action('P2','TERRITORY');
    const result=f.c.findAnywhere(f.state,id);
    assert.equal(result.zone,treasureFirst?'FOOD':'DISCARD');
    assert.equal(result.instance.faceDown,!treasureFirst);
    assert.equal(f.pending,null);
  }
});
