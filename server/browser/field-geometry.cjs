'use strict';
const assert=require('node:assert/strict');

// Exercise the live grid independently of the match state and restore the original nodes.
module.exports=async function checkFieldGeometry(page){
  const viewport=page.viewportSize();
  const originalTheme=await page.locator('#board').getAttribute('data-theme');
  for(const theme of ['competition','forest','classic',originalTheme]){
    await page.locator('.rail [data-role=menu]').click();
    await page.getByText('盤面テーマ',{exact:true}).click();
    await page.locator('[data-swatch="'+theme+'"]').click();
    assert.equal(await page.locator('#board').getAttribute('data-theme'),theme);
    assert.equal(await page.evaluate(()=>localStorage.getItem('mushi.battle.theme.v3')),theme);
  }
  await page.locator('.rail [data-role=menu]').click();
  const level=page.locator('#sheet button').filter({hasText:/^演出　/});
  for(const name of ['リッチ','軽量','標準']){
    await level.click();
    assert.equal(await page.evaluate(()=>localStorage.getItem('mushi.motion.v3')),name);
  }
  await page.locator('#sheet [data-role=close]').click();
  try {
    for(const height of [667,548]){
      await page.setViewportSize({width:375,height});
      const results=await page.evaluate(()=>{
        const board=document.querySelector('#board');
        const arena=board.querySelector('.live-arena');
        const fields=['#enemy','#own'].map(selector=>arena.querySelector(selector));
        const rows=[...arena.children];
        const measure=()=>rows.map(row=>{
          const rect=row.getBoundingClientRect();
          return [rect.top,rect.bottom];
        });
        const original=board.dataset.theme;
        const saved=fields.map(field=>[...field.children]);
        const expanded=arena.classList.contains('hand-expanded');
        const results=[];
        function setField(i,occupied){
          const cards=occupied?saved[i]:[];
          fields[i].replaceChildren(...cards);
          fields[i].dataset.count=cards.length;
        }
        try{
          for(const theme of ['competition','forest']){
            board.dataset.theme=theme;
            for(const open of [false,true]){
              arena.classList.toggle('hand-expanded',open);
              const baseline=measure();
              for(const [enemy,own] of [[false,true],[false,false],[true,false],[true,true]]){
                setField(0,enemy);
                setField(1,own);
                results.push({theme,open,enemy,own,baseline,actual:measure()});
              }
            }
          }
        }finally{
          board.dataset.theme=original;
          arena.classList.toggle('hand-expanded',expanded);
          setField(0,true);
          setField(1,true);
        }
        return results;
      });
      for(const sample of results){
        assert.deepEqual(sample.actual,sample.baseline,JSON.stringify(sample));
        assert.equal(sample.actual.length,7);
        assert(sample.actual.every(([top,bottom])=>top>=0&&bottom>top&&bottom<=height+1));
      }
    }
  }finally{await page.setViewportSize(viewport);}
};
