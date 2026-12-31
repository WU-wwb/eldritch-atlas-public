import {experimental, supportsMatch} from './edition.js'
import {enemyAt} from './enemies.js'
// 本地存档：只保存单人练习的对局快照，读写都做版本与结构校验，坏档一律视为没有存档。
import {goal,isFinal} from './rules.js'
const classicKey = 'atlas-save'
const developmentKey = 'atlas-save-expedition'
export const SAVE_KEY = experimental ? developmentKey : classicKey
export const SAVE_VERSION = 1

export function encodeSave(record, now = Date.now()) {
  return JSON.stringify({version: SAVE_VERSION, savedAt: now, ...record})
}

export function decodeSave(raw, roles) {
  if (!raw) return null
  let rec
  try { rec = JSON.parse(raw) } catch { return null }
  if (!rec || typeof rec !== 'object' || rec.version !== SAVE_VERSION) return null
  const s = rec.state
  if (!s || typeof s !== 'object' || !Array.isArray(s.players) || !s.players.length) return null
  const p = s.players[0]
  if (!p || !roles || !roles[p.role]) return null
  if (typeof s.time !== 'number' || !Number.isFinite(s.time)) return null
  if (typeof s.round !== 'number' || !Number.isFinite(s.round)) return null
  if (!Array.isArray(s.logs) || !Array.isArray(s.players)) return null
  if (s.end || !supportsMatch(s)) return null
  // Old saves only recorded remaining toughness. Freeze the current case's card.
  for(const [city,t] of Object.entries(s.sites||{})){
    if(t?.enemy&&!t.wave&&!t.foe)t.foe=enemyAt(s,city).id
  }
  // Do not recreate first-round preparations for a final already in progress.
  // Rule 22's non-sea fieldSpent described a blocked wave, not a preparation.
  if(s.live&&s.fieldwork&&s.fieldApplied==null&&Array.isArray(s.progress)&&[0,1,2].includes(s.arc)){
    s.fieldApplied=s.arc===0&&!!s.fieldSpent
    if(s.arc!==0&&isFinal(s))s.fieldLegacy=true
  }
  // Older sea finales credited extra successes and shared preparations.
  if(s.live&&s.arc===0&&Array.isArray(s.progress)&&(s.awake||s.progress.length===4)){
    s.seal=Math.min(s.seal,goal(s)-1)
    for(const q of s.players)if(q.roll?.card==='sea5'){
      Object.assign(q.roll,{card:s.awake?'seaExit':'seaAxis',seaJob:true,desc:'通过推进 1，失败失去 1 理智。'})
    }
  }
  return {
    state: s,
    me: 0,
    role: p.role,
    elapsed: Number.isFinite(Number(rec.elapsed)) ? Math.max(0, Number(rec.elapsed)) : 0,
    savedAt: Number.isFinite(Number(rec.savedAt)) ? Number(rec.savedAt) : 0,
  }
}

// Preserve pre-split expansion saves before the classic slot is reused.
function preserveLegacy(storage) {
  const raw = storage.getItem(classicKey)
  if (!raw) return
  let state
  try { state = JSON.parse(raw)?.state } catch { return }
  if (!state?.mode && !state?.players?.some?.(p => p?.kit)) return
  let key = developmentKey
  for (let i=1; storage.getItem(key) && storage.getItem(key)!==raw; i++) key = developmentKey+'-legacy-'+i
  if (storage.getItem(key) !== raw) storage.setItem(key, raw)
  storage.removeItem(classicKey)
}

export function loadSave(storage, roles) {
  if (!storage) return null
  try { preserveLegacy(storage); return decodeSave(storage.getItem(SAVE_KEY), roles) } catch { return null }
}

export function writeSave(storage, record, now = Date.now()) {
  if (!storage) return false
  try {
    if (!supportsMatch(record.state)) return false
    preserveLegacy(storage)
    storage.setItem(SAVE_KEY, encodeSave(record, now))
    return true
  } catch { return false }
}

export function clearSave(storage) {
  if (!storage) return false
  try { preserveLegacy(storage); storage.removeItem(SAVE_KEY); return true } catch { return false }
}
