import assert from 'node:assert/strict'
import {Box3} from 'three'
import {make,pose} from './chest.mjs'
import {Clasp,claspStop} from './clasp.mjs'
const tex={nappa:{},'nappa-n':{}}
const bounds=o=>new Box3().setFromObject(o,true)
for(const tier of [0,1,2]){
 const {parts:p,root,m}=make(tier,tex)
 root.traverse(o=>{if(o.isMesh)assert.ok(m[o.material.name],o.name+' has an unregistered material')})
 for(const [part,ma] of [['Front','Pad'],['Box','Lining'],['BoxLid','Pad']]){
 const mesh=p[part].getObjectByName(part+'_'+ma)
 assert.equal(mesh.material.map,tex.nappa)
 if(tier)assert.equal(mesh.material.normalMap,tex['nappa-n'])
 assert.ok(mesh.geometry.attributes.uv.count)
 }
 pose(p,1,0);root.updateMatrixWorld(true)
 const drawer=bounds(p.Drawer),pad=bounds(p.Front.getObjectByName('Front_Pad'))
 assert(drawer.min.y>pad.max.y)
 const stays=Object.keys(p).filter(key=>key.startsWith('Stay')).map(key=>bounds(p[key]))
 assert.equal(stays.length,28)
 let sideClearance=Infinity
 for(let i=0;i<=100;i++){
 pose(p,1,i/100)
 const envelope=drawer.clone().translate(p.Drawer.position.clone().set(0,0,p.Drawer.position.z-19.94))
 for(const stay of stays){
 assert(!envelope.intersectsBox(stay),'Stay hits drawer at '+i+'%')
 if(stay.min.y<=envelope.max.y&&stay.max.z>=envelope.min.z&&stay.min.z<=envelope.max.z)
 sideClearance=Math.min(sideClearance,Math.min(Math.abs(stay.min.x),Math.abs(stay.max.x))-envelope.max.x)
 }
 }
 assert(sideClearance>.25)
 console.log('Detail',tier,'101 drawer positions, minimum side gap', (sideClearance*10).toFixed(2),'mm, pad gap',((drawer.min.y-pad.max.y)*10).toFixed(2),'mm')
 for(const fps of [21,30,60,120]){
 const clasp=new Clasp()
 for(const opening of [true,false]){
 for(let i=0;i<=fps;i++){
 const l=opening?i/fps:1-i/fps
 pose(p,1,0,l,1)
 clasp.step(p,1/fps)
 assert.equal(p.Tab.scale.y,1)
 assert(p.Tab.rotation.x+p.Lid.rotation.x<=claspStop(l*1.637)+1e-5)
 }
 const settle=()=>{for(let i=0;i<3*fps;i++)clasp.step(p,1/fps);assert(!clasp.active)}
 settle()
 const rest=p.Tab.rotation.x
 clasp.grab(66,54);clasp.step(p,1/fps)
 assert(p.Tab.rotation.x<rest-.5&&p.Tab.rotation.z>.1)
 clasp.release();settle()
 assert.equal(p.Tab.rotation.x,rest)
 clasp.flick();clasp.step(p,1/fps)
 assert(p.Tab.rotation.x<rest)
 settle()
 }
 }
}
console.log('Clasp settles after release at 21, 30, 60 and 120 fps')
