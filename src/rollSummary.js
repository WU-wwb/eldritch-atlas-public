import {fearLoss,goal,items} from './rules.js'
import {incoming} from './expedition.js'

export function rollSummary(s,p){
 const r=p.roll, n=r.dice.filter(d=>d>=5).length
 const fear=r.phase==='fear', pass=n>=r.need
 const effects=[]
 let target='需 '+r.need+' 颗成功',next='确认结果',risk=false
 function loss(stat,amount){
   if(!amount)return
   const drug=stat==='hp'?'medkit':'tonic',label=stat==='hp'?'体力':'理智'
   effects.push(label+' −'+Math.min(amount,p[stat]))
   if(amount<p[stat])return
   if(p.items.includes(drug))effects.push('自动使用'+items[drug].name+'，'+label+'恢复至 3')
   else{effects.push('将失能');risk=true}
 }
 if(r.foe){
   if(fear){
     target='恐惧 '+r.foe.horror
     loss('san',fearLoss(r))
     if(!risk)next='掷力量骰'
   }else{
     const hp=s.sites[p.city].enemy
     target='伤害 '+r.foe.damage+'　韧性 '+hp
     loss('hp',incoming(s,p,r,n).loss)
     if(n)effects.push(n>=hp?'击退'+r.foe.name:'韧性 −'+n)
   }
 }else if(r.wave){
   effects.push(r.desc)
 }else{
   if(r.cumulative){
     const total=goal(s)
     target='进度 '+s.seal+' / '+total
     if(pass)effects.push('预计进度 '+Math.min(total,s.seal+(r.seaJob?1:n))+' / '+total)
   }
   if(!pass){
     if(r.result){
       const {loss:kind,amount,penalty}=r.result
       if(kind==='hp'||kind==='san')loss(kind,Math.abs(amount))
       else effects.push(kind==='delay'?'耽搁 '+amount+' 小时':penalty)
     }else if(!r.ward){
       loss('san',1)
       if(r.type==='intercept')effects.push('货箱放行')
     }else effects.push('外门抵挡了低语')
   }else if(!r.cumulative){
     effects.push(r.result?.reward||({close:'封闭异界之门',escort:'货箱发运',intercept:'扣下货箱',summon:'完成召唤'})[r.type]||'检定通过')
   }
 }
 return {n,target,effects,next,risk}
}
