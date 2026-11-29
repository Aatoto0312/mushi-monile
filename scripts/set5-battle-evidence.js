"use strict";
// Per-card basic completion evidence; never a whole-SET or final AUDITED claim.
var cards={
  set5_004:{name:'ヒノマルコロギス',cost:4,color:'RED',hp:900,attack:'かみちぎる',ap:700,image:'https://mushijingi.com/images/card/313.jpg'},
  set5_010:{name:'カメノコテントウ',cost:3,color:'RED',hp:800,attack:'かみつぶす',ap:300,image:'https://mushijingi.com/images/card/319.jpg'},
  set5_020:{name:'セイヨウオオマルハナバチ',cost:3,color:'BLUE',hp:800,attack:'すう',ap:300,image:'https://mushijingi.com/images/card/329.jpg'},
  set5_036:{name:'ツヤハダゴマダラカミキリ',cost:3,color:'GREEN',hp:800,attack:'くいちぎる',ap:300,image:'https://mushijingi.com/images/card/345.jpg'}
};
Object.keys(cards).forEach(function(id){Object.assign(cards[id],{
  status:'PLAYABLE',audited:false,metadataVerification:'PRINTED_CARD_IMAGE_VISUALLY_CHECKED_2026-10-27',
  sourceProvenance:'Printed card scan on a nonofficial fan host; not an official-hosted source.',
  specialRulings:[],userRulings:[],unresolvedRulings:[],
  engine:['tests/set5-basic-completion.test.js'],cpu:['tests/set5-basic-completion.test.js'],
  human:['tests/set5-human-paths.cjs'],regression:['tests/run-all.js','tests/run-shared.js'],
  notes:'No passive, attack effect or card-specific choice. Shared rule regressions still required at whole-project final audit.'});});
