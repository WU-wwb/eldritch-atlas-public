import {roles} from './data.js'

export function score(s,i,menu,view,explore=17){
 if(menu)return {base:2,pressure:0,danger:0}
 if(s.end)return {base:0,pressure:0,danger:0}
 const p=s.players[i],role=roles[p.role]
 const danger=p.hp<=Math.max(2,role.hp/3)||p.san<=Math.max(2,role.san/3)
 const near=s.round>=5||s.round>=3&&s.time<=20
 const base=s.arc===null?(near?1:explore):[12,14,5][s.arc]
 const finale=s.awake||s.arc!==null&&s.progress.length===(s.arc===2?5:4)
 return {base,pressure:finale&&view!=='reveal'?27:0,danger:danger?6:0}
}

let ctx,master,lastMix,ending
const layers={}
function fade(param,value,seconds){
 const now=ctx.currentTime
 const start=param.value
 param.cancelScheduledValues(now)
 param.setValueAtTime(start,now)
 param.linearRampToValueAtTime(value,now+seconds)
}
function unlock(){
 if(!window.AudioContext)return
 if(!ctx){
   ctx=new AudioContext()
   master=ctx.createGain()
   master.gain.value=0
   master.connect(ctx.destination)
 }
 if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
}
if(typeof window!=='undefined'){
 for(const name of ['pointerdown','keydown','click'])window.addEventListener(name,unlock,{capture:true})
 document.addEventListener('visibilitychange',()=>{
   if(ctx&&!document.hidden)unlock()
 })
}
async function loop(id){
 const url='./music'+id+([2,5,27].includes(id)?'.mp3':'.ogg')
 const response=await fetch(url)
 if(!response.ok)throw Error(url+' '+response.status)
 const audio=await ctx.decodeAudioData(await response.arrayBuffer())
 const n=Math.round(audio.sampleRate*.04)
 // Blend the tail into the beginning and resume just after the overlap.
 for(let ch=0;ch<audio.numberOfChannels;ch++){
   const data=audio.getChannelData(ch)
   for(let i=0;i<n;i++){
     const j=data.length-n+i,t=i/n
     data[j]=data[j]*(1-t)+data[i]*t
   }
 }
 return audio
}
async function play(key,id,volume,duration){
 const layer=layers[key]??={id:0}
 const retry=layer.id===id&&layer.retryAt&&performance.now()>=layer.retryAt
 if(layer.id===id&&!retry){
   if(layer.volume!==volume&&layer.gain)fade(layer.gain.gain,volume,1)
   layer.volume=volume
   return
 }
 if(layer.id!==id)layer.failures=0
 layer.retryAt=0
 layer.id=id
 layer.volume=volume
 const turn=layer.turn=Symbol()
 let audio
 if(id){
   try{audio=await loop(id)}catch(e){
     if(turn!==layer.turn)return
     layer.retryAt=performance.now()+Math.min(30000,1500*2**layer.failures++)
     console.warn('音乐加载失败，稍后重试',id,e)
     return
   }
   if(turn!==layer.turn)return
 }
 if(layer.source){
   fade(layer.gain.gain,0,duration)
   layer.source.stop(ctx.currentTime+duration+.05)
   layer.source=layer.gain=null
 }
 if(!audio)return
 const source=layer.source=ctx.createBufferSource(),gain=layer.gain=ctx.createGain()
 source.buffer=audio
 source.loop=true
 source.loopStart=.04
 source.loopEnd=audio.duration
 source.connect(gain).connect(master)
 gain.gain.value=0
 source.start()
 fade(gain.gain,layer.volume,duration)
}
export function music(s,i,menu,view,muted,explore,level){
 if(!ctx)return
 const reading=view?.startsWith('outcome')||view==='preview'||s.players[i].roll
 const duck=view==='menu' ? .4 : view==='reveal' ? .45 : reading ? .71 : 1
 const mix=muted||document.hidden?0:level*duck
 if(lastMix!==mix){fade(master.gain,mix,muted ? .04:.3);lastMix=mix}
 const {base,pressure,danger}=score(s,i,menu,view,explore)
 const finish=!menu&&s.end
 play('base',base,pressure ? .21:.38,finish ? .5:base===2?1.5:base===1?3:s.arc!==null?3.5:2.5)
 play('pressure',pressure,s.awake?(.32+Math.max(0,4-Math.ceil(((s.last-s.round)*80+s.time)/40))*.05):.22,finish ? .5:2)
 play('danger',danger,.16,finish ? .5:1.5)
 if(finish&&!ending&&!muted&&level){
   const win=s.players[i].traitor?s.hereticWin:s.win
   ;(win?[293.66,440,587.33]:[293.66,233.08,146.83]).forEach((freq,j)=>{
     const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+.3+j*.26
     o.frequency.value=freq
     o.connect(g).connect(master)
     g.gain.value=0
     g.gain.setValueAtTime(0,at)
     g.gain.linearRampToValueAtTime(.13,at+.03)
     g.gain.exponentialRampToValueAtTime(.0001,at+2)
     o.start(at);o.stop(at+2)
   })
 }
 ending=finish
}
