'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const pw=require(process.env.MUSHI_PLAYWRIGHT_PATH||'playwright');
const runtime=require('../lib/runtime.cjs');
const originalRuntime=runtime.createRuntime;

// One complete sequence covers both concealment sources and simultaneous halving.
function setup(c,s) {
  s.phase='MAIN_PHASE'; s.turnNumber=3; s.activePlayerId='P1'; s.pendingEffect=null;
  for(const id of s.playerOrder) for(const zone of ['field','hand','discard','food']) s.player(id)[zone]=[];
  function put(pid,id,zone,instanceId,hp){
    const def=c.getCardDefinition(id);
    s.player(pid)[zone.toLowerCase()].push(new c.CardInstance({instanceId,cardId:id,zone,ownerId:pid,controllerId:pid,
      baseHp:hp??def.baseHp,currentHp:hp??def.baseHp,enteredFieldTurn:1}));
  }
  put('P1','set8_031','FIELD','conceal-host');
  put('P1','namitentou','FIELD','conceal-ally');
  put('P2','kabutomushi','FIELD','conceal-victim',9000);
  put('P2','tonosamabatta','FIELD','conceal-hidden-enemy');
  put('P1','set8_047','HAND','conceal-pin'); put('P1','set8_056','HAND','conceal-spell');
  s.player('P1').availableCost=6;
}
runtime.createRuntime=()=>{
  const r=originalRuntime(),start=r.start;
  r.start=(...args)=>{const s=start(...args);setup(r.context,s);return s;};
  return r;
};
const {createCandidateServer}=require('../tools/candidate-server.cjs');
const viewport={width:375,height:667};

async function oldBoard(page,base){
  await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
  await page.locator('#btn-vs-human').click();
  await page.locator('#btn-deck-p1-kabuto').click();await page.locator('#btn-deck-p2-okama').click();
  if(await page.locator('#pass-overlay').isVisible())await page.locator('#btn-pass-ok').click();
  await page.evaluate(text=>{const ui=MushiBattle.ui;(0,eval)('('+text+')')(window,ui.state);ui.render();},setup.toString());
  const card=id=>page.locator('[data-instance-id="'+id+'"]:visible').first();
  const field=(side,id)=>page.locator('#'+side+'-field-zone [data-instance-id="'+id+'"]');
  async function select(side,id){
    const before=await page.evaluate(()=>{const p=getPendingEffect(MushiBattle.ui.state);return [p.playerId,p.selectionPurpose];});
    await field(side,id).click();
    const needsConfirm=await page.evaluate(([player,purpose])=>{const p=getPendingEffect(MushiBattle.ui.state);
      return p?.playerId===player&&p.selectionPurpose===purpose&&p.selectedIds?.length>0;},before);
    if(needsConfirm)await page.locator('#btn-end-turn').click();
  }
  await field('self','conceal-host').click();await page.locator('#skill-select-row button').filter({hasText:'神隠し'}).click();
  await field('opp','conceal-victim').click();
  await select('self','conceal-ally');
  assert(await page.evaluate(()=>findAnywhere(MushiBattle.ui.state,'conceal-ally').instance.faceDown));
  await card('conceal-pin').click();await page.locator('#card-detail-actions button').filter({hasText:'強化する'}).click();
  await field('self','conceal-host').click();await select('opp','conceal-hidden-enemy');
  assert(await page.evaluate(()=>findAnywhere(MushiBattle.ui.state,'conceal-hidden-enemy').instance.faceDown));
  await card('conceal-spell').click();await page.locator('#card-detail-actions button').filter({hasText:'術を使う'}).click();
  await select('self','conceal-host');
  assert(await page.evaluate(()=>{const s=MushiBattle.ui.state;return s.pendingEffect.playerId==='P2'&&s.player('P1').field.length===2&&s.pendingEffect.options.length===1;}));
  await select('opp','conceal-victim');
  const final=await page.evaluate(()=>{const s=MushiBattle.ui.state;return ['P1','P2'].map(id=>s.player(id).field.map(c=>[c.cardId,c.faceDown]));});
  assert.deepEqual(final,[[['namitentou',false]],[['tonosamabatta',false]]]);
}

