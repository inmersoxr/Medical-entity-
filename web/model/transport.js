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
export const localTransport = {
  profiles,
  async world(actor) { await initialize(); return state(snapshot => readWorld(snapshot,actor)); },
  async entity(actor,key) { await initialize(); return state(snapshot => readEntity(snapshot,actor,key)); },
  async command(actor,command) {
    await initialize();
    await state(snapshot => applyCommand(snapshot,actor,command),true);
    notifications?.postMessage('worldchange');
  },
  async control(action, body) {
    if (action!=='chapter') throw Error('Los puntos de control están disponibles en un ensayo compartido');
    await initialize();
    await state(snapshot=>setChapter(snapshot,body.scene),true);
    notifications?.postMessage('worldchange');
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
