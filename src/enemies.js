import enemies from '../design/build/enemies.json' with {type:'json'}

const smallNightmare=Object.fromEntries(Object.entries(enemies).map(([id,levels])=>
 [id,{...levels[2],toughness:levels[1].toughness}]
))

export function enemyAt(s,city){
 const t=s.sites[city]
 const id=t.enemy&&t.foe||['seafoe','cultfoe','gatefoe'][s.arc]||'fight'
 if(s.difficulty===2&&s.players.length<=3)return smallNightmare[id]
 return enemies[id][s.difficulty??1]
}

export function deployEnemy(s,city,amount,cap=3){
 const t=s.sites[city]
 if(!t.enemy){
   const foe=enemyAt(s,city)
   t.foe=foe.id
   t.encounterId=(t.encounterId||0)+1
   t.spawn='enemy'+t.encounterId
   t.enemy=Math.min(cap,amount??foe.toughness)
 }else if(t.enemy<cap)t.enemy=Math.min(cap,t.enemy+(amount??1))
}

export function enemyInfo(s,city){
 const site=s.sites[city]
 if(!site.enemy||site.wave)return ''
 const foe=enemyAt(s,city)
 return foe.name+'　恐惧 '+foe.horror+'　伤害 '+foe.damage+'　韧性 '+site.enemy
}

export function battleResult(r,before,after,hurt){
 const parts=[]
 if(r.panic)parts.push('理智 −'+r.panic)
 if(r.tonic)parts.push(r.tonic)
 if(hurt)parts.push('体力 −'+hurt)
 parts.push(after?r.foe.name+'　剩余韧性 '+after:'击退'+r.foe.name)
 return parts.join(' · ')
}
