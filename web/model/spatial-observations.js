// Positions are demonstrative local coordinates relative to each camera's space.
// Frame rectangles are normalized against the matching synthetic photograph.
const captures = {
  pasillo: {frame:[.537,.245,.117,.61],position:[.7,.8]},
  recepcion: {frame:[.56,.335,.19,.35],position:[.65,.27]},
  ascensores: {frame:[.065,.26,.065,.305],position:[-.50,.19]}
};

export function detectionFor(camera,restricted=false) {
  const capture=captures[camera.attributes.capture];
  if (!capture) return [];
  return [{anonymousId:'P-01',frame:capture.frame,position:capture.position,
    state:restricted?'permanencia':'detectada',
    ...(camera.attributes.capture==='ascensores'?{association:{person:'enf-santos',source:'Identidad ficticia vinculada en el ensayo'}}:{})}];
}
