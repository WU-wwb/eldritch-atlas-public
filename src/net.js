import {lobbyVersion as rulesVersion, playableMode, supportsOnlineMatch} from './edition.js'
import {difficultyId} from './data.js'
import {init} from './ohmygame/client.js'
import {createMultiplayerClient} from './ohmygame/multiplayer.js'
import rules from '../server/rules.ts'

const validRole = n => Number.isInteger(n) && n >= 0 && n < 6

// Lobby choices are only hints. Each seat submits its own role to the
// deterministic rules once play starts; room messages never mutate gameplay.
export async function openNet(onUpdate, onError) {
  let sdk
  try {
    sdk = await init({allowLocalhost:true})
  } catch (e) {
    throw new Error('联机服务不可用，请刷新后重试或继续单人练习')
  }
  if (!sdk.multiplayer) throw new Error('当前公开版本未接入联机服务器，可继续单人练习')
  let idle={},mode=0,difficulty=1, fill=0, confirmed=false, id='', code='', state, status='idle', role=0, betrayal=false, requested=false
  const choices = new Map()
  const error = e => onError(e.message || String(e))
  const safely = fn => (...args) => {
    try {
      const result = fn(...args)
      return result?.catch ? result.catch(error) : result
    } catch(e) { error(e) }
  }
  function update(){
    const data = state?.game
    const players = (state?.players || []).map((p,i) => {
      const choice = choices.get(p.playerId)
      return {name:p.displayName, role:data?.match ? data.roles[i] : choice?.role ?? i,
        connected:p.connected, picked:!!choice,ready:p.connected && !!choice && (p.playerId===state.ownerId||choice.confirmed), owner:p.playerId===state.ownerId}
    })
    const owner = state?.ownerId === id
    onUpdate({status,code,owner,me:state?.players.findIndex(p=>p.playerId===id) ?? -1,
      phase:data?.match ? state.phase : 'lobby', players, game:data?.match ?? null,
      difficulty:data?.match?.difficulty??choices.get(state?.ownerId)?.difficulty??1,
      mode:data?.mode??choices.get(state?.ownerId)?.mode??0,
      compatible:players.every((p,i)=>choices.get(state.players[i].playerId)?.version===rulesVersion),
      fill:data?.fill??choices.get(state?.ownerId)?.fill??0,max:sdk.multiplayer.maxClients, betrayal:data?.betrayal ?? choices.get(state?.ownerId)?.betrayal ?? false})
  }
  let timer,lastSent=0
  const announce = safely((hello=false) => {
    const choice = {version:rulesVersion,mode,role, betrayal, hello, confirmed,fill,difficulty}
    choices.set(id,choice)
    clearTimeout(timer)
    const send=()=>{if(id){lastSent=Date.now();client.emit(choice)}}
    const delay=hello?0:260-(Date.now()-lastSent)
    if(delay>0)timer=setTimeout(send,delay)
    else send()
    update()
  })
  const client = createMultiplayerClient(sdk,{
    onReady(player,invite) {
      id=player
      code=invite || client.roomCode || code
      requested=false
      announce(true)
    },
    onStatus(value){status=value; update()},
    onError:error,
    onCommandResult(result){ if(!result.accepted) onError(result.error?.message || '房间操作未获批准') },
    onMessage(from,message){
      if(!validRole(message.role)) return
      choices.set(from,{version:message.version,mode:playableMode(message.mode),difficulty:difficultyId(message.difficulty),fill:[3,4,5,6].includes(message.fill)?message.fill:0,role:message.role, confirmed:message.confirmed===true, betrayal:message.betrayal===true})
      if(message.hello===true) announce()
      else update()
    },
    onSnapshot(snapshot){
      if(!supportsOnlineMatch(snapshot.state.game?.match)){
        reset()
        client.leave().catch(error)
        onError('该房间使用其他版本的规则，请重新建房')
        return
      }
      state=snapshot.state
      if(state.game?.match)difficulty=difficultyId(state.game.match.difficulty)
      if(state.game?.match)mode=playableMode(state.game.mode)
      code=client.roomCode || code
      if(state.phase!=='playing') requested=false
      else if(!state.game?.match && !requested && id) {
        requested=true
        queueMicrotask(safely(()=> {
          if(!client.sendAction({type:'seat', idle,mode,role, betrayal,fill,difficulty})) requested=false
        }))
      }
      update()
    }
  }, {rules})
  function reset(){
    clearTimeout(timer)
    confirmed=false
    choices.clear()
    state=undefined
    requested=false
    code=id=''
  }
  function options(name,n){
    reset()
    role=validRole(n)?n:0
    return sdk.auth.player ? {} : {displayName:String(name || '调查员').trim().slice(0,12) || '调查员'}
  }
  const dispose=()=>client.dispose()
  window.addEventListener('pagehide',dispose,{once:true})
  return {
    create:safely((name,n,enable=false,size=0,level=1,expansion=0,config={})=>{
      idle=config
      mode=playableMode(expansion)
      difficulty=difficultyId(level)
      fill=size
      betrayal=!!enable
      return client.createRoom(options(name,n))
    }),
    join:safely((invitation,name,n)=>{
      fill=0;betrayal=false;difficulty=1;mode=0
      const guest=options(name,n)
      code=invitation.trim()
      return client.joinRoom({...guest,roomCode:code}).catch(e=>{reset();update();throw e})
    }),
    reconnect:safely(async()=>{
      if(!await client.reconnect()) onError('暂无可恢复的房间')
    }),
    select:safely(n=>{
      if(validRole(n)&&!requested&&!state?.game?.match){confirmed=false;role=n;announce()}
    }),
    ready:safely(()=>{confirmed=!confirmed;announce()}),
    start:safely(()=>client.sendCommand('start')),
    restart:safely(()=>client.sendCommand('restart')),
    send:safely(a=>{if(!client.sendAction(a)) onError('房间连接已断开')}),
    leave:safely(async()=>{reset(); await client.leave(); update()}),
    dispose
  }
}
