import {threats} from './content/threats.js'
import {fieldwork} from './content/fieldwork.js'
import seaJobs from '../design/build/seaJobs.json' with {type:'json'}
import gates from '../design/build/gates.json' with {type:'json'}
import support from '../design/build/support.json' with {type:'json'}
import book from '../design/draft08/copy.json'
export const cards=Object.fromEntries(book.cards.concat(seaJobs,support,gates,fieldwork,threats).map(c=>[c.id,c]))
cards.seafoe.image='seaWatch.webp'
cards.gateLondon={
 id:'gateLondon',arc:'gate',place:'london',type:'主线',title:'门外的雨声',action:'固定门框',image:'gateRelay.webp',
 body:'书铺隔壁的门虚掩着。雨水从门底下流出来，沿着台阶往街上淌。木匠拆下松动的铜牌，露出底下三道新刻的凹槽。\n\n东京来电说，测绳每往回收一尺，门框就往里陷一寸。木匠把两根橡木撑条斜抵在门楣下，等你照着图纸给他指出下钉的地方。',
 ok:'第三枚钉子敲进去，门框稳住了。过了几秒，东京发来一行字。你们刚才是不是敲了三下？',
 fail:'撑条滑出了凹槽。木匠扶住门楣，叫人再取一根长些的来。'
}
cards.gate5={...cards.gate5,place:'tokyo',action:'收绳闭门'}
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
 if(/^raid[0-7]$/.test(id))return '<img class="scene raid" alt="" src="./'+id+'.webp">'
 if(cards[id]?.image)return '<img class="scene" alt="" src="./'+cards[id].image+'">'
 if(['sponsor','escort','intercept','summon'].includes(id))return '<img class="scene freightArt" alt="" src="./'+id+'.webp">'
 const i=images.findIndex(list=>list.split(' ').includes(id))
 return '<img class="scene" alt="" src="./scene'+(i<0?7:i)+'.webp">'
}
export function story(arc,status){
 const part=book.story.find(x=>x[0]===['sea','cult','gate'][arc]&&x[1]===status)
 return part?'<h3>'+part[2]+'</h3><p class="prose">'+part[3]+'</p>':''
}