cards.set5_016={status:'PLAYABLE',audited:false,name:'ヨーロッパミヤマクワガタ',cost:5,color:'BLUE',hp:1000,attack:'オオアゴバサミ',ap:600,trait:'強化甲殻',image:'https://mushijingi.com/images/card/325.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-27; official SET5 QA clarifies normal card-cost payment versus spell entry.',engine:['tests/set5-paid-entry-attachment.test.js'],human:['tests/set5-human-paths.cjs','tests/attachment-selection-human-paths.cjs'],cpu:['tests/set5-paid-entry-attachment.test.js'],serialization:['tests/set5-paid-entry-attachment.test.js'],unresolvedRulings:[],userRulings:[]};
cards.set5_063={status:'PLAYABLE',audited:false,name:'鉦叩の歌念仏',cost:0,type:'SPELL',image:'https://mushijingi.com/images/card/372.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-27.',engine:['tests/set5-attachment-spells.test.js'],human:['tests/attachment-selection-human-paths.cjs'],cpu:['tests/set5-attachment-spells.test.js'],unresolvedRulings:[],userRulings:[]};
cards.set5_064={status:'PLAYABLE',audited:false,name:'閻魔虫の斬砕剣',cost:0,type:'SPELL',image:'https://mushijingi.com/images/card/373.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-27; official SET5 QA requires attacked host and permits enhancement attached after attack.',engine:['tests/set5-attachment-spells.test.js'],human:['tests/attachment-selection-human-paths.cjs'],cpu:['tests/set5-attachment-spells.test.js'],serialization:['tests/set5-attachment-spells.test.js'],unresolvedRulings:[],userRulings:[]};
cards.set5_018={status:'PLAYABLE',audited:false,name:'クロテイオウゼミ',cost:5,color:'BLUE',hp:1300,skills:[{name:'樹液吸収',ap:700},{name:'合唱',ap:900}],image:'https://mushijingi.com/images/card/327.jpg',sourceProvenance:'Printed scan visually checked; official SET5 QA says source counts as Cicadidae and Membracidae does not qualify.',engine:['tests/set5-conditional-food-chain.test.js'],human:['tests/set5-human-paths.cjs'],cpu:['tests/set5-conditional-food-chain.test.js'],serialization:['tests/set5-conditional-food-chain.test.js'],unresolvedRulings:[],userRulings:[]};
cards.set5_038={status:'PLAYABLE',audited:false,name:'オオキンカメムシ',cost:2,color:'GREEN',hp:200,attack:'くいつく',ap:300,image:'https://mushijingi.com/images/card/347.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-28. Official SET5 QA: not Tobidasu; next territory draw replacement is mandatory.',engine:['tests/set5-territory-replacement.test.js'],human:['tests/set5-territory-replacement-human.cjs'],cpu:['tests/set5-territory-replacement.test.js'],serialization:['tests/set5-territory-replacement.test.js'],unresolvedRulings:[],userRulings:[],notes:'Basic paths certified; simultaneous end-step ordering with unrelated effects remains whole-project final audit scope.'};
[37,39].forEach(function(number){var id='set5_0'+number;cards[id]={status:'PLAYABLE',audited:false,name:number===37?'イシガケチョウ（幼虫）':'カラスアゲハ（幼虫）',cost:2,color:'GREEN',hp:number===37?500:700,attack:'かじる',ap:number===37?400:200,trait:'未熟',image:'https://mushijingi.com/images/card/'+(309+number)+'.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-28; official SET5 QA requires destruction before spell damage and on targetless opponent spells.',engine:['tests/set5-pre-spell-triggers.test.js'],human:['tests/set5-pre-spell-human.cjs'],cpu:['tests/set5-pre-spell-triggers.test.js'],serialization:['tests/set5-pre-spell-triggers.test.js'],unresolvedRulings:[],userRulings:[],notes:'Basic current-runtime paths certified. Territory-intercept spell entry remains a future SET5 cross-card integration requirement, not an implemented or audited path.'};});
[{number:11,name:'モンスズメバチ',cost:2,color:'RED',ap:400,attack:'かみきる'},{number:14,name:'トウキョウヒメハンミョウ',cost:1,color:'RED',ap:200,attack:'かむ'},{number:24,name:'ヒメオオクワガタ',cost:2,color:'BLUE',ap:400,attack:'はさむ'},{number:26,name:'チビクワガタ',cost:1,color:'BLUE',ap:200,attack:'はさむ'},{number:41,name:'ヒメコガネ',cost:1,color:'GREEN',ap:200,attack:'かじりつく'}].forEach(function(spec){cards['set5_'+String(spec.number).padStart(3,'0')]=Object.assign({status:'PLAYABLE',audited:false,hp:400,trait:'にげる',image:'https://mushijingi.com/images/card/'+(309+spec.number)+'.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-28; official SET5 QA covers entry suppression priority, serial entries and opposing-turn entry.',engine:['tests/set5-flee-completion.test.js','tests/set5-flee.test.js'],human:['tests/set5-flee-human.cjs'],cpu:['tests/set5-flee-completion.test.js','tests/set5-flee.test.js'],serialization:['tests/set5-flee.test.js'],unresolvedRulings:[],userRulings:[]},spec);});
[{number:17,name:'タランドゥス オオツヤクワガタ',cost:5,hp:1100,ap:800,attack:'オオアゴバサミ',trait:'漆塗り'},{number:19,name:'カラスアゲハ',cost:4,hp:800,ap:500,attack:'すいつくす',trait:'鴉塗り'},{number:22,name:'ベニシタバ',cost:3,hp:600,ap:300,attack:'すする',trait:'紅翅'},{number:23,name:'キシタバ',cost:3,hp:600,ap:300,attack:'すする',trait:'黄翅'}].forEach(function(spec){cards['set5_'+String(spec.number).padStart(3,'0')]=Object.assign({status:'PLAYABLE',audited:false,color:'BLUE',image:'https://mushijingi.com/images/card/'+(309+spec.number)+'.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-28. Cost aggregation cross-regression follows official SET4 Neptune/Living Fossil QA.',engine:['tests/set5-cost-partner-completion.test.js','tests/set5-count-mechanics.test.js','tests/set5-partner.test.js','tests/cost-modifier-aggregation.test.js'],human:['tests/set5-cost-partner-human.cjs'],cpu:['tests/set5-cost-partner-completion.test.js'],serialization:['tests/set5-cost-partner-completion.test.js'],unresolvedRulings:[],userRulings:[]},spec);});
cards.set5_031={status:'PLAYABLE',audited:false,name:'フィジーオオウスバカミキリ',cost:5,color:'GREEN',hp:1200,attack:'力のキバ',ap:700,image:'https://mushijingi.com/images/card/340.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-28; official SET5 QA distinguishes destruction replacement and attack-origin next-damage destruction. Official simultaneous-effect rules prioritize active controller and permit same-controller ordering.',engine:['tests/set5-attack-kill-growth.test.js'],human:['tests/set5-attack-kill-human.cjs'],cpu:['tests/set5-attack-kill-growth.test.js'],serialization:['tests/set5-attack-kill-growth.test.js'],unresolvedRulings:[],userRulings:[],notes:'Shared attacker kill queue now orders growth/capture/enhancement effects; original consumed destruction target is not reacquired after reentry and destruction. Final cross-card audit pending.'};
[{number:3,name:'マエモンカマキリ',cost:5,color:'RED',hp:1300,attack:'カマ斬撃',ap:1000,trait:'供物'},{number:5,name:'アオズムカデ',cost:4,color:'RED',hp:900,attack:'毒のキバ',ap:400,trait:'青頭'},{number:32,name:'サザンフランネルモス（幼虫）',cost:4,color:'GREEN',hp:900,attack:'かじる',ap:600,trait:'モフモフ'},{number:35,name:'ハネナガイナゴ',cost:2,color:'GREEN',hp:400,attack:'はねる',ap:100,trait:'イナゴの収穫'}].forEach(function(spec){cards['set5_'+String(spec.number).padStart(3,'0')]=Object.assign({status:'PLAYABLE',audited:false,image:'https://mushijingi.com/images/card/'+(309+spec.number)+'.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-28. Official SET5 QA clarifies optional offering/self-destruction and current-color food concealment.',engine:['tests/set5-entry-completion.test.js','tests/set5-entry-offering.test.js','tests/set5-blue-head.test.js','tests/set5-entry-food-color.test.js','tests/set5-entry-retrieval.test.js'],human:['tests/set5-entry-completion-human.cjs'],cpu:['tests/set5-entry-completion.test.js'],serialization:['tests/set5-entry-completion.test.js'],unresolvedRulings:[],userRulings:[]},spec);});
[{number:1,name:'ジャイアントテキサスキリギリス',cost:6,color:'RED',hp:1700},{number:2,name:'レッドクロウエンペラースコーピオン',cost:5,color:'RED',hp:1300},{number:15,name:'レギウスオオツノハナムグリ',cost:6,color:'BLUE',hp:2000}].forEach(function(spec){cards['set5_'+String(spec.number).padStart(3,'0')]=Object.assign({status:'PLAYABLE',audited:false,image:'https://mushijingi.com/images/card/'+(309+spec.number)+'.jpg',sourceProvenance:'Fan-hosted printed scans visually checked 2026-10-28; official SET5 QA distinguishes source attachment requirement and continuous King restriction from entry triggers.',engine:['tests/set5-attack-condition-completion.test.js','tests/set5-attack-legality.test.js','tests/set5-count-mechanics.test.js','tests/set5-king.test.js'],human:['tests/set5-attack-condition-human.cjs'],cpu:['tests/set5-attack-condition-completion.test.js','tests/set5-cpu-legality.test.js'],serialization:['tests/set5-attack-condition-completion.test.js'],unresolvedRulings:[],userRulings:[]},spec);});
cards.set5_030={status:'PLAYABLE',audited:false,name:'ヤエヤマツダナナフシ',cost:5,color:'GREEN',hp:1100,attack:'かぶりつく',ap:700,image:'https://mushijingi.com/images/card/339.jpg',sourceProvenance:'Fan-hosted printed scan visually checked 2026-10-28. Official SET5 QA: own turn only, no ordinary cost, resolved child attack restriction survives source trait loss.',engine:['tests/set5-activated-field-ability.test.js'],human:['tests/set5-activated-field-ability-human.cjs'],cpu:['tests/set5-activated-field-ability.test.js'],serialization:['tests/set5-activated-field-ability.test.js'],unresolvedRulings:[],userRulings:[],notes:'Generic activated field action shares Engine legality and serial zone-entry resolver; final cross-set audit pending.'};
[{number:9,name:'ジバクアリ',cost:2,color:'RED',hp:100,related:['tests/set5-next-damage.test.js','tests/set5-attack-kill-growth.test.js']},{number:12,name:'ムツトゲイセキグモ',cost:2,color:'RED',hp:300,related:['tests/set5-lasso.test.js']},{number:29,name:'リーガルモス（幼虫）',cost:6,color:'GREEN',hp:1400,related:['tests/set5-after-attack-growth.test.js','tests/territory-suppression-nested-continuation.test.js']},{number:33,name:'クサキリ',cost:4,color:'GREEN',hp:800,related:['tests/set5-food-cost.test.js','tests/attack-cost-field-stay.test.js']}].forEach(function(spec){cards['set5_'+String(spec.number).padStart(3,'0')]=Object.assign({status:'PLAYABLE',audited:false,image:'https://mushijingi.com/images/card/'+(309+spec.number)+'.jpg',sourceProvenance:'Fan-hosted printed scans visually checked 2026-10-28; official SET5 QA consulted for next-damage origin, zero damage, replacement, persistent restrictions and unbounded growth.',engine:['tests/set5-attack-effect-completion.test.js'].concat(spec.related),human:['tests/set5-attack-effect-completion-human.cjs','tests/set5-human-paths.cjs'],cpu:['tests/set5-attack-effect-completion.test.js'].concat(spec.related),serialization:['tests/set5-attack-effect-completion.test.js'].concat(spec.related),unresolvedRulings:[],userRulings:[]},spec);});
[{number:40,name:'キマワリ',cost:2,color:'GREEN',hp:200,related:['tests/set5-territory-food.test.js']},{number:43,name:'メガボール',cost:6,color:'COLORLESS',hp:1200,related:['tests/set5-next-turn-armour.test.js']},{number:45,name:'ゲンジボタル',cost:2,color:'COLORLESS',hp:400,related:['tests/set5-territory-food.test.js']}].forEach(function(spec){cards['set5_'+String(spec.number).padStart(3,'0')]=Object.assign({status:'PLAYABLE',audited:false,image:'https://mushijingi.com/images/card/'+(309+spec.number)+'.jpg',sourceProvenance:'Fan-hosted printed scans visually checked 2026-10-28; official SET5 QA distinguishes food-route/food-flip order and Mega Armour damage/destruction immunity from movement or targeting immunity.',engine:['tests/set5-territory-armour-completion.test.js'].concat(spec.related),human:['tests/set5-attack-effect-completion-human.cjs','tests/set5-human-paths.cjs'],cpu:['tests/set5-territory-armour-completion.test.js'].concat(spec.related),serialization:['tests/set5-territory-armour-completion.test.js'].concat(spec.related),unresolvedRulings:[],userRulings:[]},spec);});
cards.set5_044=require('./growth-entry-evidence').set5_044;
module.exports=cards;

