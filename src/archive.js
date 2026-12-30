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

// Only investigations are evidence cards. Incidental scoring events and spendable
// reroll clues are separate. Match reveal() in acquisition order, not by title.
export function evidenceIndex(s){
 const logs=new Map(s.logs.map(l=>[l.id,l]))
 const groups=['船运记录','资金账册','门的符号'].map(name=>({name,entries:[],verified:0}))
 let inherited=null,total=0,verified=0
 for(const e of s.evidence){
   if(e.type!=='investigate'||!groups[e.arc])continue
   const group=groups[e.arc]
   const entry={...e,log:logs.get(e.logId)}
   group.entries.push(entry)
   total++
   if(!e.ok)continue
   verified++;group.verified++
   if(!inherited&&e.arc===s.arc)inherited=entry
 }
 if(!s.inherited||inherited?.card!==s.inherited)inherited=null
 const related=groups[s.arc]?.entries||[]
 const highlights=[...related].sort((a,b)=>Number(b.ok)-Number(a.ok)).slice(0,3)
 return {groups,total,verified,related,highlights,inherited}
}
