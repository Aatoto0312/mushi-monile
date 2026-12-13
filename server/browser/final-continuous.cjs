'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const pw=require(process.env.MUSHI_PLAYWRIGHT_PATH || 'playwright');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {build}=require('../../scripts/build-online-candidate.cjs');
const {createCandidateServer}=require('../tools/candidate-server.cjs');

function setup() {
  const ui=MushiBattle.ui,s=ui.state;
  s.phase='MAIN_PHASE'; s.turnNumber=3; s.activePlayerId='P1'; s.pendingEffect=null;
  for(const pid of s.playerOrder) for(const z of ['field','food','hand','discard']) s.player(pid)[z]=[];
  s.player('P1').availableCost=12;
  function put(id,zone,label) {
    const d=getCardDefinition(id);
    const x=new CardInstance({cardId:id,instanceId:label,ownerId:'P1',controllerId:'P1',zone,
      baseHp:d.baseHp,currentHp:d.baseHp,faceDown:false});
    s.player('P1')[zone.toLowerCase()].push(x);
    return x;
  }
  put('higurashi','FIELD','cicada');
  const guard=put('set6_014','HAND','guard');
  summonInsect(s,'P1',guard.instanceId);
  const weevil=put('set8_034','FIELD','weevil');
  const spell=put('set8_064','HAND','gold');
  useSpell(s,'P1',spell.instanceId,weevil.instanceId);
  for(let i=0;i<6;i++) put('set6_045','FOOD','green'+i);
  put('set8_033','HAND','hopper');
  put('set5_052','HAND','mirror');
  ui.actionState={mode:'idle'};
  ui.render();
}

for(const engine of ['chromium','webkit']) test(engine+' both battle boards show continuous HP, AP and food color',async t=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'mushi-continuous-'));
  t.after(()=>{assert.equal(path.dirname(temp),path.resolve(os.tmpdir()));assert(path.basename(temp).startsWith('mushi-continuous-'));fs.rmSync(temp,{recursive:true});});
  const dir=process.env.MUSHI_CANDIDATE_DIRECTORY || path.join(temp,'candidate');
  if (!process.env.MUSHI_CANDIDATE_DIRECTORY) build(dir);
  const server=createCandidateServer(dir);await server.start();t.after(()=>server.stop());
  const browser=await pw[engine].launch(engine==='chromium'&&process.env.MUSHI_CHROMIUM_CHANNEL!=='bundled'?{channel:'msedge'}:{});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
  await page.addInitScript(()=>Math.random=()=>0);
  await page.goto(server.url+'/index.html');
  for(const id of ['btn-vs-cpu','btn-deck-p1-kabuto','btn-deck-p2-okama']) await page.locator('#'+id).click();
  await page.locator('#cpu-b-shell').waitFor();
  await page.evaluate(setup);
  await require('./field-geometry.cjs')(page);
  const field=id=>page.locator('[data-role="own-field"] [data-card-id="'+id+'"]');
  const hand=id=>page.locator('[data-role="hand"] [data-card-id="'+id+'"]');
  assert.match(await field('set6_014').innerText(),/300/);
  assert.match(await field('set8_034').innerText(),/1900/);
  if(await page.locator('[data-role="hand-toggle"]').getAttribute('aria-expanded')==='false') await page.locator('[data-role="hand-toggle"]').click();
  await hand('set8_033').click();await page.locator('[data-kind="SUMMON"]').click();
  await field('set8_033').waitFor();
  await hand('set5_052').click();await page.getByRole('button',{name:'強化を使う',exact:true}).click();
  await field('set8_033').click();
  await page.waitForFunction(()=>MushiBattle.ui.state.player('P1').field.find(c=>c.cardId==='set8_033')?.attachments.length===1);
  assert.match(await field('set8_033').innerText(),/1900/);
  await page.locator('[data-role="own-stats"] button').filter({hasText:'エサ'}).click();
  await page.locator('.zone-list button').first().click();
  assert.match(await page.locator('#sheet-body').innerText(),/COLORLESS|無色/);
  await page.locator('[data-role="close"]').click();
  await page.locator('[data-role="menu"]').first().click();
  await page.getByRole('button',{name:'設定・退出など',exact:true}).click();
  await page.getByRole('button',{name:'旧UIへ切り替え',exact:true}).click();
  await page.locator('#cpu-b-return').waitFor();
  const legacy=id=>page.locator('.field-card[data-instance-id="'+id+'"]');
  for(const [id,hp,ap] of [['hopper',1900,1600],['guard',300,300],['weevil',1900,300]]) {
    assert.equal(await legacy(id).locator('.card-hp').innerText(),'HP '+hp+'/'+hp);
    assert.equal(await legacy(id).locator('.card-atk').innerText(),'AP '+ap);
  }
  await page.evaluate(()=>{const ui=MushiBattle.ui;ui.state.phase=Phases.FOOD_PHASE;ui.render();});
  await legacy('hopper').click();
  await page.locator('#card-detail-modal').waitFor();
  assert.match(await page.locator('#card-detail-modal').innerText(),/蜜絶の翠鏡 \+800/);
  assert.deepEqual(errors,[]);
});