module.exports.set5_053={status:'PLAYABLE',audited:false,name:'雀蜂の鬼鎧',cost:2,image:'https://mushijingi.com/images/card/362.jpg',sourceProvenance:'Catalog printed text; existing optional territory-attachment rule; family legality tested',engine:['tests/attachchain.test.js'],human:['server/browser/attachchain-paths.cjs'],cpu:['tests/attachchain.test.js'],serialization:['tests/attachchain.test.js','server/test/attachchain.test.cjs'],regression:['tests/entryarms.test.js','tests/attachchain.test.js']};

cards.set5_062={status:'PLAYABLE',audited:false,name:'甲冑の鍛冶',cost:0,type:'SPELL',image:'https://mushijingi.com/images/card/371.jpg',sourceProvenance:'Printed scan on secondary host visually checked 2026-11-04; no new special ruling required.',engine:['tests/named-enhancement-recovery.test.js'],human:['server/browser/named-enhancement-recovery-paths.cjs'],cpu:['tests/named-enhancement-recovery.test.js'],online:['server/test/named-enhancement-recovery.test.cjs','server/browser/named-enhancement-recovery-paths.cjs'],serialization:['tests/named-enhancement-recovery.test.js','server/test/named-enhancement-recovery.test.cjs'],unresolvedRulings:[],userRulings:[]};

