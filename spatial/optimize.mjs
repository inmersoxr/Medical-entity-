import { mkdir,writeFile } from 'node:fs/promises';
import { dirname,join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { cloneDocument, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw Error('Usage: node spatial/optimize.mjs input.glb output.glb');
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const source = await io.read(input);
const nodes=source.getRoot().listNodes();
const floors=[...new Set(nodes.map(node=>node.getExtras().interiorFloor).filter(Boolean))].sort();
const directory=join(dirname(output),'interiores');
await mkdir(directory,{recursive:true});

async function optimize(document,path,keepLeaves) {
  await document.transform(
    prune({keepLeaves,keepAttributes:true}),
    meshopt({encoder:MeshoptEncoder,level:'medium'})
  );
  await io.write(path,document);
}

const shell=cloneDocument(source);
for (const node of shell.getRoot().listNodes()) {
  if (node.getExtras().interiorFloor) node.dispose();
}
await optimize(shell,output,true);

for (const floor of floors) {
  const detail=cloneDocument(source);
  const needed=new Set();
  for (const node of detail.getRoot().listNodes()) {
    if (node.getExtras().interiorFloor!==floor) continue;
    let ancestor=node;
    while (ancestor && !needed.has(ancestor)) {
      needed.add(ancestor);
      ancestor=ancestor.getParentNode();
    }
  }
  for (const node of detail.getRoot().listNodes()) {
    if (!needed.has(node)) node.dispose();
    else if (!node.getExtras().interiorFloor) node.setMesh(null);
  }
  await optimize(detail,join(directory,floor+'.glb'),true);
}
await writeFile(join(directory,'index.json'),JSON.stringify(floors)+'\n');
