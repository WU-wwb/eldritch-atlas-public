import {arcs} from './data.js'
export function radar(values,extra){
 const base=values
 if(extra)values=values.map((x,i)=>x+extra[i])
 const unit=65/Math.max(5,...values)
 const labels=['学识','影响','观察','力量','意志']
 function point(i,r){
   const a=i*Math.PI*2/5
   return [120+Math.sin(a)*r,97-Math.cos(a)*r]
 }
 const shape=rs=>rs.map((r,i)=>point(i,r).join(',')).join(' ')
 const points=values.map(v=>v*unit)
 return '<svg class="radar" viewBox="0 0 240 192" role="img" aria-label="'+labels.map((t,i)=>t+values[i]).join('，')+'">'+
 [1,2,3,4,5].map(l=>'<polygon points="'+shape(values.map(()=>unit*l))+'" stroke="#cfb37977" fill="none"/>').join('')+
 labels.map((_,i)=>'<path d="M120 97L'+point(i,65).join(' ')+'" stroke="#cfb37966"/>').join('')+
 (extra?'<polygon points="'+shape(base.map(v=>v*unit))+'" stroke="#fff" stroke-dasharray="3 2" fill="none"/>':'')+
 '<polygon points="'+shape(points)+'" stroke="#f2cf85" stroke-width="2" fill="#bc884880"/>'+
 labels.map((t,i)=>{
 const [x,y]=point(i,points[i]),[tx,ty]=point(i,81)
 return '<circle cx="'+x+'" cy="'+y+'" r="3.6" fill="#ffe6ae"/><text x="'+tx+'" y="'+(ty+5)+'" text-anchor="middle" fill="#f3dfb8" font-size="15">'+t+' '+values[i]+'</text>'
 }).join('')+'</svg>'
}
let boss=0,frame
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function gallery(){
 return '<div class="gallery">'+arcs.map((a,i)=>'<img alt="" src="./arc'+i+'.webp">').join('')+'<canvas></canvas></div><div class="selector">'+arcs.map((a,i)=>'<button data-boss="'+i+'" aria-label="'+a.god+'" data-tip="'+a.god+'"><img alt="" src="./arc'+i+'.webp"></button>').join('')+'</div>'
}
export function weather(modal){
 cancelAnimationFrame(frame)
 const stage=modal.querySelector('.gallery')
 if(!stage)return
 const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d')
 const buttons=modal.querySelectorAll('[data-boss]')
 let since=performance.now(),last=since
 function select(i){
   boss=i;since=performance.now()
   buttons.forEach((b,j)=>{
     b.setAttribute('aria-pressed',String(j===i))
     stage.children[j].classList.toggle('lit',i===j)
   })
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i))
 select(boss)
 const dust=particles(220)
 function animate(now){
   if(!stage.isConnected||!modal.open)return
   if(now-since>11000&&!reduced.matches&&!document.hidden&&!modal.querySelector('.selector:hover,.selector:focus-within'))select((boss+1)%3)
   const dt=Math.min(50,now-last)/1000;last=now
   paintWeather(canvas,ctx,dust,boss,now,dt)
   frame=requestAnimationFrame(animate)
 }
 frame=requestAnimationFrame(animate)
}
export const currentBoss=()=>boss

const particles=count=>Array.from({length:count},()=>({x:Math.random(),y:Math.random(),v:.4+Math.random(),phase:Math.random()*6.28}))
function paintWeather(canvas,ctx,dust,boss,now,dt,crisis=false,urgent=false){
   const speed=urgent?1.35:1
   const count=crisis?Math.min(dust.length,Math.max(80,Math.ceil(canvas.clientWidth*canvas.clientHeight/(urgent?2500:4000)))):dust.length
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   ctx.clearRect(0,0,w,h)
   if(!reduced.matches&&!document.hidden){
     ctx.fillStyle=boss===1?'#ffce81':'#dec2ff'
     ctx.strokeStyle='#b4ddff'
     for(let i=0;i<count;i++){
       const p=dust[i]
       const rain=boss===0
       p.x=(p.x+dt*speed*p.v*(rain?-.23:boss===1?.08:.01)+1)%1
       p.y=(p.y+dt*speed*p.v*(rain?1.14:-.057)+1)%1
       const x=p.x*w,y=p.y*h
       ctx.globalAlpha=rain?p.v*.24:.32+.29*Math.sin(now*.002+p.phase)
       if(crisis){
         ctx.globalAlpha=Math.min(1,ctx.globalAlpha*(1.15+Math.abs(p.x-.5)))
         if(!rain){
           ctx.fillStyle=boss===1?'#ff6429':'#bf77ff'
           ctx.globalAlpha*=.26
           ctx.beginPath()
           ctx.arc(x+10*Math.sin(p.phase+now*.001),y,p.v*5,0,Math.PI*2)
           ctx.fill()
           ctx.globalAlpha/=.26
           ctx.fillStyle=boss===1?'#ffdb87':'#fbeaff'
         }
       }
       ctx.beginPath()
       if(rain){ctx.moveTo(x,y);ctx.lineTo(x-5*p.v,y+16*p.v);ctx.stroke()}
       else{ctx.arc(x+10*Math.sin(p.phase+now*.001),y,p.v*1.6,0,Math.PI*2);ctx.fill()}
     }
   }
}

// Visual-only weather uses the room's phase without touching its random stream.
export function crisisWeather(tokens){
 let layer,frame,arc,urgent,last
 function animate(now){
   if(!layer.isConnected||document.hidden||reduced.matches)return
   if(now-last>=32){
     paintWeather(layer,ctx,dust,arc,now,Math.min(now-last,66)/1000,true,urgent)
     last=now
   }
   frame=requestAnimationFrame(animate)
 }
 let ctx,dust
 function restart(){
   cancelAnimationFrame(frame)
   ctx.clearRect(0,0,layer.width,layer.height)
   last=performance.now()
   frame=requestAnimationFrame(animate)
 }
 return (state,left)=>{
   if(!state.awake||state.end){
     if(layer){
       cancelAnimationFrame(frame)
       reduced.removeEventListener('change',restart)
       document.removeEventListener('visibilitychange',restart)
       layer.remove()
       layer=ctx=dust=null
     }
     return
   }
   arc=state.arc
   urgent=left<=40
   if(!layer){
     layer=document.createElement('canvas')
     layer.setAttribute('aria-hidden','true')
     tokens.before(layer)
     ctx=layer.getContext('2d')
     dust=particles(480)
     reduced.addEventListener('change',restart)
     document.addEventListener('visibilitychange',restart)
     restart()
   }
   const style='crisisWeather storm'+arc+(urgent?' urgent':'')
   if(layer.className!==style)layer.className=style
 }
}