for(const [id,name,cost,hp,scan]of [['set5_006','オオヤマトンボ',3,500,315],['set5_013','クロスズメバチ',1,100,322]])cards[id]={status:'PLAYABLE',audited:false,name,cost,hp,image:'https://mushijingi.com/images/card/'+scan+'.jpg',sourceProvenance:'Printedscan on secondary host visually checked2026-11-04; officialQA5 return/retaliation/copy/revival/fan ordering verified separately.',officialRulings:['https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/'],engine:['tests/destroyed-host-return.test.js'],human:['server/browser/destroyed-host-return-paths.cjs'],cpu:['tests/destroyed-host-return.test.js','server/browser/destroyed-host-return-paths.cjs'],online:['server/test/destroyed-host-return.test.cjs','server/browser/destroyed-host-return-paths.cjs'],serialization:['tests/destroyed-host-return.test.js','server/test/destroyed-host-return.test.cjs'],unresolvedRulings:[],userRulings:[]};

cards.set5_028={status:'PLAYABLE',audited:false,name:'ヨツコブツノゼミ',cost:1,hp:300,image:'https://mushijingi.com/images/card/337.jpg',sourceProvenance:'Printedscan on secondary host visually checked2026-11-04; targeted spell immunity distinct from damage prevention.',engine:['tests/spell-target-immunity.test.js'],human:['server/browser/spell-target-immunity-paths.cjs'],cpu:['tests/spell-target-immunity.test.js'],online:['server/test/spell-target-immunity.test.cjs','server/browser/spell-target-immunity-paths.cjs'],serialization:['tests/spell-target-immunity.test.js','server/test/spell-target-immunity.test.cjs'],unresolvedRulings:[],userRulings:[]};

