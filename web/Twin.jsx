import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { spatialAnchor, spatialStatus } from './ui/locations.js';
import { layers } from './layers.js';

export function Twin({ world, selected, select, tower, floor, layer, overlays, separate, aerial }) {
  const host = useRef(null);
  const runtime = useRef(null);
  const selection = useRef(select);
  selection.current = select;
  const [loaded, setLoaded] = useState(false);
  const [fault, setFault] = useState('');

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
    camera.position.set(48, 66, 119);
    scene.add(new THREE.HemisphereLight(0xe8f5ff, 0x7a846f, 2.15));
    const sun = new THREE.DirectionalLight(0xfff0d9, 2.7);
    sun.position.set(35, 55, 24);
    scene.add(sun);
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
        renderer.render(scene,camera);
      });
    };
    controls.addEventListener('change',render);
    const size = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = container;
      renderer.setSize(width, height);
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      render();
    });
    size.observe(container);
    const ray = new THREE.Raycaster();
    const ids = new Map();
    const markers = new THREE.Group();
    scene.add(markers);
    let asset;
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
      ray.setFromCamera({ x: (event.clientX-box.left)/box.width*2-1, y: 1-(event.clientY-box.top)/box.height*2 }, camera);
      for (const hit of ray.intersectObjects([markers, ...(asset ? [asset] : [])], true)) {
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
      runtime.current = { ids, markers, controls, camera, dispose, asset, render };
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

  useEffect(() => {
    if (!loaded || !runtime.current) return;
    const { ids, controls, camera, asset, render } = runtime.current;
    const target = ids.get(floor || tower);
    const underground = Boolean(target?.userData.underground);
    asset.traverse(node => {
      if (node.userData.terrain) node.visible = !underground && !separate;
      if (node.userData.exterior) node.visible = !floor;
    });
    for (const [key, object] of ids) {
      const data = object.userData;
      if (data.kind === 'SiteFeature') object.visible = !floor && !separate;
      if (data.kind === 'Tower') object.visible = !tower || key === tower;
      if (data.kind === 'Floor') {
        object.visible = floor ? key === floor : !data.underground || separate;
        object.position.y = data.originalHeight + (separate ? data.levelIndex * 2.6 : 0);
      }
    }
    controls.target.set(0,3,14);
    const overviewDistance = Math.max(168, 150 / Math.max(camera.aspect, .65));
    if (target) {
      target.getWorldPosition(controls.target);
      const spread = separate ? 61 : target.userData.kind === 'Tower' ? 42 : 25;
      camera.position.copy(controls.target).add(aerial
        ? new THREE.Vector3(0,spread*1.52,.5)
        : new THREE.Vector3(-spread*.66,spread*.94,tower === 'torre2' ? spread : -spread));
    } else if (aerial) {
      controls.target.set(0,0,8);
      camera.position.set(0,Math.max(268,overviewDistance+65),8.5);
    } else {
      camera.position.set(-overviewDistance*.35,overviewDistance*.49,-overviewDistance*.89);
    }
    controls.update();
    render();
  }, [loaded, tower, floor, separate, aerial]);

  useEffect(() => {
    if (!loaded || !runtime.current) return;
    const { ids, markers, dispose, render } = runtime.current;
    for (const marker of [...markers.children]) { markers.remove(marker); dispose(marker); }
    if (aerial && !floor) {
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
        context.fillText(entity.attributes.name, 90, 27);
        const badge = new THREE.Sprite(new THREE.SpriteMaterial({
          map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false, toneMapped: false
        }));
        node.getWorldPosition(badge.position);
        badge.position.y += separate ? 41 : 31;
        badge.scale.set(12.6, 3.78, 1);
        badge.userData.spatialId = entity.key;
        markers.add(badge);
      }
    }
    const byId=new Map(world.entities.map(item=>[item.key,item]));
    const represented=new Set();
    const activeLayers=new Set([layer,...overlays]);
    const markedTypes=new Set([...activeLayers].flatMap(name=>layers[name]??[]));
    for (const entity of world.entities) {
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
      const marker = new THREE.Mesh(new THREE.SphereGeometry(selected === entity.key ? .5 : .25, 10, 8),
        new THREE.MeshBasicMaterial({ color: ({attention:'#dc6547',occupied:'#396ce0',reserved:'#bb7c12',active:'#00a688'})[tone], depthTest: false }));
      obj.getWorldPosition(marker.position);
      marker.position.y += 1.12;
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
      if (entity.type === 'Observation' && activeLayers.has('Seguridad')) {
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
    render();
  }, [loaded, selected, world, layer, overlays, tower, floor, separate, aerial]);

  return <div className="canvas-wrap"><div className="canvas" ref={host} aria-label="Gemelo digital de las cuatro torres" />
    {fault && <p className="canvas-message">{fault}</p>}{!fault && !loaded && <p className="canvas-message">Cargando gemelo digital…</p>}</div>;
}
