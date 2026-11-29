(function (root) {
  'use strict';
  var catalog = typeof module === 'object' && module.exports
    ? require('./full-catalog-data.js') : root.MushijingiFullCatalogData;
  var emperor = {type: 'FOOD_TRAIT_AURA', traitName: '王様', costDelta: -1};
  var traits = {
    set5_008: {type:'DEPLOY_INSTEAD_OF_OPPONENT_DISCARD'},
    set5_034: {type:'RETALIATE_HAND_DISCARD'},
    set5_042: {type:'SUMMON_FAMILY_FROM_DESTRUCTION_DRAW',suffixes:['バッタ科','イナゴ科']},
    set6_027: {type:'SUMMON_FAMILY_FROM_DESTRUCTION_DRAW',families:['セミ科']},
    set8_026: {type:'SUMMON_FAMILY_FROM_DESTRUCTION_DRAW',families:['セミ科']},
    set6_010: {type: 'DISCARD_INSECT_TO_RETURN_DESTROYED_SELF'},
    set7_048: {type: 'EXCHANGE_FOOD_ON_PLACEMENT'},
    set8_032: {type: 'OPPONENT_DISCARD_ON_ATTACK_DRAW', minimumFood: 6},
    set8_008: {type: 'OPTIONAL_ENEMY_AREA_DAMAGE', amount: 200},
    set6_005:{type:'OPPONENT_DRAW_TO_DESTROY_SOURCE',count:2},
    set8_027:{type:'OPTIONAL_DRAWN_TERRITORY_EFFECT',action:'REVEAL_AND_DRAW',attackOnly:true},
    set6_046:{type:'OPTIONAL_DRAWN_TERRITORY_EFFECT',action:'DISCARD_FOR_OPTIONAL_DRAWS'},
    set8_017: emperor,
    set8_039: emperor,
    set6_044: {type: 'PREVENT_MATCHING_DISCARD_SPELL_DAMAGE'}
  };
  Object.keys(traits).forEach(function (id) {
    var record = catalog.find(function (row) { return row.id === id; });
    var def = new root.CardDefinition(JSON.parse(JSON.stringify(record)));
    if (def.type !== 'INSECT' || def.skills.length !== 1 || (def.skills[0].effectText && id !== 'set5_008') ||
        def.passiveAbilities.length !== 1 || def.cardEffects.length || def.enhancementEffects.length) {
      throw new Error('UNMAPPED_ZONE_TRAIT ' + id);
    }
    Object.assign(def.skills[0], {id: id + '_skill_1', timing: 'ATTACK', effects: [], additionalCost: []});
    if (id === 'set5_008') def.skills[0].effects = [{type:'DAMAGE_DOES_NOT_HEAL'}];
    def.passiveAbilities[0].effects = [Object.assign({}, traits[id])];
    if (id === 'set6_010') {
      def.passiveAbilities[0].timing = 'ON_DESTROYED';
      def.passiveAbilities[0].condition = {type: 'DESTROYED_BY_ATTACK'};
    }
    if (id === 'set8_008') { def.passiveAbilities[0].timing = 'ON_ENTER_FIELD'; def.passiveAbilities[0].optional = true; }
    if(id==='set6_005'){def.passiveAbilities[0].timing='ON_ENTER_FIELD';def.passiveAbilities[0].optional=false;}
    if(id==='set8_026'){
      def.rulingStatus='PROVISIONAL';
      def.implementationNotes='暫定裁定：収録データの「ゼミ科」は同名技を持つ第6弾の個別Q&Aに準じセミ科の完全一致として扱う。ツノゼミ科は含まない。';
    }
    if (id === 'set6_044') {
      // Replace the malformed catalog transcription with an original rules summary.
      def.passiveAbilities[0].effectText = 'どちらかの捨て札に同名の術があれば、その術によるダメージは0。';
    }
    def.implementationStatus = root.CardStatus.PLAYABLE;
    root.cardRegistry.register(def);
  });

  var larva = new root.CardDefinition(JSON.parse(JSON.stringify(catalog.find(function (row) {
    return row.id === 'set7_045';
  }))));
  Object.assign(larva.skills[0], {id: larva.id + '_skill_1', timing: 'ATTACK', additionalCost: [],
    effects: [{type: 'DOUBLE_INTRINSIC_STATS_AFTER_ATTACK'}]});
  larva.implementationStatus = root.CardStatus.PLAYABLE;
  root.cardRegistry.register(larva);

  var katydid = new root.CardDefinition(JSON.parse(JSON.stringify(catalog.find(function (r) {return r.id==='set8_031';}))));
  katydid.skills.forEach(function (skill,i) {
    Object.assign(skill,{id:katydid.id+'_skill_'+(i+1),timing:'ATTACK',additionalCost:[],effects:[]});
  });
  katydid.skills[1].usageLimit='ONCE_PER_FIELD_STAY';
  katydid.skills[1].effects=[{type:'HIDE_OWN_INSECT_AFTER_ATTACK'}];
  katydid.implementationStatus=root.CardStatus.PLAYABLE;
  root.cardRegistry.register(katydid);
  var pin = new root.CardDefinition(JSON.parse(JSON.stringify(catalog.find(function (r) {return r.id==='set8_047';}))));
  pin.enhancementEffects[0].type='HIDE_ENEMY_ON_PAID_ATTACHMENT';
  pin.rulingStatus='PROVISIONAL';
  pin.implementationNotes='「コストを支払い」は実支払額が正のとき。付け替えは場を離れないため対象との対応を保持する。';
  pin.implementationStatus=root.CardStatus.PLAYABLE;
  root.cardRegistry.register(pin);

  var longhorn = new root.CardDefinition(JSON.parse(JSON.stringify(catalog.find(function (row) {
    return row.id === 'set7_032';
  }))));
  longhorn.skills.forEach(function (skill, i) {
    Object.assign(skill, {id: longhorn.id + '_skill_' + (i + 1), timing: 'ATTACK', effects: [], additionalCost: []});
  });
  longhorn.skills[1].effects.push({
    type: 'ATTACK_MULTIPLE_TARGETS', exactSelections: 2, ordered: true,
    sameColor: true, sameNameBonus: 500
  });
  longhorn.implementationStatus = root.CardStatus.PLAYABLE;
  root.cardRegistry.register(longhorn);
  (function registerAttackDestructionReplacement() {
    var card = new root.CardDefinition(JSON.parse(JSON.stringify(catalog.find(function (row) {
      return row.id === 'set6_031';
    }))));
    Object.assign(card.skills[0], {id: card.id + '_skill_1', timing: 'ATTACK', effects: [], additionalCost: []});
    Object.assign(card.passiveAbilities[0], {timing: 'ON_WOULD_BE_DESTROYED', optional: true,
      effects: [{type: 'DRAW_TWO_TERRITORY_TO_REPLACE_ATTACK_DESTRUCTION'}]});
    card.implementationStatus = root.CardStatus.PLAYABLE;
    root.cardRegistry.register(card);
  }());
  (function registerDestructionFoodSpell() {
    var card = new root.CardDefinition(JSON.parse(JSON.stringify(catalog.find(function (row) {
      return row.id === 'set7_062';
    }))));
    card.cardEffects[0].type = 'GRANT_ATTACK_DESTRUCTION_FOOD_NEXT_OPPONENT_TURN';
    card.implementationStatus = root.CardStatus.PLAYABLE;
    root.cardRegistry.register(card);
  }());
  (function registerDiscardRevival() {
    var card = new root.CardDefinition(JSON.parse(JSON.stringify(catalog.find(function (row) {
      return row.id === 'set8_001';
    }))));
    Object.assign(card.skills[0], {id: card.id + '_skill_1', timing: 'ATTACK',
      effects: [{type: 'DAMAGE_DOES_NOT_HEAL'}], additionalCost: []});
    Object.assign(card.passiveAbilities[0], {timing: 'ACTIVATED_DISCARD',
      effects: [{type: 'REVIVE_SELF_WITH_FACE_DOWN_DESTRUCTION', cost: 6}]});
    card.implementationStatus = root.CardStatus.PLAYABLE;
    root.cardRegistry.register(card);
  }());
}(globalThis));