for(const [id,name,cost,scan]of [['set5_046','禁域の注連縄',0,355],['set5_047','武勇の面頬',1,356]])cards[id]={status:'PLAYABLE',audited:false,name,cost,image:'https://mushijingi.com/images/card/'+scan+'.jpg',sourceProvenance:'Printedscan on secondary host visually checked2026-11-04. OfficialQA5 mask suppression/resolved attachment andQA4 independent delayed effects checked separately.',officialRulings:['https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/','https://mushijingi.jimdofree.com/q-a-よくある質問-1/第４弾のカードについて/'],engine:['tests/keyword-enhancements.test.js'],human:['server/browser/keyword-enhancements-paths.cjs'],cpu:['tests/keyword-enhancements.test.js','server/browser/keyword-enhancements-paths.cjs'],online:['server/test/keyword-enhancements.test.cjs','server/browser/keyword-enhancements-paths.cjs'],serialization:['tests/keyword-enhancements.test.js','server/test/keyword-enhancements.test.cjs'],unresolvedRulings:[],userRulings:[]};

cards.set5_025={"status":"PLAYABLE","audited":false,"name":"プリモスマルガタクワガタ","cost":2,"hp":300,"image":"https://mushijingi.com/images/card/334.jpg","sourceProvenance":"Printed scan on secondary host visually checked2026-11-04; officialQA5 after-draw threshold checked.","officialRulings":["https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/"],"engine":["tests/territory-followups.test.js"],"cpu":["tests/territory-followups.test.js"],"human":["server/browser/territory-followups-paths.cjs"],"online":["server/test/territory-followups.test.cjs","server/browser/territory-followups-paths.cjs"],"serialization":["tests/territory-followups.test.js","server/test/territory-followups.test.cjs"],"unresolvedRulings":[],"userRulings":[]};

cards.set5_027={"status":"PLAYABLE","audited":false,"name":"ニイニイゼミ","cost":1,"hp":200,"image":"https://mushijingi.com/images/card/336.jpg","sourceProvenance":"Printed scan on secondary host visually checked2026-11-04; officialQA5 after-draw threshold checked.","officialRulings":["https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/"],"engine":["tests/territory-followups.test.js"],"cpu":["tests/territory-followups.test.js"],"human":["server/browser/territory-followups-paths.cjs"],"online":["server/test/territory-followups.test.cjs","server/browser/territory-followups-paths.cjs"],"serialization":["tests/territory-followups.test.js","server/test/territory-followups.test.cjs"],"unresolvedRulings":[],"userRulings":[]};

cards.set5_056={status:'PLAYABLE',audited:false,name:'花蝶の幻舞',cost:0,type:'SPELL',image:'https://mushijingi.com/images/card/365.jpg',sourceProvenance:'Printedscan on secondaryhost checked2026-11-05; officialQA7 April17 dynamic reference ruling resolves prior hold. Adultscan520 cost4 independently checked; newtestfixture corrected from mistaken5.',officialRulings:['https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/','https://mushijingi.jimdofree.com/q-a-よくある質問-1/第７弾のカードについて/'],engine:['tests/next-form-discount.test.js'],cpu:['tests/next-form-discount.test.js'],human:['server/browser/next-form-discount-paths.cjs'],online:['server/test/next-form-discount.test.cjs','server/browser/next-form-discount-paths.cjs'],serialization:['tests/next-form-discount.test.js','server/test/next-form-discount.test.cjs'],unresolvedRulings:[],userRulings:[]};

