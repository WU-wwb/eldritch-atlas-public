export const cues={
 cult1:'press',switchboard:'line',seaRope:'rope',gate3:'shaft',
 crate:'rail',intercept:'rail',sea2:'leaves',gate1:'leaves',
 plaster:'shelf',sea5:'winch',cult3:'crate'
}
export const samples={press:'印刷机',line:'接线台',rope:'船缆',shaft:'石洞',rail:'货车',leaves:'书页',shelf:'书架',winch:'绞盘',crate:'木箱'}

export function readLevels(store){
 const old=[0,42,75,100][store.getItem('atlas-volume')??2]??75
 const level=(key,fallback)=>{
   const value=Number(store.getItem('atlas-'+key)??fallback)
   return Number.isFinite(value)?Math.min(100,Math.max(0,value)):fallback
 }
 return {music:level('music',old),effects:level('effects',68),ambience:level('ambience',35)}
}

export function createFoley(){
 let current,active,timer,last=-Infinity
 const seen=new Set(),played=new Map()
 function stop(){
   clearTimeout(timer)
   current=null
   active?.pause()
   active=null
 }
 function play(name,level){
   if(!level||!Object.hasOwn(samples,name)||document.hidden)return
   active?.pause()
   const clip=new Audio('./foley/'+name+'.ogg')
   active=clip
   clip.volume=level*.003
   clip.play().catch(()=>{})
 }
 return {
   stop,
   reset(){stop();seen.clear();played.clear();last=-Infinity},
   preview(name,level){stop();play(name,level)},
   volume(level){if(!level)stop();else if(active)active.volume=level*.003},
   enter(card,level){
     if(current===card)return
     stop()
     const name=cues[card]
     if(!name||!level||document.hidden||seen.has(card))return
     current=card
     timer=setTimeout(()=>{
       const now=performance.now()
       if(document.hidden||now-last<10000||now-played.get(name)<60000)return
       seen.add(card);played.set(name,now);last=now
       play(name,level)
     },250)
   }
 }
}
