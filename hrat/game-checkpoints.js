"use strict";

const checkpointFields=[
  "time","deaths","spawn","actors","controlled","switchedAt","shadowAnchored",
  "states","signals","history","echo","events","eventIndex","tools","collected","spentPower",
  "action","cable","surface","shot","throwImpact","enemyShots","burns","breath","breathLimit","protectedUntil"
];
const checkpointKey=id=>"stiny-checkpoint-v1:"+id;

function encodeGameCheckpoint(snapshot,run){
  if(!snapshot?.id||!Number.isInteger(snapshot.revision)||!run.checkpointId||run.won||run.lost||run.elementDeath)return null;
  try{
    const fields=Object.fromEntries(checkpointFields.map(key=>[key,run[key]]));
    const companion={shadow:run.level.shadow,shadowFollow:run.level.shadowFollow,companionMode:run.level.companionMode,returnAfter:run.level.returnAfter};
    const save={id:snapshot.id,revision:snapshot.revision,checkpointId:run.checkpointId,fields,companion};
    return JSON.stringify(save,(_key,value)=>{
      if(value instanceof Map)return {checkpointMap:[...value]};
      if(value instanceof Set)return {checkpointSet:[...value]};
      if(typeof value==="number"&&!Number.isFinite(value))return {checkpointNumber:String(value)};
      return value;
    });
  }catch{return null;}
}

function cacheGameCheckpoint(storage,snapshot,value,expected){
  try{
    const key=checkpointKey(snapshot.id);
    if(expected!==undefined&&storage.getItem(key)!==expected)return false;
    storage.setItem(key,value);return storage.getItem(key)===value;
  }catch{return false;}
}

// Preserve the raw v1 checkpoint format; extra metadata is ignored by restore.
// A token expresses causal ancestry, not a possibly skewed device clock.
const checkpointAckKey=id=>"stiny-checkpoint-ack-v1:"+id;
const checkpointToken=row=>row?{revision:row.revision,syncId:row.syncId??null,...(!row.syncId?{legacyCheckpoint:row.checkpoint}:{})}:null;
function sameCheckpointToken(a,b){
  return a===b||Boolean(a&&b&&a.revision===b.revision&&a.syncId===b.syncId);
}
function checkpointSync(value){
  try{return JSON.parse(value)?.checkpointSync??null;}catch{return null;}
}
function stampGameCheckpoint(value,expected){
  const data=JSON.parse(value);
  data.checkpointSync={id:crypto.randomUUID(),base:expected?{revision:expected.revision,syncId:expected.syncId}:expected};
  return JSON.stringify(data);
}
function checkpointRevision(value){
  try{return JSON.parse(value)?.revision;}catch{return undefined;}
}
function checkpointWasAcknowledged(storage,snapshot,local){
  try{
    const id=checkpointSync(local)?.id;
    return Boolean(id&&storage.getItem(checkpointAckKey(snapshot.id))===id);
  }catch{return false;}
}
function acknowledgeGameCheckpoint(storage,snapshot,value){
  try{
    const id=checkpointSync(value)?.id;
    if(id&&readGameCheckpoint(storage,snapshot)===value)storage.setItem(checkpointAckKey(snapshot.id),id);
  }catch{}
}
function gameCheckpointRecoveries(storage,snapshot){
  try{return storage.keys("stiny-checkpoint-recovery-v1:"+snapshot.id+":").map(key=>storage.getItem(key))
    .filter(value=>checkpointRevision(value)===snapshot.revision);
  }catch{return [];}
}
function preserveGameCheckpoint(storage,snapshot,value){
  try{
    const id=checkpointSync(value)?.id??crypto.randomUUID();
    storage.setItem("stiny-checkpoint-recovery-v1:"+snapshot.id+":"+id,value);
    return storage.getItem("stiny-checkpoint-recovery-v1:"+snapshot.id+":"+id)===value;
  }catch{return false;}
}
function replaceLocalCheckpointWithBackup(storage,snapshot,expected,value){
  if(readGameCheckpoint(storage,snapshot)!==expected)return false;
  if(expected&&expected!==value&&!preserveGameCheckpoint(storage,snapshot,expected))return false;
  return value?cacheGameCheckpoint(storage,snapshot,value,expected):clearGameCheckpoint(storage,snapshot,expected);
}
// A distinct, unacknowledged local branch is authoritative only on this device.
// Never infer recency from game time, checkpoint order or the device clock.
function chooseGameCheckpoint(local,row,snapshot,acknowledged){
  const cloud=row?.revision===snapshot.revision?row.checkpoint:null;
  const validLocal=checkpointRevision(local)===snapshot.revision?local:null;
  const expected=checkpointToken(row);
  if(!validLocal)return {value:cloud,expected,synced:Boolean(cloud),conflict:false};
  if(validLocal===cloud)return {value:validLocal,expected,synced:true,conflict:false};
  if(acknowledged){
    if(row&&row.revision===snapshot.revision)return {value:cloud,expected,synced:Boolean(cloud),conflict:false};
    return {value:validLocal,expected,synced:false,conflict:true};
  }
  const base=checkpointSync(validLocal)?.base;
  if(base!==undefined&&(base===null||base.syncId)&&sameCheckpointToken(base,expected))
    return {value:validLocal,expected,synced:false,conflict:false,retry:true};
  return {value:validLocal,expected,synced:false,conflict:true};
}

