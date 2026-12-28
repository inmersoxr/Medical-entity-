import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const staging=process.argv[2];
if (!staging) throw new Error('Falta el directorio de exportación de Blender');
await MeshoptEncoder.ready;
const destination=resolve('web/public/media/espacios');
await mkdir(destination,{recursive:true});
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const index={};
for (const file of (await readdir(staging)).filter(path=>path.endsWith('.json')).sort()) {
  const {key,floor,anchors}=JSON.parse(await readFile(resolve(staging,file),'utf8'));
  const document=await io.read(resolve(staging,file.replace(/\.json$/,'.glb')));
  await document.transform(dedup(),prune({keepLeaves:true,keepAttributes:true}),meshopt({encoder:MeshoptEncoder,level:'medium'}));
  await io.write(resolve(destination,key+'.glb'),document);
  index[key]={floor,anchors};
}
await writeFile('web/model/space-models.json',JSON.stringify(index,null,2)+'\n');
