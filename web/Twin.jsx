import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { spatialAnchor, spatialPath, spatialStatus } from './ui/locations.js';
import { layers } from './layers.js';
import { spaceModels } from './ui/spaceModels.js';

export function Twin({ world, selected, select, tower, floor, layer, overlays, separate, aerial, isometric, observation, observations=[], spaceModel='' }) {
  const host = useRef(null);
  const runtime = useRef(null);
  const selection = useRef(select);
  selection.current = select;
  const [loaded, setLoaded] = useState(false);
  const [fault, setFault] = useState('');
  const [detail,setDetail]=useState(null);
  const [detailError,setDetailError]=useState('');
  const activeDetail=detail?.key===spaceModel?detail:null;
  const [interior,setInterior]=useState({key:'',status:''});

  useEffect(() => {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setFault('WebGL no disponible. Usa el listado de espacios y activos.');
      return;
    }
    const container = host.current;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setClearColor('#e8eff3');
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, .1, 620);
    camera.position.set(48,66,119);
    const orthographic=new THREE.OrthographicCamera(-28,28,28,-28,.1,620);
    orthographic.position.copy(camera.position);
    let aspect=1;
    let orthoHeight=28;
    function updateOrthographic() {
      const halfWidth=orthoHeight*Math.max(aspect,1);
      const halfHeight=orthoHeight*Math.max(1,1/aspect);
      orthographic.left=-halfWidth;
      orthographic.right=halfWidth;
      orthographic.top=halfHeight;
      orthographic.bottom=-halfHeight;
      orthographic.updateProjectionMatrix();
    }
    scene.add(new THREE.HemisphereLight(0xe8f5ff, 0x7a846f, 2.15));
    const sun = new THREE.DirectionalLight(0xfff0d9, 2.7);
    sun.position.set(35, 55, 24);
    scene.add(sun);
    sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:115});
    sun.shadow.normalBias=.04;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.transmissionResolutionScale=.65;
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 5, 0);
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.maxDistance = 340;
    controls.minDistance = 4;
    controls.update();
    let frame;
    const render=()=>{
      if (frame!==undefined) return;
      frame=requestAnimationFrame(()=>{
        frame=undefined;
        renderer.render(scene,controls.object);
      });
    };
    controls.addEventListener('change',render);
    const size = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = container;
      renderer.setSize(width, height);
      aspect = width / Math.max(1, height);
      camera.aspect=aspect;
      updateOrthographic();
      camera.updateProjectionMatrix();
      render();
    });
    size.observe(container);
    const ray = new THREE.Raycaster();
    const ids = new Map();
    const markers = new THREE.Group();
    scene.add(markers);
    let asset;
    const department = new THREE.Group();
    scene.add(department);
    let dead = false;
    let start;
    function dispose(object) {
      object?.traverse(node => {
        node.geometry?.dispose();
        if (Array.isArray(node.material)) node.material.forEach(material => material.dispose());
        else {
          node.material?.map?.dispose();
          node.material?.dispose();
        }
      });
    }
    function down(event) { start = [event.clientX, event.clientY]; }
    function click(event) {
      if (!start || Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 6) return;
      const box = container.getBoundingClientRect();
      ray.setFromCamera({ x: (event.clientX-box.left)/box.width*2-1, y: 1-(event.clientY-box.top)/box.height*2 }, controls.object);
      for (const hit of ray.intersectObjects([markers, department, ...(asset?.visible ? [asset] : [])], true)) {
        let object = hit.object;
        let key;
        let visible = true;
        while (object) {
          visible &&= object.visible;
          key ??= object.userData.spatialId;
          object = object.parent;
        }
        if (key && visible) {
          selection.current(key);
          break;
        }
      }
    }
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointerup', click);
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(import.meta.env.BASE_URL + 'media/santa-ana.glb', gltf => {
      if (dead) { dispose(gltf.scene); return; }
      asset = gltf.scene;
      scene.add(asset);
      asset.traverse(node => { if (node.userData.spatialId) { node.userData.originalHeight = node.position.y; ids.set(node.userData.spatialId, node); } });
      runtime.current = {ids,markers,controls,camera,asset,department,dispose,render,aspect:()=>aspect,
        presentation(inspect) {
          renderer.setClearColor(inspect?'#edf2f4':'#e8eff3');
          asset.visible=!inspect;
          department.visible=inspect;
        },
        shadows(enabled,level){
          if (renderer.shadowMap.enabled!==enabled) renderer.shadowMap.enabled=enabled;
          if (!enabled||!level) return;
          level.getWorldPosition(sun.target.position);
          sun.position.copy(sun.target.position).add(new THREE.Vector3(-26,45,18));
          scene.add(sun.target);
          renderer.shadowMap.needsUpdate=true;
        },
        project(isOrtho,height){
          orthoHeight=height;
          updateOrthographic();
          const projected=isOrtho?orthographic:camera;
          projected.position.copy(controls.object.position);
          projected.zoom=1;
          projected.updateProjectionMatrix();
          controls.object=projected;
          return projected;
        }};
      setLoaded(true);
      render();
    }, undefined, () => { if (!dead) setFault('El modelo 3D no se pudo cargar.'); });
    render();
    return () => {
      dead = true;
      runtime.current = null;
      size.disconnect();
      if (frame!==undefined) cancelAnimationFrame(frame);
      controls.removeEventListener('change',render);
      renderer.domElement.removeEventListener('pointerdown', down);
      renderer.domElement.removeEventListener('pointerup', click);
      renderer.domElement.remove();
      controls.dispose();
      dispose(asset);
      dispose(markers);
      renderer.dispose();
    };
  }, []);

  useEffect(()=>{
    if (!loaded||!floor||!runtime.current) return;
    const {ids,dispose,render}=runtime.current;
    let cancelled=false;
    let attached=[];
    setInterior({key:floor,status:'loading'});
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(import.meta.env.BASE_URL+'media/interiores/'+encodeURIComponent(floor)+'.glb')
      .then(({scene})=>{
        if (cancelled) { dispose(scene);return; }
        scene.traverse(node=>{
          if (node.isMesh&&node.userData.interiorFloor===floor&&ids.has(node.parent.userData.spatialId)) {
            attached.push([node,ids.get(node.parent.userData.spatialId)]);
          }
        });
        const bounds=new THREE.Box3();
        for (const [node,anchor] of attached) {
          node.castShadow=true;
          node.receiveShadow=true;
          anchor.add(node);
          bounds.expandByObject(node);
        }
        const center=bounds.isEmpty()?null:bounds.getCenter(new THREE.Vector3()).toArray();
        const extent=bounds.getSize(new THREE.Vector3());
        setInterior({key:floor,status:'ready',center,span:Math.max(extent.x,extent.z)});
        render();
      }).catch(()=>{
        if (!cancelled) setInterior({key:floor,status:'missing'});
      });
    return ()=>{
      cancelled=true;
      for (const [node] of attached) {
        node.removeFromParent();
        dispose(node);
      }
      attached=[];
      render();
    };
  },[loaded,floor]);

  useEffect(()=>{
    if (!loaded||!spaceModel||!runtime.current) return;
    const {department,dispose,render,ids:campusIds}=runtime.current;
    let cancelled=false;
    let group;
    setDetailError('');
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(import.meta.env.BASE_URL+'media/espacios/'+encodeURIComponent(spaceModel)+'.glb')
      .then(({scene})=>{
        if (cancelled) { dispose(scene); return; }
        const ids=new Map();
        scene.traverse(node=>{
          if (node.userData.spatialId) ids.set(node.userData.spatialId,node);
          if (node.isMesh) {
            node.castShadow=!node.material.transparent && !(node.material.transmission>0);
            node.receiveShadow=true;
          }
        });
        if (!ids.has(spaceModel)) {
          dispose(scene);
          setDetailError(spaceModel);
          return;
        }
        group=scene;
        const placement=spaceModels[spaceModel]?.placement;
        const level=placement&&campusIds.get(spaceModel);
        if (level) {
          level.updateWorldMatrix(true,false);
          scene.position.fromArray(placement.offset).applyMatrix4(level.matrixWorld);
          scene.quaternion.copy(level.getWorldQuaternion(new THREE.Quaternion()))
            .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),placement.angle));
        }
        department.add(scene);
        setDetail({key:spaceModel,group:scene,ids});
      }).catch(()=>{ if (!cancelled) setDetailError(spaceModel); });
    return ()=>{
      cancelled=true;
      if (group) {
        group.removeFromParent();
        dispose(group);
      }
      setDetail(null);
      render();
    };
  },[loaded,spaceModel]);

  useEffect(()=>{
    if (!loaded||!runtime.current) return;
    const {ids,controls,asset,render,project,aspect,presentation}=runtime.current;
    presentation(Boolean(activeDetail));
    const level=ids.get(floor||tower);
    const index=new Map(world.entities.map(item=>[item.key,item]));
    const anchor=spatialAnchor(index,selected);
    const leaf=anchor&&!['Campus','Tower','Floor','SiteFeature'].includes(anchor.type);
    const focus=activeDetail && spatialPath(index,selected).map(item=>activeDetail.ids.get(item.key)).find(Boolean);
    const target=activeDetail?(focus||activeDetail.ids.get(activeDetail.key)):(floor&&leaf?ids.get(anchor.key)||level:level);
    activeDetail?.group.traverse(node=>{ if (node.userData.cutWall) node.visible=aerial; });
    const underground=Boolean(level?.userData.underground);
    const renderContext=runtime.current;
    renderContext.shadows(Boolean(floor),level);
    asset.traverse(node=>{
      if (node.isMesh && !node.userData.exterior) node.receiveShadow=Boolean(floor);
      if (node.userData.terrain) node.visible=!floor&&!underground&&!separate;
      if (node.userData.exterior) node.visible=!floor&&!separate;
    });
    for (const [key,object] of ids) {
      const data=object.userData;
      if (data.kind==='SiteFeature') object.visible=!floor&&!separate;
      if (data.kind==='Tower') object.visible=!tower||key===tower;
      if (data.kind==='Floor') {
        object.visible=floor&&!separate?key===floor:!data.underground||separate;
        object.position.y=data.originalHeight+(separate?data.levelIndex*2.6:0);
      }
    }
    const overviewDistance=Math.max(168,150/Math.max(aspect(),.65));
    const center=new THREE.Vector3(0,3,14);
    const destination=new THREE.Vector3(-overviewDistance*.35,overviewDistance*.49,-overviewDistance*.89);
    const detailReady=!activeDetail&&floor===interior.key&&interior.status==='ready'&&!separate;
    const fit=detailReady&&!leaf&&interior.center;
    const offsetDirection=aerial?new THREE.Vector3(0,1.55,.004):
      new THREE.Vector3(-.66,1.04,tower==='torre2'?1:-1);
    let spread=separate?61:floor?(leaf?11:fit?Math.max(18,interior.span*.86):26):46;
    let roomHeight;
    if (!target) spread=85;
    if (target) {
      if (fit) center.fromArray(interior.center);
      else target.getWorldPosition(center);
      if (activeDetail||detailReady&&leaf&&anchor.type==='Room'&&(isometric||aerial)) {
        const bounds=new THREE.Box3().setFromObject(target);
        if (!bounds.isEmpty()) {
          bounds.getCenter(center);
          if (!aerial) {
            if (activeDetail) {
              offsetDirection.set(.68,1.23,.81);
              if (spaceModels[activeDetail.key]?.placement) offsetDirection.applyQuaternion(activeDetail.group.quaternion);
            }
            else offsetDirection.set(.62,1.13,1).applyQuaternion(target.getWorldQuaternion(new THREE.Quaternion()));
          }
          const forward=offsetDirection.clone().normalize();
          const right=new THREE.Vector3(0,1,0).cross(forward).normalize();
          const up=forward.clone().cross(right).normalize();
          const size=bounds.getSize(new THREE.Vector3());
          const projection=axis=>Math.abs(axis.x)*size.x+Math.abs(axis.y)*size.y+Math.abs(axis.z)*size.z;
          const ratio=Math.max(aspect(),.01);
          roomHeight=Math.max(projection(up)/Math.max(1,1/ratio),
            projection(right)/Math.max(1,ratio))*(activeDetail ? .55 : .62);
          if (activeDetail) roomHeight=Math.max(3.7,roomHeight);
          spread=activeDetail?roomHeight*1.9:Math.max(spread,roomHeight*1.7);
        }
      }
      destination.copy(center).addScaledVector(offsetDirection,spread);
    } else if (aerial) {
      center.set(0,0,8);
      destination.set(0,Math.max(268,overviewDistance+65),8.5);
    }
    const camera=project(Boolean(isometric||aerial),roomHeight??spread*(fit?.60:.67));
    const startPosition=camera.position.clone();
    const startTarget=controls.target.clone();
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start=performance.now();
    let frame;
    const move=now=>{
      const fraction=motion?1:Math.min(1,(now-start)/285);
      const ease=1-(1-fraction)**3;
      camera.position.lerpVectors(startPosition,destination,ease);
      controls.target.lerpVectors(startTarget,center,ease);
      controls.update();
      render();
      if (fraction<1) frame=requestAnimationFrame(move);
    };
    frame=requestAnimationFrame(move);
    return ()=>cancelAnimationFrame(frame);
  },[loaded,tower,floor,selected,separate,aerial,isometric,interior,activeDetail]);

  useEffect(() => {
    if (!loaded || !runtime.current) return;
    const { ids: campusIds, markers, dispose, render } = runtime.current;
    const ids=activeDetail?.ids??campusIds;
    for (const marker of [...markers.children]) { markers.remove(marker); dispose(marker); }
    const byId=new Map(world.entities.map(item=>[item.key,item]));
    if (!floor&&!tower) {
      for (const entity of world.entities.filter(item => item.type === 'Tower')) {
        const node = ids.get(entity.key);
        if (!node?.visible) continue;
        const canvas = document.createElement('canvas');
        canvas.width = 180;
        canvas.height = 54;
        const context = canvas.getContext('2d');
        if (!context) continue;
        context.fillStyle = '#12324c';
        context.beginPath();
        context.roundRect(6, 4, 168, 46, 12);
        context.fill();
        context.fillStyle = '#ffffff';
        context.font = '700 26px system-ui';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        const beds=['direccion','admisiones'].includes(world.role)?world.entities.filter(item=>item.type==='Bed' &&
          spatialPath(byId,item.key).some(location=>location.key===entity.key)):[];
        const name=entity.attributes.name;
        const occupied=beds.filter(item=>['ocupada','atendida'].includes(item.state.status)).length;
        context.fillText(beds.length?name+' · '+Math.round(occupied/beds.length*100)+'%':name,90,27);

        const badge = new THREE.Sprite(new THREE.SpriteMaterial({
          map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false, toneMapped: false
        }));
        node.getWorldPosition(badge.position);
        badge.position.y += separate ? 41 : (entity.attributes.levels??5)*3.55+3;
        badge.scale.set(12.6, 3.78, 1);
        badge.userData.spatialId = entity.key;
        markers.add(badge);
      }
    }
    const represented=new Set();
    const activeLayers=new Set([layer,...overlays]);
    const markedTypes=new Set([...activeLayers].flatMap(name=>layers[name]??[]));
    for (const entity of world.entities) {
      if (entity.type==='Floor') continue;
      if (selected !== entity.key && !markedTypes.has(entity.type)) continue;
      const anchor=spatialAnchor(byId,entity.key);
      const obj=ids.get(anchor?.key);
      if (!obj) continue;
      let ancestor = obj;
      let visible = true;
      while (ancestor) { visible &&= ancestor.visible; ancestor = ancestor.parent; }
      if (!visible) continue;
      const tone=spatialStatus(entity.state.status);
      const signature=anchor.key+tone;
      if (entity.key!==selected && represented.has(signature)) continue;
      represented.add(signature);
      const highlight=selected===entity.key;
      const onFloor=Boolean(floor)&&!['Camera','Sensor'].includes(entity.type);
      const marker=new THREE.Mesh(onFloor?new THREE.RingGeometry(highlight?.32:.13,highlight?.44:.22,18):
        new THREE.SphereGeometry(highlight?.36:.18,10,8),
        new THREE.MeshBasicMaterial({color:({attention:'#d34739',occupied:'#2b61cf',reserved:'#b17616',active:'#008d78'})[tone],
          side:THREE.DoubleSide,depthTest:onFloor}));
      obj.getWorldPosition(marker.position);
      marker.position.y += onFloor?(entity.type==='Bed'?.9:.2):.2;
      if (onFloor) marker.rotation.x=-Math.PI/2;
      marker.userData.spatialId = entity.key;
      markers.add(marker);
      if (['Camera','Sensor'].includes(entity.type) && activeLayers.has('Cámaras y sensores')) {
        const pose = entity.attributes.pose ?? {};
        const length = pose.range ?? 8;
        const width = Math.tan(THREE.MathUtils.degToRad((pose.fov ?? 65) / 2)) * length;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-width,-1,-length,width,-1,-length],3));
        const coverage = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
          color:0x11b9a0,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false
        }));
        coverage.position.copy(marker.position);
        coverage.rotation.y = THREE.MathUtils.degToRad(pose.yaw ?? 40);
        coverage.rotation.x = THREE.MathUtils.degToRad(-(pose.pitch ?? -17));
        coverage.userData.spatialId = entity.key;
        markers.add(coverage);
      }
      if (entity.type === 'Observation' && (activeLayers.has('Seguridad')||activeLayers.has('Presencia y circulación'))) {
        const risk = entity.attributes.count > entity.attributes.threshold;
        const heat = new THREE.Mesh(new THREE.CircleGeometry(2.3,24),new THREE.MeshBasicMaterial({
          color:risk ? 0xff643a : 0x0fb6a0,transparent:true,opacity:.24,depthWrite:false,side:THREE.DoubleSide
        }));
        heat.position.copy(marker.position);
        heat.position.y -= .9;
        heat.rotation.x = -Math.PI/2;
        heat.userData.spatialId = entity.key;
        markers.add(heat);
      }
    }
    for (const item of observations) {
      const room=ids.get(item.location);
      if (!room) continue;
      let node=room;
      let visible=true;
      while(node) { visible&&=node.visible;node=node.parent; }
      if (!visible) continue;
      const [x,z]=item.position;
      const marker=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.16,16),
        new THREE.MeshBasicMaterial({color:item.key===observation?'#edaa2f':'#544abc',depthTest:false}));
      marker.position.copy(room.localToWorld(new THREE.Vector3(x,.26,z)));
      marker.userData.spatialId=item.key;
      markers.add(marker);
    }
    render();
  }, [loaded, selected, world, layer, overlays, tower, floor, separate, aerial, observation, observations, activeDetail]);

  return <div className="canvas-wrap"><div className="canvas" ref={host} aria-label="Gemelo digital de las cuatro torres" data-floor-detail={interior.key===floor?interior.status:undefined}
      data-space-model={activeDetail?.key} data-space-status={spaceModel?(activeDetail?'ready':detailError===spaceModel?'missing':'loading'):undefined}/>
    {spaceModel && !activeDetail&&!fault&&<p className="canvas-message" role="status">{detailError===spaceModel?'Detalle 3D no disponible. Mostrando la planta.':'Cargando interior 3D…'}</p>}
    {fault && <p className="canvas-message">{fault}</p>}{!fault && !loaded && <p className="canvas-message">Cargando gemelo digital…</p>}</div>;
}
