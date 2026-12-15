// Estimated dimensions, mm. X right, Y toward back, Z up. Positions match chest.mjs.
const fs=require('node:fs'),cad=require('replicad'),init=require('replicad-opencascadejs')
const out=process.argv[2]||'../CAD'
const W=345,D=425,H=440,front=-D/2,rear=D/2,half=W/2,rim=H-54.4
const leather='#a85621',grain='#64331c',textile='#c8c4b9',metal='#afb3b7',fitting='#607e8b'
async function save(open,fit){
 const parts=[]
 function part(name,shape,col=leather,group='body'){
 if(open&&group==='lid')shape=shape.rotate(-1.637*180/Math.PI,[0,rear,rim],[1,0,0])
 if(open&&group==='face')shape=shape.rotate(90,[0,-208,4.9],[1,0,0])
 if(open&&group==='drawer')shape=shape.translate([0,-362.1,0])
 parts.push({name,shape,color:col})
 }
 const box=(a,b)=>cad.makeBox(a,b)
 const add=(n,a,b,c,g)=>part(n,box(a,b),c,g)
 const cyl=(r,h,o,a=[0,0,1])=>cad.makeCylinder(r,h,o,a)
 add('01 Plinth',[-half,front+10,0],[half,rear,7.6])
 add('02 Spine',[-160,rear-12.5,7.6],[160,rear-2,384.6])
 add('03 Back panel',[-half,rear-2,7.6],[half,rear,384.6])
 add('04 Rear textile',[-142,rear,33],[142,rear+.6,353],textile)
 for(let s of [-1,1]){
 let x=s*half,inner=s*160,k=s<0?'Left':'Right'
 add(k+' upright',[inner,front+10,7.6],[x,rear-2,384.6])
 add(k+' textile',[x,front+40,33],[x+s*.6,rear-33,353],textile)
 add(k+' lid rail',[x,front+12.1,rim],[x-s*10.8,rear-12.1,H-11],leather,'lid')
 part(k+' hinge pin',cyl(2.7,27,[s*148.5-13.5,rear-8.2,385],[1,0,0]),metal)
 add(k+' hinge plate',[s*148.5-12.2,rear-13.6,373.1],[s*148.5+12.2,rear-12.6,383.1],metal)
 part(k+' stay rivet',cyl(2.5,1.3,[s*158.8-.65,-194,134.9],[1,0,0]),metal)
 }
 add('Deck',[-160,-201,63.3],[160,199,73],grain)
 add('Divider',[-16.25,-187,73],[-6.14,199,345],textile)
 add('Left shelf',[-160,-197,276.25],[-16.25,199,284],leather)
 add('Front drop panel',[-half,front+2,1],[half,front+10,384.6],leather,'face')
 const shell=box([-half,front,1],[half,front+2,384.6])
 part('Front border',shell.cut(box([-140.5,front-1,33],[140.5,front+3,352.6])),leather,'face')
 add('Front textile',[-140.5,front+.45,33],[140.5,front+2,352.6],textile,'face')
 add('Lid base',[-half,front,H-11],[half,rear,H-1.6],leather,'lid')
 const top=box([-half,front,H-1.6],[half,rear,H])
 part('Lid border',top.cut(box([-142.5,front+30,H-2],[142.5,rear-30,H+1])),leather,'lid')
 add('Lid textile',[-142.5,front+30,H-1.6],[142.5,rear-30,H-.36],textile,'lid')
 add('Lid front rail',[-half,front,rim],[half,front+12.1,H-11],leather,'lid')
 add('Lid rear rail',[-half,rear-12.1,rim],[half,rear,H-11],leather,'lid')
 add('Lid core',[-161.7,front+12.1,rim+23.5],[161.7,rear-12.1,H-11],grain,'lid')
 add('Lid lining',[-161.7,front+12.1,rim+19.2],[161.7,rear-12.1,rim+23.5],textile,'lid')
 const tabPts=[[-17.2,0],[17.2,0],[17.2,-96.2],[0,-116.5],[-17.2,-96.2]]
 const tab=cad.basicFaceExtrusion(cad.makePolygon(tabPts.map(([x,z])=>[x,-218,rim+z])),new cad.Vector([0,2.1,0]))
 function strap(k,shape,c){
 if(open)shape=shape.rotate(1.64*180/Math.PI,[0,-216.9,rim],[1,0,0])
 part(k,shape,c,'lid')
 }
 strap('Closure strap',tab,leather);strap('Snap',cyl(5.65,3,[0,-221,rim-87.3],[0,1,0]),metal)
 add('Strap mount',[-17.2,-218,rim],[17.2,front,rim+2.1],leather,'lid')
 const fascia=box([-158,-199.4,10.8],[158,-194.7,62.95])
 part('Drawer pull',fascia.cut(cyl(24.4,10,[0,-202,62.95],[0,1,0])),leather,'drawer')
 add('Drawer base',[-157.8,-194.7,11],[157.8,192.5,15.2],grain,'drawer')
 for(let s of [-1,1])add('Drawer '+(s<0?'left':'right'),[s*152.9,-194.7,15.2],[s*157.8,187.9,61.6],leather,'drawer')
 add('Drawer rear',[-157.8,187.9,15.2],[157.8,192.5,61.6],leather,'drawer')

 let deck=box([-148.3,-187.65,16.92],[148.3,55.65,47.42])
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){
 const x=(j-1.5)*67.04,y=-199.4+37.43+i*47.99
 deck=deck.cut(cyl(16.92,38,[x,y,14]))
 if(fit){
 part('Capsule '+(1+i*4+j),cyl(15.64,26.5,[x,y,21.3]),fitting,'drawer')
 part('Capsule flange '+(1+i*4+j),cyl(18.7,1.47,[x,y,47.8]),metal,'drawer')
 }}
 part('Drawer insert - 20 apertures',deck,leather,'drawer')
 for(let s of [-1,1]) add('Sleeve rail '+s,[s*141.6,57.2,16.9],[s*149.22,182.2,48.8],leather,'drawer')
 for(let y of [59.43,109.69,160])add('Bay lip '+y,[-141.6,y-2.06,16.9],[141.6,y+2.06,47.7],leather,'drawer')
 add('Front lining',[-162.05,-202.5,11.35],[162.05,-200.9,374.25],grain,'face')
 if(fit){
 for(let y of [85.07,134.6])add('Sleeve '+y,[-139,y-20.95,16.9],[139,y+20.95,54.7],fitting,'drawer')

 add('Envelope - CitiZ including base',[6.9,-186,73.2],[145.9,186,353.2],fitting)
 part('Envelope - Aeroccino',cyl(53.5,185.2,[-87.1,-113.4,73.2]),fitting)
 for(let y of [-116,25.4]){
 part('Envelope - coaster '+y,cyl(50.4,3.2,[-88.2,y,284.1]),grain)
 part('Envelope - cup '+y,cyl(30,65.6,[-88.2,y,287.4]),fitting)}
 add('Envelope - leather box',[-147.2,108.25,284.1],[-29.2,191.75,335.8],fitting)
 }
 const file=out+'/'+(fit?'Fit-check':open?'Chest-open':'Chest')+'.step'
 const data=Buffer.from(await cad.exportSTEP(parts,{unit:'mm',modelUnit:'mm'}).arrayBuffer())
 fs.writeFileSync(file,data)
 const check=await cad.importSTEP(new Blob([data]))
 const [lo,hi]=check.boundingBox.bounds
 const span=hi.map((v,i)=>+(v-lo[i]).toFixed(2))
 if(Math.abs(span[0]-346.2)>.1||Math.abs(span[2]-(open?818:440))>3)throw Error('Unexpected bounds '+span)
 console.log(file,parts.length,'parts',data.length,'bytes. Reloaded bounds (mm)',span)
}
init().then(async oc=>{cad.setOC(oc);fs.mkdirSync(out,{recursive:true});await save(false,false);await save(true,false);await save(false,true)}).catch(e=>{console.error(e);process.exitCode=1})
