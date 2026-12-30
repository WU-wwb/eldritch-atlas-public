export const durations={relay:10,rescue:8,investigate:10,task:14,rest:12,supply:4,pact:4,intercept:12,escort:12,summon:16,close:12,fight:8}
export const hours=n=>Math.ceil(n)+' 小时'
export const date=t=>'第 '+(1+Math.floor(t/24))+' 日 '+String(Math.floor(t%24)).padStart(2,'0')+' 时'
export const reaction={before:0,after:12,cost:0,cap:2}
export const idleFields={
 idleGainRate:['积累比例',0,1,.05,.5],poolCap:['池上限',0,30,1,8],
 perActionCap:['单次上限',0,10,1,4],maxRatio:['抵扣比例',0,.8,.05,.5],minHours:['最短耗时',1,4,1,2]
}
export function idleRules(input){
 const rules={applyTravel:input?.applyTravel!==false}
 for(const [key,[,min,max,step,fallback]] of Object.entries(idleFields)){
   const v=input?.[key]
   rules[key]=Number.isFinite(v)?Math.min(max,Math.max(min,Math.round(v/step)*step)).toFixed(2)*1:fallback
 }
 rules.perActionCap=Math.min(rules.poolCap,rules.perActionCap)
 return rules
}
export function durationFor(s,p,base,travel=false,spend=false){
 const c=s.idle
 if(!s.live||!c||!p.autoSpend||p.bot||!base||travel&&!c.applyTravel)return base
 const cut=Math.max(0,Math.min(Math.floor(p.pool+1e-8),c.perActionCap,Math.floor(base*c.maxRatio),base-c.minHours))
 if(spend)p.pool-=cut
 return base-cut
}
export function preview(s,p,h,travel=false){
 const net=durationFor(s,p,h,travel)
 return net===h?hours(h):hours(net)+'（省 '+(h-net)+' 时）'
}
