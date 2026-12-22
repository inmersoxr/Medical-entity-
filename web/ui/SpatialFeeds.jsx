import React, {useMemo,useState} from 'react';
import {Camera,ChevronRight,Clock3,MapPin,ShieldAlert} from 'lucide-react';
import {spatialPath} from './locations.js';

const media=name=>import.meta.env.BASE_URL+'media/camaras/'+name+'.webp';

function sourcePath(byId,key) {
  const path=spatialPath(byId,key);
  return {
    tower:path.find(item=>item.type==='Tower')?.key??'',
    floor:path.find(item=>item.type==='Floor')?.key??'',
    label:path.filter(item=>['Tower','Floor'].includes(item.type)).reverse().map(item=>item.attributes.name).join(' · ')
  };
}
export function CameraStill({camera,tracks,active,onTrack}) {
  const capture=camera.attributes.capture;
  if (!capture) return <p className="empty">Este sensor suministra lecturas y no dispone de cámara.</p>;
  return <figure className="camera-still">
    <div className="camera-shot">
      <img src={media(capture)} alt={'Captura sintética de '+camera.attributes.name.toLowerCase()}/>
      <span className="camera-tag">Captura simulada</span>
      {tracks.map(track=>{
        const [x,y,width,height]=track.frame;
        return <button key={track.key} className="vision-box" aria-pressed={track.key===active}
          aria-label={track.displayName||
            track.anonymousId+(track.dwell>0?' · '+track.dwell+' min de permanencia':' · presencia detectada')}
          style={{left:x*100+'%',top:y*100+'%',width:width*100+'%',height:height*100+'%'}}
          onClick={()=>onTrack(track)}><span>{track.displayName||track.anonymousId}{track.dwell>0&&' · '+track.dwell+' min'}</span></button>;
      })}
    </div>
    <figcaption><span><Camera size={15}/>{camera.attributes.name}</span>
      {tracks[0]?.time&&<small><Clock3 size={13}/>{tracks[0].time.slice(11,16)}</small>}
    </figcaption>
  </figure>;
}

