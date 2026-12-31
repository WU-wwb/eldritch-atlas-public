export const cities = Object.fromEntries([
 ['sf','旧金山',-122,38,0],['boston','波士顿',-71,42,2],['london','伦敦',0,51,1],
 ['cairo','开罗',31,30,2],['shanghai','上海',121,31,1],['sydney','悉尼',151,-34,0],
 ['hawaii','檀香山',-158,21,0],['lima','利马',-77,-12,2],['rio','里约',-43,-23,1],
 ['cape','开普敦',18,-34,0],['tokyo','东京',140,36,2],['mumbai','孟买',73,19,0],
 ['mexico','墨西哥城',-99,19,2],['dakar','达喀尔',-17,15,0],['omsk','鄂木斯克',73,55,1]
].map(([id,name,lon,lat,type])=>[id,{name,lon,lat,type}]))
export {links} from './content/routes.js'
export const roles=[
 ['船长',7,5,[2,2,3,4,2],'航线精通 · 海陆行程可多走 1 段。一次走 2 段及以上，整程省 2 小时，可与联程票叠加。'],
 ['记者',5,7,[2,3,4,1,3],'调查成功时额外获得 1 条线索，共 2 条'],
 ['侦探',7,5,[2,2,4,3,2],'迎战敌人时，力量检定多掷 1 颗骰子'],
 ['外交官',6,6,[2,4,3,2,2],'领取物资时多得 1 件物品，背包最多放 4 件'],
 ['神秘学者',5,7,[4,1,2,2,4],'关闭异界之门时，学识检定多掷 2 颗骰子'],
 ['医生',6,6,[3,2,2,2,4],'休整时，所有未失能的队友各恢复 1 点体力和 1 点理智，不限地点']
].map(([name,hp,san,stats,skill])=>({name,hp,san,stats,skill}))
export const arcs=[{name:'南太平洋调查',god:'克苏鲁'},{name:'跨国教团调查',god:'奈亚拉托提普'},{name:'异界之门',god:'犹格·索托斯'}]

// Render previews and run lockstep with the same role priority.
export function fillTeam(humans,size){
 const team=[...humans]
 for(const role of [1,0,5,2,4,3]){
   if(team.length>=Math.min(size,roles.length))break
   if(!team.includes(role))team.push(role)
 }
 return team
}

export const difficulties=[
 {name:'轻松',hint:'异界魔物带来的恐惧较轻，古神醒来后也有更多时间。',clues:2},
 {name:'标准',hint:'教团信使、深潜者和异界魔物的攻击更重。',clues:2},
 {name:'噩梦',hint:'信使也会引发恐惧，深潜者更骇人。四人以上，敌人的基础韧性再加 1。',clues:2}
]
export const difficultyId=value=>value===0||value===2?value:1
