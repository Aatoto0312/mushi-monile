(function(root){
  'use strict';
  root.createBattleMotion=function(host){
    const board=host.parentElement;
    const key='mushi.motion.v3';
    const levels=['軽量','標準','リッチ'];
    let level=1,previous,playing=false,generation=0;
    try{level=levels.indexOf(localStorage.getItem(key));if(level<0)level=1;}catch{}
    const queue=[],active=new Set();
    const skip=document.createElement('button');
    skip.type='button';
    skip.className='motion-skip';
    skip.textContent='演出スキップ';
    skip.hidden=true;
    host.append(skip);
    function clear(){
      generation++;
      queue.length=0;
      for(const animation of active)animation.cancel();
      active.clear();
      playing=false;
      skip.hidden=true;
    }
    skip.onclick=clear;
    function setting(){
      const b=document.createElement('button');
      const label=()=>b.textContent='演出　'+levels[level]+'　›';
      label();
      b.onclick=()=>{
        clear();
        level=(level+1)%3;
        try{localStorage.setItem(key,levels[level]);}catch{}
        label();
      };
      return b;
    }
    function snapshot(battle){
      const players={};
      for(const [id,p] of Object.entries(battle.players)){
        const own=id===(battle.viewerId==='P2'?'P2':'P1');
        const lane=host.querySelector(own?'#own':'#enemy');
        const field=p.field.map((c,i)=>{
          const el=lane.children[i];
          const rect=el?.getBoundingClientRect();
          return {id:c.cardId,name:c.name,hp:c.currentHp,ap:c.skills?.map(s=>s.ap).join('/'),
            color:c.color,art:el?.querySelector('img')?.src,rect,el};
        });
        players[id]={field,counts:p.counts,own};
      }
      return {players,turn:battle.turn,phase:battle.phase,last:battle.publicLog?.at(-1)?.id||0};
    }
    function animate(el,frames,duration,remove=false){
      try{
        const a=el.animate(frames,{duration,easing:'cubic-bezier(.2,.72,.26,1)'});
        active.add(a);
        return a.finished.catch(()=>{}).finally(()=>{active.delete(a);if(remove)el.remove();});
      }catch{if(remove)el.remove();return Promise.resolve();}
    }
    function effect(event){
      const {type,card,target,label}=event;
      const forest=board.dataset.theme==='forest';
      const light=level===0||matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration=light?180:forest?540:375;
      const r=card?.rect;
      const center=rect=>rect&&rect.width?{x:rect.left+rect.width/2,y:rect.top+rect.height/2}:{x:innerWidth/2,y:innerHeight*.45};
      const start=center(r),end=center(target?.rect||r);
      const color=({RED:'#ff7650',BLUE:'#69cfff',GREEN:'#72ffc1'})[card?.color]||(forest?'#ffdc86':'#62eeff');
      const work=[];
      function layer(cls,point){
        const node=document.createElement('span');
        node.className='battle-fx '+cls;
        node.setAttribute('aria-hidden','true');
        node.style.cssText='left:'+point.x+'px;top:'+point.y+'px;--fx:'+color;
        document.body.append(node);
        return node;
      }
      host.dispatchEvent(new CustomEvent('battle-cue',{bubbles:true,detail:{type,color:card?.color}}));
      if(!light&&type==='attack'&&card?.art){
        const ghost=layer('ghost',start);
        ghost.style.backgroundImage='url("'+card.art+'")';
        const dx=(end.x-start.x)*.78;
        const dy=target?(end.y-start.y)*.78:(start.y>innerHeight*.45?-100:100);
        work.push(animate(ghost,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale(1.08)',offset:.42},{transform:'none'}],duration,true));
      }
      if(!light&&type==='destroy'&&card?.art){
        const ghost=layer('ghost',start);
        ghost.style.backgroundImage='url("'+card.art+'")';
        work.push(animate(ghost,[{opacity:1},{opacity:0,transform:'translate('+ (innerWidth-32-start.x)+'px,'+((event.own?innerHeight*.72:40)-start.y)+'px) scale(.15) rotate(32deg)'}],duration,true));
      }
      if(!light&&card?.el?.isConnected&&['summon','legend','equip','damage'].includes(type)){
        const transform=type==='damage'?'translateX(-6px)':type==='equip'?'scale(.91)':'translateY(18px) scale(.7)';
        work.push(animate(card.el,[{transform,filter:'brightness(2)'},{transform:'scale(1.04)'},{transform:'none'}],duration));
      }
      if(!light){
        const count=(level===2?12:5)+(type==='legend'?10:0);
        for(let i=0;i<count;i++){
          const particle=layer(forest?'petal':'spark',end);
          const angle=i*360/count;
          work.push(animate(particle,[{transform:'rotate('+angle+'deg) translateX(6px)'},{transform:'rotate('+(angle+(forest?44:0))+'deg) translateX('+(type==='legend'?92:52)+'px)',opacity:0}],duration,true));
        }
      }
      const tag=layer('cue '+type,{x:Math.max(67,Math.min(innerWidth-67,end.x)),y:end.y});
      tag.textContent=label;
      work.push(animate(tag,[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.72},{opacity:0,transform:light?'none':'translateY(-26px)'}],duration,true));
      return Promise.all(work);
    }
    async function play(){
      if(playing)return;
      const token=generation;
      playing=true;
      skip.hidden=false;
      while(queue.length&&token===generation){
        try{await effect(queue.shift());}catch{clear();}
      }
      if(token===generation){playing=false;skip.hidden=true;}
    }
    function update(ctx){
      try{
        const b=ctx.view.battle;
        if(!ctx.connected||ctx.view.room.paused||board.dataset.theme==='classic'||document.hidden){reset();return;}
        const before=previous;
        previous=snapshot(b);
        if(!before||previous.turn<before.turn||previous.last<before.last){clear();return;}
        const add=(type,label,card,target,own)=>queue.push({type,label,card,target,own});
        const visible=[];
        const departed=[];
        const events=(b.publicLog||[]).filter(e=>e.id>before.last);
        let insertAt=queue.length;
        for(const [id,p] of Object.entries(previous.players)){
          const old=before.players[id];
          if(!old)continue;
          const left=old.field.slice();
          for(const card of p.field){
            if(!card.id)continue;
            visible.push(card);
            const i=left.findIndex(x=>x.id===card.id);
            if(i<0){
              if(!events.some(e=>e.text.includes('登場')))continue;
              const lr=root.MushijingiFullCatalogData?.find(x=>x.id===card.id)?.rarity==='LR';
              add(lr?'legend':'summon',lr?'✦ LR 召喚 ✦':'召喚',card);
              continue;
            }
            const prior=left.splice(i,1)[0];
            if(card.hp!==prior.hp)add(card.hp<prior.hp?'damage':'heal','HP '+(card.hp>prior.hp?'+':'')+(card.hp-prior.hp),card);
            if(card.ap!==prior.ap)add('stat','AP '+card.ap,card);
          }
          departed.push(...left.filter(x=>x.id));
          if(p.counts.discard>old.counts.discard&&events.some(e=>e.text.includes('破壊'))){
            for(const card of left)if(card.id&&card.el&&!card.el.isConnected&&p.field.length<old.field.length)add('destroy','破壊',card,null,p.own);
          }
          const side=p.own?'自分':'相手';
          if(p.counts.territory<old.counts.territory)add('territory',side+' · 縄張り取得');
          if(p.counts.food>old.counts.food)add('food',side+' · エサ配置');
          if(p.counts.deck<old.counts.deck&&p.counts.hand>old.counts.hand)add('draw',side+' · ドロー');
        }
        for(const e of events){
          const [source,dest]=e.text.split(' → ');
          const card=visible.find(x=>source.includes(x.name));
          const victim=visible.find(x=>dest?.includes(x.name))||departed.find(x=>dest?.includes(x.name));
          if(source.includes('ダメージ')&&victim&&departed.includes(victim)){
            const amount=e.text.match(/(\d+)$/);
            if(amount)queue.splice(insertAt++,0,{type:'damage',label:'−'+amount[1],card:victim});
          }
          if(source.includes('技使用'))queue.splice(insertAt++,0,{type:'attack',label:'攻撃',card,target:victim});
          if(source.includes('術使用'))add('spell','術発動',card);
          if(source.includes('強化装着'))add('equip','強化装着',visible.find(x=>dest?.includes(x.name)));
        }
        if(previous.turn!==before.turn)add('turn','TURN '+b.turn);
        if(queue.length>16)queue.splice(0,queue.length-16);
        if(queue.length)play();
      }catch{reset();}
    }
    function reset(){clear();previous=null;}
    return {update,reset,setting};
  };
})(window);
