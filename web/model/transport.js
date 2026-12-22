import { applyCommand, fresh, readEntity, readWorld, schemaVersion, setChapter, upgradeTopology } from './world.js';
import { profiles } from './profiles.js';

const databaseName = 'entity-santa-ana-pages';
const notifications = typeof window !== 'undefined' && typeof BroadcastChannel === 'function'
  ? new BroadcastChannel(databaseName) : null;
let connection;
function database() {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('institution');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return connection;
}
async function state(operation, mutate = false) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('institution', mutate ? 'readwrite' : 'readonly');
    const table = tx.objectStore('institution');
    const request = table.get('world');
    let output;
    let failure;
    request.onsuccess = () => {
      try {
        const initial = request.result?.version === schemaVersion ? request.result : fresh();
        output = operation(initial);
        if (mutate) table.put(output,'world');
      } catch (error) {
        failure = error;
        tx.abort();
      }
    };
    tx.onabort = () => reject(failure || tx.error || Error('No se pudo guardar la operación'));
    tx.oncomplete = () => resolve(output);
  });
}
let initialized;
function initialize() {
  initialized ??= state(upgradeTopology, true);
  return initialized;
}
async function controlCheckpoint(action,body) {
  const label=String(body.label??'').trim().slice(0,100);
  if (action==='checkpoint' && !label) throw Error('Pon un nombre al punto de control');
  if (!['checkpoint','list','restore'].includes(action)) throw Error('Control desconocido');
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('institution',action==='list'?'readonly':'readwrite');
    const table=tx.objectStore('institution');
    const index=table.get('checkpoints');
    let result;
    let failure;
    index.onsuccess=()=>{
      const points=index.result??[];
      if (action==='list') { result=points; return; }
      if (action==='restore'&&!points.some(point=>point.id===body.id)) {
        failure=Error('Punto de control no encontrado');
        tx.abort();
        return;
      }
      if (action==='restore') {
        const saved=table.get('checkpoint:'+body.id);
        saved.onsuccess=()=>{
          if (!saved.result) { failure=Error('Punto de control no encontrado');tx.abort();return; }
          const current=table.get('world');
          current.onsuccess=()=>{
            const restored=upgradeTopology(saved.result);
            table.put({...restored,generation:crypto.randomUUID(),revision:(current.result?.revision??0)+1},'world');
          };
        };
        return;
      }
      const current=table.get('world');
      current.onsuccess=()=>{
        result={id:crypto.randomUUID(),label};
        table.put([...points,result],'checkpoints');
        table.put(current.result,'checkpoint:'+result.id);
      };
    };
    tx.onabort=()=>reject(failure??tx.error??Error('No se pudo guardar el punto de control'));
    tx.oncomplete=()=>{
      if (action==='restore') notifications?.postMessage('worldchange');
      resolve(result);
    };
  });
}
export const localTransport = {
  profiles,
  async world(actor) { await initialize(); return state(snapshot => readWorld(snapshot,actor)); },
  async entity(actor,key) { await initialize(); return state(snapshot => readEntity(snapshot,actor,key)); },
  async command(actor,command) {
    await initialize();
    await state(snapshot => applyCommand(snapshot,actor,command),true);
    notifications?.postMessage('worldchange');
  },
  async control(action, body={}) {
    await initialize();
    if (action==='chapter' || action==='reset') {
      await state(snapshot=>action==='chapter' ? setChapter(snapshot,body.scene) : fresh(),true);
      notifications?.postMessage('worldchange');
      return;
    }
    return controlCheckpoint(action,body);
  },
  subscribe(callback) {
    notifications?.addEventListener('message',callback);
    window.addEventListener('focus',callback);
    return () => {
      notifications?.removeEventListener('message',callback);
      window.removeEventListener('focus',callback);
    };
  }
};

// Optional remote Entity Core bridge. Identity tokens come from the host session.
export function coreTransport(base, tokenFor) {
  async function request(actor, path, body) {
    const response = await fetch(new URL('v1/healthcare/' + path,base), {
      method:body ? 'POST' : 'GET', headers:{
        Authorization:'Bearer ' + await tokenFor(actor), ...(body ? {'Content-Type':'application/json'} : {})
      }, body:body ? JSON.stringify(body) : undefined
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.detail || 'El servicio no pudo completar la operación');
    return result;
  }
  return {
    profiles,
    world:actor => request(actor,'world'),
    entity:(actor,key) => request(actor,'entity/' + encodeURIComponent(key)),
    command:(actor,body) => request(actor,'command',body),
    subscribe(callback) {
      const interval = window.setInterval(callback,2500);
      return () => window.clearInterval(interval);
    }
  };
}
