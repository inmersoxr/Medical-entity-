import { applyCommand, fresh, readEntity, readWorld, setChapter, upgradeTopology } from '../web/model/world.js';
import { profiles } from '../web/model/profiles.js';
import { moment, scenes } from '../web/model/scenes.js';

const random = () => crypto.randomUUID();
const token = () => random() + random();
const hash = async value => Array.from(new Uint8Array(
  await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
), byte => byte.toString(16).padStart(2,'0')).join('');
const error = (status,message) => Object.assign(Error(message),{status});

function split(snapshot) {
  const raw = JSON.stringify(snapshot);
  const pieces = [];
  // Max row size in D1 is specified in bytes. This is safe even for four-byte characters.
  let index=0;
  while (index<raw.length) {
    let end=Math.min(index+200_000, raw.length);
    const trailing=raw.charCodeAt(end-1);
    if (trailing>=0xd800&&trailing<=0xdbff) end--;
    pieces.push(raw.slice(index,end));
    index=end;
  }
  return pieces;
}
async function latest(db,id) {
  const { results } = await db.prepare(`SELECT sessions.version, snapshots.content FROM sessions JOIN snapshots
    ON snapshots.session_id=sessions.id AND snapshots.version=sessions.version WHERE sessions.id=? ORDER BY snapshots.position`).bind(id).all();
  if (!results.length) throw error(404,'Ensayo no encontrado');
  return {version:results[0].version,snapshot:upgradeTopology(JSON.parse(results.map(piece => piece.content).join('')))};
}
function chunks(db,id,version,snapshot) {
  return split(snapshot).map((text,index) => db.prepare(`INSERT INTO snapshots (session_id,version,position,content)
    SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM sessions WHERE id=? AND version=?)`).bind(id,version,index,text,id,version));
}
async function loadParticipant(db,key) {
  if (!key || key.length > 90) throw error(401,'Se requiere un código de acceso');
  const row = await db.prepare('SELECT * FROM participants WHERE token=?').bind(await hash(key)).first();
  if (!row) throw error(401,'Código inválido');
  return row;
}
async function modify(db,id,change,receipt) {
  for (let attempt=0; attempt<4; attempt++) {
    if (receipt) {
      const found = await db.prepare('SELECT fingerprint FROM receipts WHERE session_id=? AND id=?').bind(id,receipt.id).first();
      if (found) {
        if (found.fingerprint !== receipt.fingerprint) throw error(409,'Identificador de operación ya utilizado');
        return (await latest(db,id)).snapshot;
      }
    }
    const current = await latest(db,id);
    const next = await change(current.snapshot);
    if (next === current.snapshot) return next;
    const version = random();
    const queries = [
      db.prepare('UPDATE sessions SET version=? WHERE id=? AND version=?').bind(version,id,current.version),
      ...chunks(db,id,version,next)
    ];
    if (receipt) queries.push(db.prepare(`INSERT INTO receipts (session_id,id,fingerprint)
      SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM sessions WHERE id=? AND version=?)`).bind(id,receipt.id,receipt.fingerprint,id,version));
    queries.push(db.prepare(`DELETE FROM snapshots WHERE session_id=? AND version=?
      AND NOT EXISTS (SELECT 1 FROM checkpoints WHERE session_id=? AND version=?)
      AND EXISTS (SELECT 1 FROM sessions WHERE id=? AND version=?)`).bind(id,current.version,id,current.version,id,version));
    const [write] = await db.batch(queries);
    if (write.meta.changes === 1) return next;
  }
  throw error(409,'El ensayo cambió. Vuelve a intentar.');
}
function reply(request,env,body,status=200) {
  const headers = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin'};
  const origin = request.headers.get('Origin');
  if ((env.ALLOWED_ORIGINS ?? '').split(',').includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
  }
  return new Response(status === 204 ? null : JSON.stringify(body),{status,headers});
}
function publicClock(snapshot) {
  return snapshot.clock ?? {scene:0,at:moment(0)};
}
function project(snapshot,actor) {
  return {...readWorld(snapshot,actor),clock:publicClock(snapshot)};
}
function projectionDetails(snapshot,actor,key) {
  return readEntity(snapshot,actor,key);
}
async function route(request,env) {
  const url = new URL(request.url);
  const db = env.DEMO_DB;
  const path = url.pathname;
  const supplied = request.headers.get('Authorization')?.replace(/^Bearer /,'');
  if (path==='/health' && request.method==='GET') return {service:'Entity Healthcare',d1:Boolean(db)};
  if (!['GET','POST'].includes(request.method)) throw error(405,'Método no admitido');
  const body = request.method==='POST' ? await request.json() : null;

  if (path==='/v1/demo/create' && request.method==='POST') {
    if (!env.SESSION_CREATE_KEY || supplied!==env.SESSION_CREATE_KEY) throw error(403,'Código de creación inválido');
    const id=random(),version=random(),hostToken=token();
    const snapshot=fresh();
    snapshot.clock=publicClock(snapshot);
    await db.batch([
      db.prepare('INSERT INTO sessions VALUES (?,?,?)').bind(id,version,new Date().toISOString()),
      ...chunks(db,id,version,snapshot),
      db.prepare('INSERT INTO participants (token,session_id,actor,host) VALUES (?,?,?,1)').bind(await hash(hostToken),id,'direccion')
    ]);
    return {id,actor:'direccion',host:true,token:hostToken};
  }
  const principal = await loadParticipant(db,supplied);
  const id = principal.session_id;
  if (path==='/v1/demo/join' && request.method==='POST') {
    if (!principal.redeemable) throw error(403,'La invitación ya no está disponible');
    const memberToken=token();
    const [result] = await db.batch([
      db.prepare(`INSERT INTO participants (token,session_id,actor) SELECT ?,session_id,actor
        FROM participants WHERE token=? AND redeemable=1`).bind(await hash(memberToken),principal.token),
      db.prepare('DELETE FROM participants WHERE token=? AND redeemable=1').bind(principal.token)
    ]);
    if (!result.meta.changes) throw error(403,'La invitación ya se utilizó');
    return {id,actor:principal.actor,token:memberToken};
  }
  if (principal.redeemable) throw error(403,'Canjea el código antes de acceder');
  if (path==='/v1/demo/invite' && request.method==='POST') {
    if (!principal.host || !Object.hasOwn(profiles,body.actor)) throw error(403,'Perfil fuera del ensayo');
    const code=token();
    await db.prepare('INSERT INTO participants (token,session_id,actor,redeemable) VALUES (?,?,?,1)')
      .bind(await hash(code),id,body.actor).run();
    return {code,actor:body.actor};
  }
  if (path==='/v1/demo/revision' && request.method==='GET') {
    const row=await db.prepare('SELECT version FROM sessions WHERE id=?').bind(id).first();
    return {version:row.version};
  }
  if (path==='/v1/demo/world' && request.method==='GET') {
    const current=await latest(db,id);
    return {...project(current.snapshot,principal.actor),version:current.version};
  }
  if (path.startsWith('/v1/demo/entity/') && request.method==='GET') {
    try { return projectionDetails((await latest(db,id)).snapshot,principal.actor,decodeURIComponent(path.slice('/v1/demo/entity/'.length))); }
    catch { throw error(404,'Entidad fuera de este perfil'); }
  }
  if (path==='/v1/demo/command' && request.method==='POST') {
    if (!/^[a-zA-Z0-9-]{1,80}$/.test(body.id ?? '')) throw error(400,'Identificador inválido');
    if (body.action==='reset'&&!principal.host) throw error(403,'El reinicio corresponde al anfitrión');
    const receipt={id:body.id,fingerprint:JSON.stringify([principal.actor,body.generation,body.action,body.key,body.option??null])};
    const snapshot=await modify(db,id,current=>{
      let next;
      try { next=applyCommand(current,principal.actor,body); }
      catch (reason) { throw error(409,reason.message); }
      if (!next.clock) next.clock=publicClock(next);
      return next;
    },receipt);
    return project(snapshot,principal.actor);
  }
  if (path.startsWith('/v1/demo/control/') && request.method==='POST') {
    if (!principal.host && principal.actor!=='presentador') throw error(403,'Acceso reservado a presentación');
    const action=path.split('/').at(-1);
    if (action==='reset') {
      if (!principal.host) throw error(403,'El reinicio corresponde al anfitrión');
      const snapshot=await modify(db,id,()=>fresh());
      return project(snapshot,principal.actor);
    }
    if (action==='chapter') {
      if (!Number.isInteger(body.scene) || !scenes[body.scene]) throw error(400,'Capítulo inválido');
      const next=await modify(db,id,current=>setChapter(current,body.scene));
      return project(next,principal.actor);
    }
    if (action==='checkpoint') {
      const label=String(body.label??'').trim().slice(0,100);
      if (!label) throw error(400,'Se requiere un nombre');
      const checkpoint=random();
      await db.prepare('INSERT INTO checkpoints SELECT id,?,?,version FROM sessions WHERE id=?').bind(checkpoint,label,id).run();
      return {id:checkpoint,label};
    }
    if (action==='list') {
      return (await db.prepare('SELECT id,label FROM checkpoints WHERE session_id=? ORDER BY rowid').bind(id).all()).results;
    }
    if (action==='restore') {
      const {results}=await db.prepare(`SELECT content FROM checkpoints JOIN snapshots
        USING(session_id,version) WHERE session_id=? AND checkpoints.id=? ORDER BY position`).bind(id,body.id).all();
      if (!results.length) throw error(404,'Punto de control no encontrado');
      const recovered=upgradeTopology(JSON.parse(results.map(row=>row.content).join('')));
      const restored=await modify(db,id,current=>({...recovered,generation:random(),revision:current.revision+1}));
      return project(restored,principal.actor);
    }
  }
  throw error(404,'Ruta no disponible');
}

export default {
  async fetch(request,env) {
    if (request.method==='OPTIONS') return reply(request,env,null,204);
    try { return reply(request,env,await route(request,env)); }
    catch (reason) {
      if (!reason.status && !(reason instanceof SyntaxError)) console.error(reason);
      return reply(request,env,{error:reason.status ? reason.message : reason instanceof SyntaxError ? 'JSON inválido' : 'Error del servicio'},
        reason.status ?? (reason instanceof SyntaxError ? 400 : 500));
    }
  }
};
