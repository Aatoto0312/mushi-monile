const pw=require(process.env.MUSHI_PLAYWRIGHT_PATH);
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function run(kind){
 const browser=await pw[kind].launch(kind==='chromium'?{channel:'msedge'}:{});
 try{
 const page=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true});
 page.setDefaultTimeout(6000);
 page.on('pageerror',e=>console.error(e.message));
 await page.addInitScript(()=>Math.random=()=>0);
 await page.goto(pathToFileURL(path.resolve('index.html')).href,{waitUntil:'domcontentloaded'});
 for(const id of ['btn-vs-cpu','btn-deck-p1-kabuto','btn-deck-p2-okama'])await page.locator('#'+id).click();
 await page.locator('#cpu-b-shell').waitFor();
 const prepare=()=>{
  const ui=MushiBattle.ui,s=ui.state;
  s.phase='MAIN_PHASE';s.turnNumber=4;s.activePlayerId='P1';s.pendingEffect=null;
  function fill(pid,zone,ids){
   s.player(pid)[zone.toLowerCase()]=ids.map(cardId=>{
    const d=getCardDefinition(cardId);
    return new CardInstance({cardId,zone,instanceId:s.nextInstanceId(),baseHp:d.baseHp,currentHp:d.baseHp,controllerId:pid,ownerId:pid});
   });
  }
  fill('P1','FIELD',['kabutomushi','set8_033','namitentou','set5_007']);
  fill('P2','FIELD',['set6_001','set8_034','set5_008']);
  fill('P1','HAND',['set8_031','set5_050','set6_055','set6_014','set8_051']);
  s.player('P1').availableCost=17;ui.render();
 };
 await page.evaluate(prepare);
 for(const theme of ['competition','forest','classic']){
  await page.locator('.rail [data-role=menu]').click();
  await page.getByText('盤面テーマ',{exact:true}).click();
  await page.locator('[data-swatch='+theme+']').click();
  await page.waitForTimeout(2600);
  await page.evaluate(()=>Promise.all([...document.querySelectorAll('.live-arena img')].map(img=>img.decode().catch(()=>{}))));
  for(const height of [667,548]){
   await page.setViewportSize({width:375,height});
   const bounds=await page.locator('#enemy,#own,#hand,.live-arena .rail').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return [r.y,r.bottom]}));
   assert.equal(bounds.length,4);
   assert(bounds.every(([y,b],i)=>y>=0&&b<=height+1&&b>y&&(!i||y>=bounds[i-1][1]-1)),JSON.stringify(bounds));
   if(height===667)await page.screenshot({path:kind+'-'+theme+'.png',timeout:8000});
   await page.locator('#hand-toggle').click();
   await page.locator('#hand-toggle').click();
  }
  await page.setViewportSize({width:375,height:667});
  if(theme==='classic')continue;
  await page.evaluate(()=>{
   window.cues=[];
   if(!window.recording){
    window.recording=true;
    document.addEventListener('battle-cue',e=>window.cues.push(e.detail.type));
   }
   const ui=MushiBattle.ui,s=ui.state;
   const p=s.player('P1'),q=s.player('P2');
   p.field=p.field.slice(0,1);
   q.field=q.field.slice(0,2);
   for(const c of q.field)c.currentHp=c.baseHp=3000;
   p.hand.unshift(...['set8_015','namitentou'].map(cardId=>new CardInstance({cardId,instanceId:s.nextInstanceId(),zone:'HAND',ownerId:'P1',controllerId:'P1'})));
   ui.render();
   window.frames=[];
   const start=performance.now();
   function tick(t){window.frames.push(t);if(t-start<6000)requestAnimationFrame(tick)}
   requestAnimationFrame(tick);
   window.heap=performance.memory?.usedJSHeapSize;
  });
  await page.waitForTimeout(1600);
  const folder=process.env.MOTION_FRAMES;
  const start=Date.now();
  const capture=async()=>{
   if(!folder||kind!=='chromium')return;
   let n=0;
   while(Date.now()-start<5400){
    await page.screenshot({path:path.join(folder,theme+String(n++).padStart(4,'0')+'.jpg'),quality:90});
   }
   console.log(theme,n);
  };
  const geometry=()=>page.locator('.live-arena > *').evaluateAll(rows=>rows.map(row=>{
   const rect=row.getBoundingClientRect();
   return [rect.top,rect.bottom];
  }));
  const baseline=await geometry();
  const recording=capture();
  await page.waitForTimeout(400);
  for(const id of ['set8_015','namitentou']){
   await page.evaluate(id=>{
    const ui=MushiBattle.ui,s=ui.state;
    summonInsect(s,'P1',s.player('P1').hand.find(c=>c.cardId===id).instanceId);
    ui.render();
   },id);
  assert.deepEqual(await geometry(),baseline);
   await page.waitForTimeout(510);
  }
  for(const i of [0,2]){
   await page.evaluate(i=>{
    const ui=MushiBattle.ui,s=ui.state,a=s.player('P1').field[i];
    performAttack(s,a.instanceId,s.player('P2').field[0].instanceId,'INSECT',getEffectiveAttackSkills(s,a)[0].id);
    ui.render();
   },i);
   await page.waitForTimeout(1050);
  }
  await page.evaluate(()=>{
   const ui=MushiBattle.ui,s=ui.state;
   for(const target of [...s.player('P2').field])destroyInsect(s,target.instanceId,'SPELL',null);
   ui.render();
  });
  assert.deepEqual(await geometry(),baseline);
  await recording;
  await page.waitForTimeout(1800);
  const stats=await page.evaluate(()=>{
   const f=window.frames,ms=(f.at(-1)-f[0])/(f.length-1);
   return {ms,fps:1000/ms,cues,heap:[window.heap,performance.memory?.usedJSHeapSize],nodes:document.querySelectorAll('.battle-fx').length};
  });
  console.log(kind,theme,stats);
  assert.equal(stats.cues.filter(x=>x==='destroy').length,2);
  assert(stats.cues.includes('legend')&&stats.cues.includes('attack'));
  await page.evaluate(prepare);
  await page.waitForTimeout(2600);
 }
 }finally{await browser.close()}
}
Promise.all(['chromium','webkit'].map(run)).catch(e=>{console.error(e);process.exitCode=1});