cards.set5_060={status:'PLAYABLE',audited:false,name:'毒の追い打ち',cost:2,type:'SPELL',image:'https://mushijingi.com/images/card/369.jpg',sourceProvenance:'Printedscan secondaryhost checked2026-11-05: target is not restricted to own controller. OfficialQA5 includes keywordskills containing毒. Generic opt-inANY_ATTACKED_FIELD_INSECT with shared current-target legality, own-only reset unchanged.',officialRulings:['https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/'],engine:['tests/poison-followup.test.js'],cpu:['tests/poison-followup.test.js'],human:['server/browser/poison-followup-paths.cjs'],online:['server/test/poison-followup.test.cjs','server/browser/poison-followup-paths.cjs'],serialization:['tests/poison-followup.test.js','server/test/poison-followup.test.cjs'],unresolvedRulings:[],userRulings:[]};

module.exports.set5_054={status:'PLAYABLE',audited:false,name:'黒銀蜘蛛の糸',cost:5,image:'https://mushijingi.com/images/card/363.jpg',sourceProvenance:'Printed catalog text plus official SET5/7 lifecycle QA; integrated requested batch2026-11-17.',engine:['tests/batch-enhancements.test.js'],human:['server/browser/requested-batch.cjs'],cpu:['tests/batch-enhancements.test.js'],online:['server/test/requested-batch.test.cjs'],serialization:['tests/batch-enhancements.test.js','server/test/requested-batch.test.cjs'],regression:['tests/run-all.js','tests/run-shared.js']};

for (const [number,name,cost] of [[48,'蛮虫の一本槍',1],[49,'蟲神の一本槍',2],[55,'幼虫の胡坐鍋',0]]) {
  const engine = number===55?'tests/set5-pot-canonical.test.js':'tests/set5-spears-canonical.test.js';
  module.exports['set5_'+String(number).padStart(3,'0')]={
    name,cost,status:'PLAYABLE',audited:false,image:'https://mushijingi.com/images/card/'+(309+number)+'.jpg',
    sourceProvenance:'Existing SET5 catalog and official host requirement and recovery rulings.',
    officialRulings:['https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/','https://mushijingi.jimdofree.com/q-a-よくある質問-1/'],
    engine:[engine],cpu:[engine],human:['server/browser/set5-optional-equipment.cjs'],
    online:['server/test/set5-optional-equipment.test.cjs'],serialization:[engine,'server/test/set5-optional-equipment.test.cjs']
  };
}
module.exports.set5_021 = {
  name:'オオテナガカナブン',status:'PLAYABLE',audited:false,
  image:'https://mushijingi.com/images/card/330.jpg',sourceProvenance:'SET5 catalog and ordered attack tests',
  engine:['tests/issue20-ordered-attacks.test.js'],cpu:['server/browser/issue20-board.cjs'],
  human:['server/browser/issue20-board.cjs'],online:['server/browser/issue20-board.cjs'],
  serialization:['tests/issue20-ordered-attacks.test.js']
};
module.exports.set5_057 = {
  name:'腐葉の沃土', status:'PLAYABLE', rulingStatus:'PROVISIONAL', audited:false,
  image:'https://mushijingi.com/images/card/366.jpg',
  sourceProvenance:'The printed text does not identify a discard owner. The official play guide describes separate player zones. Apply the existing own-discard selector pending a specific ruling.',
  officialRulings:['https://mushijingi.jimdofree.com/遊び方/','https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/'],
  engine:['tests/batch-soil-boundaries.test.js'],cpu:['tests/batch-soil-boundaries.test.js'],
  human:['tests/issue20-spell-human-paths.cjs'],online:['server/test/issue20-spells.test.cjs'],
  serialization:['tests/batch-soil-boundaries.test.js']
};
for (const [id,name,number] of [['set5_058','燻煙の迎撃',367],['set5_059','稲妻の迎撃',368]]) {
  module.exports[id]={name,status:'PLAYABLE',audited:false,image:'https://mushijingi.com/images/card/'+number+'.jpg',
    sourceProvenance:'SET5 catalog and official fifth-set Q&A on interception, spell use and immature larvae.',
    officialRulings:['https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/'],
    engine:['tests/set8-territory-retaliation.test.js'],cpu:['tests/set8-territory-retaliation.test.js'],
    human:['server/test/issue20-spells.test.cjs'],online:['server/test/issue20-spells.test.cjs'],
    serialization:['tests/set8-territory-retaliation.test.js']};
}
module.exports.set5_061={
  name:'蠱毒の祟り',status:'PLAYABLE',audited:false,image:'https://mushijingi.com/images/card/370.jpg',
  sourceProvenance:'Official fifth-set Q&A confirms accumulated unhealable damage; shared simultaneous spell resolution.',
  officialRulings:['https://mushijingi.jimdofree.com/q-a-よくある質問-1/第５弾のカードについて/'],
  engine:['tests/issue20-spells.test.js'],cpu:['tests/issue20-spells.test.js'],human:['tests/issue20-spell-human-paths.cjs'],
  online:['server/test/issue20-spells.test.cjs'],serialization:['tests/issue20-spells.test.js']};
