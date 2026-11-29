(function(root,factory){'use strict';var records=typeof module==='object'&&module.exports?require('./full-catalog-data.js'):root.MushijingiFullCatalogData,api=factory(root,records);if(typeof module==='object'&&module.exports)module.exports=api;root.MushijingiBatchEnhancements=api;if(root.cardRegistry)api.register(root.cardRegistry);}(typeof globalThis!=='undefined'?globalThis:this,function(root,records){'use strict';
var texts={set5_052:'これは緑の虫にしかつけられない。自分のエサが５つ以下のとき、この虫の攻撃力と体力を400増やす。自分のエサが６つ以上あるとき、この虫の攻撃力と体力を800増やす。',set5_054:'自分の捨て札にある虫を1つ選び、これをつけて場に出す。この効果により場に出た虫は＜＞の技を失う。＜特殊装着＞これを縄張りから引いたとき、これを使用してもよい。そうしたなら、これがついた虫をターン終了時に破壊する。',set7_064:'自分の攻撃済みの虫を1つ選び、その虫に捨て札からコスト3以下の強化カードを1つ選んでつける。その虫はもう1度攻撃できる。ターン終了時にその強化カードを破壊する。'};
var equipment = {
  set8_051: {
    text:'自分の虫を2つ選び、どちらかにこれをつける。相手はこれがついた虫以外攻撃できない。これがついた虫は、つけなかった虫の元の色と体力と技、名前と解説文になる。つけなかった虫が場を離れたとき、これを破壊する。',
    effects:[{type:'COPY_SELECTED_ALLY_PRINTED_CHARACTERISTICS',targetRule:'FORCE_ATTACK_TO_SELF_GROUP'}]
  },
  set8_053: {
    text:'自分の捨て札にあるコスト3以下の虫を1つ選び、これをつけて場に出す。この効果により場に出た虫は体力と攻撃力が100減り、技の効果を失う。これが破壊されたとき、その虫を破壊する。',
    effects:[{type:'SUMMON_ATTACHED_FROM_DISCARD',maxPrintedCost:3,loseSkillEffects:true,statDelta:-100,destroyRevivedOnDestruction:true}]
  },
  set8_054: {
    text:'自分の虫を2つ選び、どちらかにこれをつける。これがついた虫は、これをつけなかった虫の色になる。',
    effects:[{type:'COPY_SELECTED_ALLY_COLOR'}]
  },
  set5_050: {
    text:'これは赤の虫にしかつけられない。この虫は攻撃したとき、もう１度だけ攻撃できる。この虫の攻撃により、相手は縄張りを引かない。',
    hostColor:'RED',
    effects:[{type:'GRANT_IMMEDIATE_SECOND_ATTACK'},{type:'PREVENT_ATTACK_TERRITORY_DRAW'}]
  },
  set6_055: {
    text: 'この虫の体力と攻撃力を700増やす。この虫は相手の術カードにより、ダメージを受けず破壊されない。次の相手のターン終了時にこの虫を破壊する。',
    effects: [
      {type:'STAT_MODIFIER',stat:'HP',amount:700},
      {type:'STAT_MODIFIER',stat:'AP',amount:700},
      {type:'PROTECT_HOST_FROM_OPPONENT_SPELL_DAMAGE_AND_DESTRUCTION'},
      {type:'DESTROY_HOST_AT_NEXT_OPPONENT_END'}
    ]
  }
};
Object.keys(equipment).forEach(function(id){ texts[id]=equipment[id].text; });
function norm(t){return String(t||'').normalize('NFKC').replace(/\s/g,'');}
function definitionFromRecord(record){if(!texts[record.id]||record.type!==(record.id==='set7_064'?'SPELL':'ENHANCEMENT')||record.skills.length||record.passiveAbilities.length||(record.id==='set7_064'?record.enhancementEffects.length:record.cardEffects.length))throw Error('UNMAPPED_BATCH_ENHANCEMENT '+record.id);var effects=record.id==='set7_064'?record.cardEffects:record.enhancementEffects;if(effects.length!==1||norm(effects[0].effectText)!==norm(texts[record.id]))throw Error('BATCH_ENHANCEMENT_TEXT_MISMATCH '+record.id);var d=new root.CardDefinition(JSON.parse(JSON.stringify(record)));if(record.id==='set7_064'){d.name='拝虫の豪斬剣';d.cardEffects=[{type:'ATTACH_DISCARD_TO_ATTACKED_HOST',maxPrintedCost:3}];}else if(record.id==='set5_052'){d.attachmentHostColor='GREEN';d.enhancementEffects=['AP','HP'].map(function(stat){return {type:'STAT_MODIFIER',stat:stat,amount:400,foodThreshold:{minimum:6,amount:800}};});}else if(equipment[record.id]){d.enhancementEffects=JSON.parse(JSON.stringify(equipment[record.id].effects));if(equipment[record.id].hostColor)d.attachmentHostColor=equipment[record.id].hostColor;}else d.enhancementEffects=[{type:'SUMMON_ATTACHED_FROM_DISCARD',suppressKeywordSkills:true},{type:'OPTIONAL_REVIVE_ATTACHED_FROM_TERRITORY'}];d.implementationStatus=root.CardStatus.PLAYABLE;d.implementationNotes='Batch enhancement: shared engine continuations and regression tests.';return d;}
function register(registry){Object.keys(texts).forEach(function(id){if(registry.has(id))throw Error('BATCH_ENHANCEMENT_DUPLICATE '+id);registry.register(definitionFromRecord(records.find(function(r){return r.id===id;})));});}
return {register:register,definitionFromRecord:definitionFromRecord,wiredIds:Object.keys(texts)};
}));
