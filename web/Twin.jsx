import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { layers } from './layers.js';

export function Twin({ world, selected, select, tower, floor, layer, separate }) {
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
    const camera = new THREE.PerspectiveCamera(45, 1, .1, 420);
    camera.position.set(50, 37, 79);
    scene.add(new THREE.HemisphereLight(0xe8f5ff, 0x61747b, 2.5));
    const sun = new THREE.DirectionalLight(0xfff0d9, 2.7);
    sun.position.set(35, 55, 24);
    scene.add(sun);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 5, 0);
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.maxDistance = 160;
    controls.minDistance = 4;
    controls.update();
    const size = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = container;
      renderer.setSize(width, height);
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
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
        else node.material?.dispose();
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
    new GLTFLoader().load(import.meta.env.BASE_URL + 'media/santa-ana.glb', gltf => {
      if (dead) { dispose(gltf.scene); return; }
      asset = gltf.scene;
      scene.add(asset);
      asset.traverse(node => { if (node.userData.spatialId) { node.userData.originalHeight = node.position.y; ids.set(node.userData.spatialId, node); } });
      runtime.current = { ids, markers, controls, camera, dispose };
      setLoaded(true);
    }, undefined, () => { if (!dead) setFault('El modelo 3D no se pudo cargar.'); });
    renderer.setAnimationLoop(() => renderer.render(scene, camera));
    return () => {
      dead = true;
      runtime.current = null;
      size.disconnect();
      renderer.setAnimationLoop(null);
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
    const { ids, controls, camera } = runtime.current;
    for (const [key, object] of ids) {
      if (object.userData.kind === 'Tower') object.visible = !tower || key === tower;
      if (object.userData.kind === 'Floor') {
        object.visible = !floor || key === floor;
        const level = Number(key.split('-')[1]);
        object.position.y = object.userData.originalHeight + (separate ? level * 2.1 : 0);
        object.children.forEach(child => {
          if (!child.userData.spatialId) child.visible = !floor || !/Exterior/i.test(child.name) && !child.userData.exterior;
        });
      }
      if (object.userData.kind === 'Tower') {
        object.children.forEach(child => {
          if (!child.userData.spatialId) child.visible = !floor && !separate || !/azotea|volumen|marquesina|Exterior/i.test(child.name) && !child.userData.exterior;
        });
      }
    }
    const target = ids.get(floor || tower);
    controls.target.set(0,5,0);
    camera.position.set(50,37,79);
    if (target) {
      target.getWorldPosition(controls.target);
      camera.position.copy(controls.target).add(new THREE.Vector3(floor ? 16 : 32, floor ? 23 : 25, floor ? 18 : 38));
    }
    controls.update();
  }, [loaded, tower, floor, separate]);

  useEffect(() => {
    if (!loaded || !runtime.current) return;
    const { ids, markers, dispose } = runtime.current;
    for (const marker of [...markers.children]) { markers.remove(marker); dispose(marker); }
    for (const entity of world.entities) {
      if (selected !== entity.key && !layers[layer]?.includes(entity.type)) continue;
      const obj = ids.get(entity.key) || ids.get(entity.state.room) || ids.get(entity.state.bed) || ids.get(entity.attributes.parent);
      if (!obj) continue;
      let ancestor = obj;
      let visible = true;
      while (ancestor) { visible &&= ancestor.visible; ancestor = ancestor.parent; }
      if (!visible) continue;
      const flagged = ['sucia', 'fuera de servicio', 'abierto', 'asignado', 'ocupado', 'por limpiar', 'reservado'].includes(entity.state.status);
      const marker = new THREE.Mesh(new THREE.SphereGeometry(selected === entity.key ? .5 : .25, 10, 8),
        new THREE.MeshBasicMaterial({ color: flagged ? '#dc6547' : '#00b8a0', depthTest: false }));
      obj.getWorldPosition(marker.position);
      marker.position.y += 1.12;
      marker.userData.spatialId = entity.key;
      markers.add(marker);
      if (['Camera','Sensor'].includes(entity.type) && layer === 'Cámaras y sensores') {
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
      if (entity.type === 'Observation' && layer === 'Seguridad') {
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
  }, [loaded, selected, world, layer, tower, floor, separate]);

  return <div className="canvas-wrap"><div className="canvas" ref={host} aria-label="Gemelo digital de las cuatro torres" />
    {fault && <p className="canvas-message">{fault}</p>}{!fault && !loaded && <p className="canvas-message">Cargando gemelo digital…</p>}</div>;
}
