import gates from '../design/build/gates.json' with {type:'json'}
import support from '../design/build/support.json' with {type:'json'}
import book from '../design/draft08/copy.json'
export const cards=Object.fromEntries(book.cards.concat(support,gates).map(c=>[c.id,c]))
const images=[
 'cargo manifest sea1 sea3',
 'shipping account missing donor cult1',
 'chart stone sea2 gate1 gatefoe',
 'crate rest sick pass cult3',
 'seafoe rescue',
 'cult2 cult4 cult5 cultfoe fight',
 'seal gate2 gate3 gate4 gate5 anchor',
 'logbook',
 'bearing sea4 sea5'
]
export function illustration(id){
 if(cards[id]?.image)return '<img class="scene" alt="" src="./'+cards[id].image+'">'
 if(['sponsor','escort','intercept','summon'].includes(id))return '<img class="scene freightArt" alt="" src="./'+id+'.webp">'
 const i=images.findIndex(list=>list.split(' ').includes(id))
 return '<img class="scene" alt="" src="./scene'+(i<0?7:i)+'.webp">'
}
export function story(arc,status){
 const part=book.story.find(x=>x[0]===['sea','cult','gate'][arc]&&x[1]===status)
 return part?'<h3>'+part[2]+'</h3><p class="prose">'+part[3]+'</p>':''
}