export function SecurityMonitor({world,renderMap,actions,open,initialKey}) {
  const index=useMemo(()=>new Map(world.entities.map(item=>[item.key,item])),[world.entities]);
  const cameras=useMemo(()=>world.entities.filter(item=>['Camera','Sensor'].includes(item.type)),[world.entities]);
  const initial=cameras.find(item=>item.key===initialKey);
  const initialPath=initial ? sourcePath(index,initial.key) : null;
  const [cameraKey,setCamera]=useState(initial?.key??cameras[0]?.key??'');
  const [tower,setTower]=useState(initialPath?.tower??'');
  const [floor,setFloor]=useState(initialPath?.floor??'');
  const [selection,setSelection]=useState(initial?.key??'');
  const [layer,setLayer]=useState('Cámaras y sensores');
  const [active,setActive]=useState('');
  const current=cameras.find(item=>item.key===cameraKey);
  const latest=world.entities.findLast(item=>item.type==='Observation'&&item.attributes.source===cameraKey);
  const detections=useMemo(()=>{
    const byCamera=new Map();
    for (const item of world.entities) if (item.type==='Observation'&&item.attributes.tracks) byCamera.set(item.attributes.source,item);
    return [...byCamera.values()].flatMap(item=>item.attributes.tracks.map(track=>{
      const person=index.get(track.association?.person);
      return {...track,key:item.key+'/'+track.anonymousId,camera:item.attributes.source,location:item.attributes.parent,
        dwell:item.attributes.dwellMinutes,time:item.attributes.observedAt,person:person?.key,
        displayName:person?[person.attributes.name,person.attributes.responsibility].filter(Boolean).join(' · '):''};
    }));
  },[world.entities,index]);
  const activeTracks=detections.filter(item=>item.camera===cameraKey);
  const mapTracks=floor ? detections.filter(item=>sourcePath(index,item.camera).floor===floor) : [];
  const mosaic=cameras.filter(item=>item.type==='Camera'&&(!floor||sourcePath(index,item.key).floor===floor));
  const incidents=world.entities.filter(item=>['Incident','AccessIncident'].includes(item.type)&&
    (!floor||sourcePath(index,item.attributes.source).floor===floor)).slice(-7).reverse();

  function chooseCamera(key) {
    if (!key) {setCamera('');return;}
    const path=sourcePath(index,key);
    setTower(path.tower);
    setFloor(path.floor);
    setSelection(key);
    setCamera(key);
    setActive('');
    setLayer('Cámaras y sensores');
  }
  function chooseTrack(track) {
    chooseCamera(track.camera);
    setActive(track.key);
    if (track.person) open(track.person);
  }
  function chooseFloor(key) {
    setFloor(key);
    setSelection(key);
    if (!key || sourcePath(index,cameraKey).floor===key) return;
    setCamera(cameras.find(camera=>sourcePath(index,camera.key).floor===key)?.key??'');
    setActive('');
  }
  function select(key) {
    setSelection(key);
    if (cameras.some(camera=>camera.key===key)) chooseCamera(key);
  }
  function locate(key) {
    const path=sourcePath(index,key);
    setTower(path.tower);
    chooseFloor(path.floor);
    select(key);
  }
  return <div className="monitor-layout">
    <div className="monitor-map">
      {renderMap({world,tower,setTower,floor,setFloor:chooseFloor,selection,choose:select,locate,layer,setLayer,
        observation:active,observations:mapTracks,onObservation:key=>{
          const track=mapTracks.find(item=>item.key===key);
          if (track) chooseTrack(track);
        }})}
      {mapTracks.length>0&&<section className="panel map-observations"><header><h2>Observaciones en el piso</h2></header>
        {mapTracks.map(track=><button key={track.key} className="outline" aria-pressed={active===track.key} onClick={()=>chooseTrack(track)}>
          <MapPin size={15}/> {track.displayName||track.anonymousId} · {index.get(track.camera)?.attributes.name}
        </button>)}
      </section>}
    </div>
    <div className="monitor-work">
      <section className="panel spatial-panel">
        <header><div><h2>Centro espacial</h2><small>{floor?index.get(floor)?.attributes.name:'Vista general del campus'}</small></div>
          <select aria-label="Fuente espacial" value={cameraKey} onChange={event=>chooseCamera(event.target.value)}>
            <option value="">Seleccionar fuente</option>
            {cameras.map(item=><option key={item.key} value={item.key}>{item.attributes.name}</option>)}
          </select>
        </header>
        {current?<><CameraStill camera={current} tracks={activeTracks} active={active} onTrack={chooseTrack}/>
          <div className="spatial-metrics">
            <div><small>Aforo registrado</small><strong>{latest?.attributes.count??'—'}</strong></div>
            <div><small>Flujo</small><strong>{latest?.attributes.flow??'—'}</strong></div>
            <div><small>Campo visual</small><strong>{current.attributes.pose?.fov??'—'}°</strong></div>
            <div><small>Cobertura</small><strong>{current.attributes.pose?.range??'—'} m</strong></div>
          </div>
          <footer><span>{sourcePath(index,current.key).label}</span>
            <button className="outline" onClick={()=>chooseCamera(current.key)}><MapPin size={16}/> Localizar fuente</button>
            {actions(current)}
          </footer>
        </>:<p className="empty">Selecciona una fuente para consultar su captura y operaciones.</p>}
      </section>
      <section className="panel monitor-mosaic"><header><h2>Cámaras {floor?'del piso':'del campus'}</h2></header>
        {mosaic.length?<div>{mosaic.map(camera=><button key={camera.key} onClick={()=>chooseCamera(camera.key)} aria-pressed={camera.key===cameraKey}>
          <img src={media(camera.attributes.capture)} alt=""/><span>{camera.attributes.name}<small>{camera.state.status}</small></span>
        </button>)}</div>:<p className="empty">Este piso no tiene cámaras simuladas.</p>}
      </section>
      <section className="panel home-links"><header><h2>Incidencias y accesos</h2></header>
        {incidents.map(item=><button key={item.key} onClick={()=>open(item.key)}>
          <span className="shortcut-icon"><ShieldAlert size={19}/></span><span><strong>{item.attributes.name}</strong><small>{item.state.status}</small></span><ChevronRight size={17}/>
        </button>)}
        {!incidents.length&&<p className="empty">Sin incidencias en la selección actual.</p>}
      </section>
    </div>
  </div>;
}
