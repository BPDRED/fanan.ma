import {Document,NodeIO} from '@gltf-transform/core'
import {Clasp} from './clasp.mjs'
import {make,pose} from './chest.mjs'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs'
import validator from 'gltf-validator'
let out=process.argv[2]||'../Models'
mkdirSync(out,{recursive:true})
async function save(kind){
 const doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene('Montlhery '+kind),io=new NodeIO()
 doc.getRoot().setDefaultScene(scene)
 let tex={},mats={},nodes={}
 for(let f of readdirSync('maps'))tex[f.split('.')[0]]=doc.createTexture(f.split('.')[0]).setImage(new Uint8Array(readFileSync('maps/'+f))).setMimeType(f.endsWith('png')?'image/png':'image/jpeg')
 const {root,parts,m}=make(2,tex,false,kind==='Porsche'?new Uint8Array(readFileSync('Carrera.bin')):null)
 for(let set of ['Cups','Porsche','Tea'])if(set!==kind)root.remove(parts[set])
 root.scale.setScalar(.01)
 pose(parts,0)
 const used=new Set(),needed=new Set();root.traverse(o=>{if(o.isMesh)used.add(o.material)})
 for(let [name,mat] of Object.entries(m)){if(!used.has(mat))continue
 let gm=doc.createMaterial(name).setBaseColorFactor([...mat.color.toArray(),mat.opacity]).setMetallicFactor(mat.metalness).setRoughnessFactor(mat.roughness)
 if(mat.normalMap)gm.setNormalScale(mat.normalScale.x);if(mat.alphaTest)gm.setAlphaMode('MASK').setAlphaCutoff(.42);if(mat.transparent)gm.setAlphaMode('BLEND').setDoubleSided(true)
 for(let [a,f] of [['map','BaseColor'],['normalMap','Normal'],['roughnessMap','MetallicRoughness']])if(mat[a]){needed.add(mat[a]);gm['set'+f+'Texture'](mat[a]);let t=gm['get'+f+'TextureInfo']();t.setMagFilter(9729).setMinFilter(9987).setWrapS(10497).setWrapT(10497)}
 mats[name]=gm}
 for(const t of Object.values(tex))if(!needed.has(t))t.dispose()
 const acc=(type,arr)=>doc.createAccessor().setBuffer(buf).setType(type).setArray(arr)
 function add(o,parent){
 let node=nodes[o.name]=doc.createNode(o.name).setTranslation(o.position.toArray()).setRotation(o.quaternion.toArray()).setScale(o.scale.toArray())
 parent.addChild(node)
 if(o.isMesh){
 let g=mergeVertices(o.geometry,.00001),a=g.attributes,uv=a.uv.array
 for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i]
 let ix=Array.from(g.index.array),clean=[]
 for(let i=0;i<ix.length;i+=3)if(ix[i]!==ix[i+1]&&ix[i+1]!==ix[i+2]&&ix[i]!==ix[i+2])clean.push(ix[i],ix[i+1],ix[i+2])
 let n=a.normal;for(let i=0;i<n.count;i++){let x=n.getX(i),y=n.getY(i),z=n.getZ(i),r=Math.hypot(x,y,z);if(r<.0001)n.setXYZ(i,0,1,0);else n.setXYZ(i,x/r,y/r,z/r)}
 let prim=doc.createPrimitive().setAttribute('POSITION',acc('VEC3',a.position.array)).setAttribute('NORMAL',acc('VEC3',n.array)).setIndices(acc('SCALAR',a.position.count>65534?new Uint32Array(clean):new Uint16Array(clean))).setMaterial(mats[o.material.name])
 if(o.material.map||o.material.normalMap||o.material.roughnessMap)prim.setAttribute('TEXCOORD_0',acc('VEC2',uv))
 if(o.material.normalMap){
 g.computeTangents()
 const t=a.tangent
 for(let i=0;i<t.count;i++){
 const x=t.getX(i),y=t.getY(i),z=t.getZ(i)
 if(!(Math.hypot(x,y,z)>.99)){
 const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i),len=Math.hypot(nx,ny)
 if(len<.00001)t.setXYZW(i,1,0,0,1);else t.setXYZW(i,-ny/len,nx/len,0,1)
 }}
 prim.setAttribute('TANGENT',acc('VEC4',t.array))
 }
 node.setMesh(doc.createMesh(o.name).addPrimitive(prim))
 }else for(let c of o.children)add(c,node)
 }
 add(root,scene)
 const action=doc.createAnimation('Open chest and drawer')
 let times=Float32Array.from({length:121},(_,i)=>i/30),input=acc('SCALAR',times)
 for(let part of ['Lid','Front','Tab',...Array.from({length:14},(_,i)=>['StayL'+i,'StayR'+i]).flat(),'Drawer'])for(let prop of part==='Drawer'?['translation']:part.startsWith('Stay')?['rotation','scale','translation']:['rotation']){
 let data=[],clasp=new Clasp()
 for(let t of times){pose(parts,Math.min(t/2.8,1),Math.min(1,Math.max(0,(t-3)/1)));if(part==='Tab')clasp.step(parts,1/30);data.push(...parts[part][{rotation:'quaternion',translation:'position',scale:'scale'}[prop]].toArray())}
 let sampler=doc.createAnimationSampler().setInput(input).setOutput(acc(prop==='rotation'?'VEC4':'VEC3',new Float32Array(data))).setInterpolation('LINEAR')
 action.addSampler(sampler).addChannel(doc.createAnimationChannel().setSampler(sampler).setTargetNode(nodes[part]).setTargetPath(prop))
 }
 if(kind==='Porsche')nodes.Porsche.setExtras({credit:'Porsche 911 Carrera 4S by Lionsharp Studios / Karol Miklas, adapted under CC BY-SA 4.0. https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf — https://creativecommons.org/licenses/by-sa/4.0/'})
 let bytes=await io.writeBinary(doc)
 const report=await validator.validateBytes(bytes,{maxIssues:100})
 console.log(kind,bytes.length,report.issues.numErrors,report.issues.numWarnings,report.issues.messages.slice(0,2))
 if(report.issues.numErrors)throw Error('Invalid glTF')
 writeFileSync(out+'/Montlhery-'+kind+'.glb',bytes)
}
await save('Cups');await save('Porsche');await save('Tea')
