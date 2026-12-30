import {experimental, playableMode} from '../src/edition.js'
import {idleRules} from '../src/pace.js'
import {defineRealtimeGame} from "../src/ohmygame/define-game.js";
import {createGame, act, tick} from "../src/rules.js";
import {cities, roles, difficultyId, fillTeam} from "../src/data.js";

type Match = ReturnType<typeof createGame>
type Room = {
  seats:string[], roles:number[], betrayal:boolean, mode:number, fill:number, difficulty:number, elapsed:number,
  idle?:ReturnType<typeof idleRules>, modifiedBy?:string, match:Match|null
}

function index(n:unknown, count:number):n is number{
  return typeof n==='number' && Number.isInteger(n) && n>=0 && n<count
}

function validate({type,phase,idle,hidden,role,who,item,to,betrayal,fill,difficulty,mode}:Record<string,unknown>){
  if(phase!==undefined){
    if((phase!=='strength'&&phase!=='fear')||!(type==='confirm'||type==='reroll'||type==='use'&&item==='charm'))throw new Error('战斗阶段无效')
    return type==='use'?{type,phase,item:'charm'}:{type,phase}
  }
  switch(type){
    case 'seat':
      if(mode!==undefined && mode!==playableMode(mode))break
      if(index(role,roles.length)) return {type,idle:idleRules(idle),role,mode:playableMode(mode),difficulty:difficultyId(difficulty),fill:index(fill,roles.length+1)&&fill>=3?fill:0,betrayal:betrayal===true}
      break
    case 'task':
      if(item===undefined)return {type}
      if(typeof item==='string'&&/^sea[A-Za-z]{1,12}$/.test(item))return {type,item}
      break
    case 'equip':
      if(!experimental)break
      if(typeof item==='string'&&item.length<=40)return {type,item}
      break
    case 'guard': case 'build':
      if(!experimental)break
      if(typeof to==='string'&&Object.hasOwn(cities,to)&&typeof item==='string'&&item.length<=40)return {type,to,item}
      break
    case 'focus': case 'ward': case 'rally':
      if(typeof item==='string'&&/^\d{1,6}$/.test(item))return {type,item}
      break
    case 'fieldwork': case 'close': case 'relay':return {type}
    case 'move':
      if(typeof to==='string' && Object.hasOwn(cities,to)){
        if(item==='ticket')return {type,to,item}
        if(item===undefined)return {type,to}
      }
      break
    case 'background':
      if(typeof hidden==='boolean')return {type,hidden}
      break
    case 'auto': case 'cast':return {type}
    case 'rescue': case 'invite': case 'assist':
      if(index(who,roles.length)) return {type,who}
      break
    case 'use':
      if(typeof item==='string' && item.length>0 && item.length<=30) return {type,item}
      break
    case 'investigate': case 'supply': case 'rest':
    case 'confirm': case 'fight': case 'escort': case 'intercept': case 'summon':
    case 'reroll': case 'betray': case 'pact': case 'ready':
      return {type}
  }
  throw new Error('未知或无效的行动')
}

export default defineRealtimeGame<Room,{},ReturnType<typeof validate>>({
  players:{min:2,max:6},
  tickMs:100,
  setup(ctx){
    return {seats:[...ctx.players],roles:ctx.players.map(()=>-1),betrayal:false,fill:0,difficulty:1,mode:0,elapsed:0,match:null}
  },
  input(){return {}},
  action:validate,
  tick(room,ctx,_inputs,dt,actions){
    if(!room.match){
      for(const {playerId,action} of actions){
        const i=room.seats.indexOf(playerId)
        if(i<0 || action.type!=='seat' || room.roles[i]>=0) continue
        room.roles[i]=action.role!
        if(playerId===ctx.ownerId) {room.idle=action.idle;room.modifiedBy=playerId;room.mode=playableMode(action.mode);room.betrayal=!!action.betrayal;room.fill=action.fill??0;room.difficulty=action.difficulty??1}
      }
      // A disconnect during role submission cannot hold the room indefinitely.
      if(++room.elapsed<30 && room.roles.includes(-1)) return
      const taken=new Set<number>()
      room.roles=room.roles.map((n,i)=>{
        let role=n<0?i:n
        while(taken.has(role)) role=(role+1)%roles.length
        taken.add(role)
        return role
      })
      const team=fillTeam(room.roles,room.fill)
      const bots=team.slice(room.seats.length).map((_,i)=>room.seats.length+i)
      room.match=createGame(team,Math.floor(ctx.random()*2147483646)+1,bots,room.betrayal&&room.seats.length>=3,true,dt,room.difficulty,room.mode,room.idle,room.modifiedBy)
      return
    }
    const s=room.match
    room.seats.forEach((id,i)=>{s.players[i].bot=!ctx.connected.includes(id)})
    for(const {playerId,action} of actions){
      const i=room.seats.indexOf(playerId)
      if(i<0 || s.players[i].bot || action.type==='seat' || s.end) continue
      if(action.type==='assist' && !index(action.who,s.players.length)) continue
      act(s,i,action)
    }
    if(!s.end) tick(s,dt)
  },
  endIf(room){
    const s=room.match
    if(!s?.end) return
    const winners=room.seats.filter((_,i)=>s.players[i].traitor?s.hereticWin:s.win)
    return winners.length?{winners}:{winners:[],draw:true}
  }
})