module.exports.set5_042={
  name:'ノミバッタ',status:'PLAYABLE',audited:false,image:'https://mushijingi.com/images/card/351.jpg',
  sourceProvenance:'SET5 catalog, SET6 official Q&A on the distinction between destruction and additional draw.',
  officialRulings:['https://mushijingi.jimdofree.com/q-a-よくある質問-1/第６弾のカードについて/'],
  engine:['tests/set8-territory-retaliation.test.js'],cpu:['tests/set8-territory-retaliation.test.js'],
  human:['tests/issue20-spell-human-paths.cjs'],online:['server/test/issue20-spells.test.cjs'],serialization:['tests/set8-territory-retaliation.test.js']};
module.exports.set5_051={name:'肉祓いの蒼玉',status:'PLAYABLE',rulingStatus:'PROVISIONAL',audited:false,
 image:'https://mushijingi.com/images/card/360.jpg',sourceProvenance:'SET5 catalog and fifth-set Q&A on current host color. Track first positive incoming damage per host and turn; equipping a second copy does not refresh the prevention.',
 engine:['tests/set8-territory-retaliation.test.js'],cpu:['tests/set8-territory-retaliation.test.js'],human:['server/test/issue20-spells.test.cjs'],online:['server/test/issue20-spells.test.cjs'],serialization:['server/test/issue20-spells.test.cjs']};

module.exports.set5_007 = {
  "id": "set5_007",
  "name": "アシナガグモ",
  "status": "PLAYABLE",
  "audited": false,
  "image": "https://mushijingi.com/images/card/316.jpg",
  "sourceProvenance": "Catalog record set5_007 and executable final-wave scenario.",
  "officialRulings": [
    "https://mushijingi.jimdofree.com/q-a-%E3%82%88%E3%81%8F%E3%81%82%E3%82%8B%E8%B3%AA%E5%95%8F/%E7%AC%AC%EF%BC%95%E5%BC%BE%E3%81%AE%E3%82%AB%E3%83%BC%E3%83%89%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6/"
  ],
  "engine": [
    "server/test/final-destruction.test.cjs"
  ],
  "cpu": [
    "server/test/final-destruction.test.cjs"
  ],
  "human": [
    "server/test/final-destruction.test.cjs"
  ],
  "online": [
    "server/test/final-destruction.test.cjs"
  ],
  "serialization": [
    "server/test/final-destruction.test.cjs"
  ],
  "unresolvedRulings": [
    "Order of simultaneous draw triggers and hand-size check"
  ],
  "notes": "Scenario evidence for the shared resolver. Separate per-card browser and CPU policy audits are pending.",
  "rulingStatus": "PROVISIONAL"
};