async function startOnline(a,b,base){
  for(const p of [a,b]){
    await p.goto(base+'/online-b.html',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>!document.querySelector('#create').disabled);
  }
  await a.locator('#create').click();await a.locator('#room-code').waitFor();
  await b.locator('#code').fill(await a.locator('#room-code').innerText());await b.locator('#join').click();
  await b.locator('#room').waitFor();
  for(const control of ['#deck-apply','#ready'])for(const seat of [a,b]){
    const version=Number(await seat.locator('#board').getAttribute('data-version'));
    await seat.locator(control).click();
    await Promise.all([a,b].map(p=>p.waitForFunction(v=>Number(document.querySelector('#board').dataset.version)>v,version)));
  }
}
async function newBoard(a,b,base){
  await startOnline(a,b,base);
  const card=(p,zone,id)=>p.locator('[data-role="'+zone+'"] .unit[data-card-id="'+id+'"]');
  async function hand(id){
    if(await a.locator('[data-role=hand-toggle]').getAttribute('aria-expanded')!=='true')await a.locator('[data-role=hand-toggle]').click();
    await card(a,'hand',id).click();
  }
  async function choose(p,label,expectedCount){
    const list=p.locator('.online-choice-list');await list.waitFor();
    assert.equal(await list.locator('button').count(),expectedCount);
    await list.locator('button').filter({hasText:label}).click();await p.locator('[data-kind=CONFIRM_SELECTION]').click();
  }
  await require('./field-geometry.cjs')(a);
  await card(a,'own-field','set8_031').click();await a.getByRole('button',{name:'攻撃する',exact:true}).click();
  await a.locator('[data-skill]').filter({hasText:'神隠し'}).click();await card(a,'other-field','kabutomushi').click();
  await choose(a,'ナミテントウ',2);
  const hidden=(p,zone)=>p.locator('[data-role="'+zone+'"] [data-hidden=true]');
  await hidden(b,'other-field').waitFor();
  assert.equal(await hidden(b,'other-field').getAttribute('data-card-id'),null);
  await hand('set8_047');await a.getByRole('button',{name:'強化を使う',exact:true}).click();await card(a,'own-field','set8_031').click();
  await choose(a,'トノサマバッタ',2);
  await hidden(a,'other-field').waitFor();
  await hand('set8_056');await a.locator('#sheet [data-kind=SPELL]').click();
  await choose(a,'サルオガセツユムシ',1);
  await b.locator('.online-choice-list').waitFor();
  assert.equal(await a.locator('.online-choice-list:visible').count(),0);
  assert.equal(await a.locator('[data-role=own-field] .unit').count(),2);
  await b.reload({waitUntil:'domcontentloaded'});
  await choose(b,'カブトムシ',1);
  for(const [p,own,other] of [[a,'namitentou','tonosamabatta'],[b,'tonosamabatta','namitentou']]){
    await card(p,'own-field',own).waitFor();await card(p,'other-field',other).waitFor();
    assert.equal(await p.locator('[data-role=own-field] .unit').count(),1);
    assert.equal(await p.locator('[data-role=other-field] .unit').count(),1);
    assert.equal(await p.locator('.online-choice-list:visible').count(),0);
  }
}

for(const browserName of ['chromium','webkit'])for(const mode of ['legacy','online']){
  test(browserName+' '+mode+' at 375x667 resolves both concealments and face-up halving',async t=>{
    const app=createCandidateServer(process.env.MUSHI_CANDIDATE_DIRECTORY,{rng:()=>0});await app.start();t.after(()=>app.stop());
    const browser=await pw[browserName].launch(browserName==='chromium'&&process.env.MUSHI_CHROMIUM_CHANNEL!=='bundled'?{channel:'msedge'}:{});
    t.after(()=>browser.close());
    const errors=[];
    async function page(){
      const p=await browser.newPage({viewport,isMobile:true,hasTouch:true});p.setDefaultTimeout(7000);
      p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>Math.random=()=>0);return p;
    }
    const a=await page();
    if(mode==='legacy')await oldBoard(a,app.url);else await newBoard(a,await page(),app.url);
    assert.deepEqual(errors,[]);
  });
}
