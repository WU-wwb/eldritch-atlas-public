// Group retries without mutating the full telegram history.
export function archive(s,view){
 const groups=new Map(), chains=new Map()
 const evidence=new Map(s.evidence.map(e=>[e.logId,e]))
 for(const l of s.logs){
   const e=evidence.get(l.id), type=l.type||e?.type
   if(view==='reveal'&&e&&e.arc!==s.arc)continue
   if(type==='fight'){
     if(!l.keyFight&&!e)continue
   }else if(type==='close'){
     continue
   }else if(!['task','investigate','escort','intercept','summon','relay','fieldwork','threat','pulse','betray'].includes(type)&&!l.awakening&&l.kind!=='reveal')continue
   let key=l.id
   if(type==='relay')key='relay'+l.city
   if(type==='task')key=l.card||'task'+l.index
   if(type==='fight'){
     key=chains.get(l.city)||l.id
     if(l.kind==='success')chains.delete(l.city)
     else chains.set(l.city,key)
   }
   const attempts=groups.get(key)||[]
   attempts.push(l)
   groups.delete(key)
   groups.set(key,attempts)
 }
 return [...groups.values()].reverse()
}