module.exports.set5_008 = {
  "id": "set5_008",
  "name": "セスジアカムカデ",
  "status": "PLAYABLE",
  "audited": false,
  "image": "https://mushijingi.com/images/card/317.jpg",
  "sourceProvenance": "Catalog record set5_008 and executable final-wave scenario.",
  "officialRulings": [
    "https://mushijingi.jimdofree.com/q-a-%E3%82%88%E3%81%8F%E3%81%82%E3%82%8B%E8%B3%AA%E5%95%8F/%E7%AC%AC%EF%BC%95%E5%BC%BE%E3%81%AE%E3%82%AB%E3%83%BC%E3%83%89%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6/"
  ],
  "engine": [
    "server/test/issue20-spells.test.cjs"
  ],
  "cpu": [
    "server/test/issue20-spells.test.cjs"
  ],
  "human": [
    "server/test/issue20-spells.test.cjs"
  ],
  "online": [
    "server/test/issue20-spells.test.cjs"
  ],
  "serialization": [
    "server/test/issue20-spells.test.cjs"
  ],
  "unresolvedRulings": [],
  "notes": "Scenario evidence for the shared resolver. Separate per-card browser and CPU policy audits are pending."
};

module.exports.set5_034 = {
  "id": "set5_034",
  "name": "サソリカミキリ",
  "status": "PLAYABLE",
  "audited": false,
  "image": "https://mushijingi.com/images/card/343.jpg",
  "sourceProvenance": "Catalog record set5_034 and executable final-wave scenario.",
  "officialRulings": [
    "https://mushijingi.jimdofree.com/q-a-%E3%82%88%E3%81%8F%E3%81%82%E3%82%8B%E8%B3%AA%E5%95%8F/%E7%AC%AC%EF%BC%95%E5%BC%BE%E3%81%AE%E3%82%AB%E3%83%BC%E3%83%89%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6/"
  ],
  "engine": [
    "server/test/issue20-spells.test.cjs"
  ],
  "cpu": [
    "server/test/issue20-spells.test.cjs"
  ],
  "human": [
    "server/test/issue20-spells.test.cjs"
  ],
  "online": [
    "server/test/issue20-spells.test.cjs"
  ],
  "serialization": [
    "server/test/issue20-spells.test.cjs"
  ],
  "unresolvedRulings": [],
  "notes": "Scenario evidence for the shared resolver. Separate per-card browser and CPU policy audits are pending."
};

module.exports.set5_050 = {
  "id": "set5_050",
  "name": "草薙の紅剣",
  "status": "PLAYABLE",
  "audited": false,
  "image": "https://mushijingi.com/images/card/359.jpg",
  "sourceProvenance": "Catalog record set5_050 and executable final-wave scenario.",
  "officialRulings": [
    "https://mushijingi.jimdofree.com/q-a-%E3%82%88%E3%81%8F%E3%81%82%E3%82%8B%E8%B3%AA%E5%95%8F/%E7%AC%AC%EF%BC%95%E5%BC%BE%E3%81%AE%E3%82%AB%E3%83%BC%E3%83%89%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6/"
  ],
  "engine": [
    "server/test/final-equipment.test.cjs"
  ],
  "cpu": [
    "server/test/final-equipment.test.cjs"
  ],
  "human": [
    "server/test/final-equipment.test.cjs"
  ],
  "online": [
    "server/test/final-equipment.test.cjs"
  ],
  "serialization": [
    "server/test/final-equipment.test.cjs"
  ],
  "unresolvedRulings": [],
  "notes": "Scenario evidence for the shared resolver. Separate per-card browser and CPU policy audits are pending."
};

module.exports.set5_052 = {
  "id": "set5_052",
  "name": "蜜絶の翠鏡",
  "status": "PLAYABLE",
  "audited": false,
  "image": "https://mushijingi.com/images/card/361.jpg",
  "sourceProvenance": "Catalog record set5_052 and executable final-wave scenario.",
  "officialRulings": [
    "https://mushijingi.jimdofree.com/q-a-%E3%82%88%E3%81%8F%E3%81%82%E3%82%8B%E8%B3%AA%E5%95%8F/%E7%AC%AC%EF%BC%95%E5%BC%BE%E3%81%AE%E3%82%AB%E3%83%BC%E3%83%89%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6/"
  ],
  "engine": [
    "server/test/final-continuous.test.cjs"
  ],
  "cpu": [
    "server/test/final-continuous.test.cjs"
  ],
  "human": [
    "server/browser/final-continuous.cjs"
  ],
  "online": [
    "server/test/final-continuous.test.cjs"
  ],
  "serialization": [
    "server/test/final-continuous.test.cjs"
  ],
  "unresolvedRulings": [],
  "notes": "Local and projected board checks; see named browser scenario."
};