function readGameCheckpoint(storage,snapshot){
  try{return storage.getItem(checkpointKey(snapshot.id));}catch{return null;}
}

function restoreGameCheckpoint(checkpoint,snapshot,run){
  try{
    const save=JSON.parse(checkpoint,(_key,value)=>{
      if(value?.checkpointMap)return new Map(value.checkpointMap);
      if(value?.checkpointSet)return new Set(value.checkpointSet);
      if(value?.checkpointNumber)return Number(value.checkpointNumber);
      return value;
    });
    if(!save||save.id!==undefined&&save.id!==snapshot.id||save.revision!==snapshot.revision||!run.level.objects.some(o=>o.id===save.checkpointId&&o.type==="checkpoint"&&o.enabled))return false;
    const {fields}=save;
    if(!(fields.states instanceof Map)||!(fields.signals instanceof Map)||!(fields.collected instanceof Set)||
       !(fields.tools instanceof Set)||!(fields.spentPower instanceof Set)||
       !Number.isFinite(fields.time)||!Number.isInteger(fields.deaths)||fields.deaths<0||fields.deaths>=editorLifeCount||
       ![0,1].includes(fields.controlled)||fields.actors?.length!==2||
       !fields.actors.every(actor=>Number.isFinite(actor?.x)&&Number.isFinite(actor?.y))||
       ![...run.states.keys()].every(id=>fields.states.has(id)))return false;
    for(const key of checkpointFields)if(Object.hasOwn(fields,key))run[key]=fields[key];
    for(const key of ["shadow","shadowFollow","companionMode","returnAfter"]){
      if(Object.hasOwn(save.companion??{},key))run.level[key]=save.companion[key];
    }
    for(const o of run.level.objects)if(run.states.get(o.id)?.stepCollapsed)o.enabled=false;
    run.enemies=run.enemies.filter(o=>o.enabled);
    run.actor=run.actors[run.controlled];
    run.checkpointId=save.checkpointId;
    return true;
  }catch{return false;}
}

function clearGameCheckpoint(storage,snapshot,expected){
  try{
    if(!snapshot?.id)return false;
    const key=checkpointKey(snapshot.id);
    // When deletion was queued, never erase a new checkpoint written meanwhile.
    if(expected!==undefined&&storage.getItem(key)!==expected)return false;
    storage.removeItem(key);return true;
  }catch{return false;}
}
