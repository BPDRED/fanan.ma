import {restClasp} from './clasp.mjs'
import {vehicle} from './carrera.mjs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
const PI=Math.PI, H=PI/2, V=T.Vector3
// One dye and stitch combination per finish. Folded edges, thread channels and lining use this dye.
export const leathers={Cognac:['#b15f38','#d69b68'],Espresso:['#603624','#af8064'],Oxblood:['#802832','#ce7a74'],Onyx:['#292927','#87847e']}
export function finish(m,key,cloth){
 const [base,thread]=leathers[key]
 const dye=m.Hide.color.set(base)
 for(const part of ['Welt','Border','Frame','Edge','Well','Pad','Lining'])m[part].color=dye
 m.Thread.color.set(thread)
 m.BrownThread.color=m.Thread.color
 m.Ridge.color.copy(dye).multiplyScalar(.24)
 m.Pepita.color.set(cloth==='Ivory'?0xffffff:cloth==='Sand'?0xe4b481:0xababca)
}
export function make(tier,tex,shadersOnly=false,binary=null){
 const m={}, N=[16,36,72][tier], A=tier===2
 function mat(name,color,rough=.5,metal=0,map=null,nrm=null,alpha=1){
 const o=new T.MeshStandardMaterial({name,color,roughness:rough,metalness:metal,map:tex[map]||null,normalMap:tier?tex[nrm]||null:null,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1})
 if(o.normalMap)o.normalScale.setScalar(tier===1?.65:1)
 m[name]=o;return o}
 mat('Border',0xffffff,.5,0,'border');mat('Frame',0xffffff,.5,0,'frame');mat('Hide',0xffffff,.5,0,'nappa','nappa-n');mat('Lining',0xffffff,.54,0,'nappa','nappa-n')
 mat('Pepita',0xffffff,.92,0,'pepita')
 mat('Edge',0x864221,.69);mat('Thread',0xc6854b,.74)
 
 mat('Chrome',0xf6f5f3,.108,.98);mat('Inox',0xf5f3f0,.205,.92);mat('Brass',0xf4c174,.231,.84)
 mat('Pot',0xedece7,.14);mat('Smoked',0x26282d,.212,.14)
 mat('InteriorGlaze',0xfaf9f5,.22);mat('Hem',0x796355,.235)
 mat('FoilPrint',0xd8d8d8,.58,.38,'seal')
 mat('Graphics',0xffffff,.37,.37,'foiltype',null,.98);mat('Letter',0xffffff,.33,.4,'monogram',null,.98)
 mat('Capsule',0x181819,.274,.245,'nap','paper-n');m.Capsule.normalScale.setScalar(.16);mat('Tint',0xb6c3f5,.18,.25,null,null,.42)
 mat('Ridge',0x341906,.72);mat('Welt',0xa56032,.52,0,'nappa');mat('Seat',0x554d44,.51)
 mat('Aluminum',0xfcfcfb,.254,.815)
 mat('Trim',0xeae9e4,.27,.82)
 mat('BrownThread',0x6b3519,.74)
 mat('Piano',0x121212,.15,.23);mat('Rubber',0x171615,.65);mat('Gasket',0x302522,.43)
 mat('Glass',0xcad7ea,.065,.21,null,null,.275);mat('Porcelain',0x96928d,.163,0,'satin','paper-n');m.Porcelain.normalScale.setScalar(.027);mat('Milk',0xe2e1de,.234)
 mat('Silver',0xe1e0dd,.28,.65);mat('Windows',0x151d20,.117,.32,null,null,.76);mat('Red',0xaf1012,.24,.32)
 mat('Wine',0x63251b,.73,0,'paper','paper-n');mat('Navy',0x202739,.719,0,'paper','paper-n')
 mat('Pad',0xffffff,.53,0,'nappa','nappa-n');mat('Well',0x60321e,.81,0,'nap')
 mat('PodGold',0xeabb68,.257,.83,'nap','paper-n')
 for(let k of ['Wine','Navy','Pad','Lining','PodGold'])m[k].normalScale.setScalar(({Pad:1.3,Lining:1.22,PodGold:.17})[k]||.88);mat('Foil',0xdddcd4,.4,.67)
 mat('Interior',0x111111,.62);mat('Rim',0xe3e1da,.24,.72);mat('Tyre',0x161616,.81)
 mat('Lens',0xd5d8dc,.07,.24,null,null,.27);mat('Lamps',0xffffff,.27,.22,'lamps')
 mat('Badge',0xffffff,.31,.33,'badge');m.Badge.alphaTest=.42
 mat('Glaze',0xffffff,.185,0,'glaze')
 mat('Print',0xffffff,.32,0,'word',null,.9)
 // Tangent-space variation stays attached to the metal and glass during orbit.
 if(tier)for(const [k,amount] of Object.entries({Aluminum:.125,Inox:.095,Chrome:.056,Brass:.069,Trim:.071,Glass:.069,Tint:.083,Lens:.054,Windows:.039})){
 const id=['Glass','Tint','Lens','Windows'].includes(k)?'polish':'brush'
 const mat=m[k];mat.normalMap=tex[id+'-n']||null;mat.roughnessMap=tex[id+'-r']||null
 mat.normalScale.setScalar(amount);mat.roughness*=1.38
 }
 finish(m,'Cognac','Ivory')
 if(shadersOnly)return m;const parts={}
 function group(name,p,x=0,y=0,z=0){const g=new T.Group();g.name=name;parts[name]=g;g.position.set(x,y,z);p?.add(g);return g}
 const root=group('Montlhery'),cab=group('Cabinet',root),lid=group('Lid',root,0,38.56,-21.25),door=group('Front',root,0,.49,20.8),tongue=group('Tab',lid,0,-.07,42.94),drawer=group('Drawer',root,0,1.08,19.94)
 function mesh(p,geo,ma,x,y,z,rx=0,ry=0,rz=0){
 let obj=new T.Mesh(geo,m[ma]);obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz,'YXZ');p.add(obj);return obj}
 function repeat(geo,ma,w,h){
 let u=geo.attributes.uv;if(!u)return geo
 let scale=['Glass','Tint'].includes(ma)?[15,14]:['Chrome','Aluminum','Inox','Trim','Brass'].includes(ma)?[9.5,7.8]:ma==='Pepita'?[7.6,8.9]:ma==='Hide'?[12.6,5.4]:ma==='Lining'?[24,5]:null
 if(scale)for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w/scale[0],u.getY(i)*h/scale[1])
 return geo}
 function box(p,ma,w,h,d,x,y,z,r=0,rx=0,ry=0,rz=0){
 let geom=r&&tier?new RoundedBoxGeometry(w,h,d,A&&r>.19?3:1,r):new T.BoxGeometry(w,h,d)
 if(ma==='Hide'||ma==='Pepita'||ma==='Lining'){
 let uv=geom.attributes.uv,normal=geom.attributes.normal
 for(let i=0;i<uv.count;i++){
 let dx=Math.abs(normal.getX(i)),dy=Math.abs(normal.getY(i)),cell=Math.floor(i/(uv.count/6))
 let a=ma==='Pepita'?[7.6,8.9]:ma==='Lining'?[24,5]:[12.6,5.4]
 uv.setXY(i,uv.getX(i)*(cell<2?d:w)/a[0],uv.getY(i)*(cell===2||cell===3?d:h)/a[1])}}
 return mesh(p,geom,ma,x,y,z,rx,ry,rz)}
 function plane(p,ma,w,h,x,y,z,rx=0,ry=0){return mesh(p,repeat(new T.PlaneGeometry(w,h),ma,w,h),ma,x,y,z,rx,ry)}
 function cyl(p,ma,r,h,x,y,z,rx=0,rz=0,r2=r,n=N){return mesh(p,repeat(new T.CylinderGeometry(r,r2,h,n),ma,PI*2*r,h),ma,x,y,z,rx,0,rz)}
 function ring(p,ma,r,t,x,y,z,rx=0,ry=0){return mesh(p,new T.TorusGeometry(r,t,A?10:6,N),ma,x,y,z,rx,ry)}
 function ball(p,ma,w,h,d,x,y,z){let g=new T.SphereGeometry(1,Math.min(N,36),Math.min(N/2,18));g.scale(w/2,h/2,d/2);return mesh(p,g,ma,x,y,z)}
 function turned(p,ma,profile,x,y,z,steps=N){
 let g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),steps)
 return mesh(p,repeat(g,ma,2*PI*Math.max(...profile.map(a=>a[0])),profile.length*.6),ma,x,y,z)}
 function tube(p,ma,pts,r,smooth=false){let v=pts.map(a=>new V(...a)),path=smooth?new T.CatmullRomCurve3(v):new T.LineCurve3(v[0],v[1]);return mesh(p,new T.TubeGeometry(path,smooth?Math.max(10,pts.length*3):1,r,A?8:5,false),ma,0,0,0)}
 function extrude(p,ma,path,d,x,y,z,r=.04,rx=0,ry=0){
 let g=new T.ExtrudeGeometry(path,{depth:d,steps:1,bevelEnabled:!!tier&&r>0,bevelSegments:A?3:1,bevelThickness:r,bevelSize:r,curveSegments:N/4})
 return mesh(p,repeat(g,ma,1,1),ma,x,y,z,rx,ry)}
 function rect(w,h,r=0){let a=w/2,b=h/2,s=new T.Shape();s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);s.closePath();return s}
 // Narrow, raised saddle stitches, spaced in centimetres.
 function seam(p,pts,ma='Thread',width=.052){
 if(!tier)return
 let vs=[],ns=[],uv=[]
 for(let i=1;i<pts.length;i++){
 let a=new V(...pts[i-1]),b=new V(...pts[i]),s=b.clone().sub(a),n=Math.max(1,Math.round(s.length()/.33))
 let norm=new V(0,0,1),side=new V().crossVectors(norm,s).normalize().multiplyScalar(width/2)
 for(let j=0;j<n;j++){
 let wobble=.024*Math.sin(j*25.33+i*32.8)
 let lo=a.clone().addScaledVector(s,(j+.08+wobble)/n),hi=a.clone().addScaledVector(s,(j+.82-wobble)/n)
 lo.addScaledVector(side,wobble*6);hi.addScaledVector(side,wobble*4)
 for(let k of [0,1,2,2,3,0]){let v=(k===0||k===3?lo:hi).clone().addScaledVector(side,k<2?-1:1);vs.push(...v);ns.push(0,0,1);uv.push(0,0)}
 }}
 let g=new T.BufferGeometry();for(let [attr,data,size] of [['position',vs,3],['normal',ns,3],['uv',uv,2]])g.setAttribute(attr,new T.Float32BufferAttribute(data,size))
 return mesh(p,g,ma,0,0,0)}
 function stitch(p,w,h,z){let x=w/2,y=h/2;seam(p,[[-x,-y,z+.027],[x,-y,z],[x,y,z],[-x,y,z],[-x,-y,z]])}
 function frame(name,parent,w,h,b,x,y,z,rx,ry){
 let p=group(name,parent,x,y,z);p.rotation.set(rx,ry,0)
 let a=rect(w-.16,h-.16,.225);a.holes.push(rect(w-b*2,h-b*2,.12))
 let edge=extrude(p,name==='Fascia'?'Frame':'Border',a,.135,0,0,0,.044)
 let {position:xyz,uv}=edge.geometry.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+xyz.getX(i)/w,.5+xyz.getY(i)/h)
 
 plane(p,'Pepita',w-b*2+.12,h-b*2+.12,0,0,.09)
 // Toned creases catch the light around the turned leather.
 if(tier)for(let a of [-1,1]){
 box(p,'Edge',w-b*2+.22,.061,.038,0,(h/2-b+.08)*a,.18)
 box(p,'Edge',.061,h-b*2+.18,.038,(w/2-b+.08)*a,0,.18)}
 stitch(p,w-.76,h-.76,.213);stitch(p,w-2*b+.58,h-2*b+.58,.213)
 return p}
 // Body and inner lining. Y points up, +Z is the serving side.
 box(cab,'Hide',34.46,.76,41.5,0,.38,-.34,.13)
 box(cab,'Hide',34.06,37.6,1,0,19.61,-20.55,.12)
 frame('RearPanel',cab,34.46,38.4,3,0,19.23,-21.057,0,PI)
 for(let s of [-1,1]){
 box(cab,'Hide',1.02,37.68,41.45,s*16.53,19.6,-.39,.105)
 frame(s<0?'LeftPanel':'RightPanel',cab,41.45,38.42,3,s*17.04,19.23,-.39,0,s*H)
 box(cab,'Lining',.05,31.09,39.92,s*16,22.82,.09)
 for(let y of [2.3,36.62])box(cab,'Edge',.86,.15,40,s*16.42,y,-.11,.05)
 }
 box(cab,'Hide',32,.91,40.33,0,6.76,.08,.13)
 box(cab,'Lining',31.96,.09,40.05,0,7.245,.06,.04)
 box(cab,'Hide',.97,27.2,38.6,-1.12,20.9,-.6,.17)
 box(cab,'Pepita',1.012,27.23,38.6,-1.12,20.918,-.575,.16)
 box(cab,'Hide',14.36,.69,39.66,-8.8,27.97,-.135,.105)
 box(cab,'Lining',14.25,.09,39.52,-8.8,28.36,-.13,.04)
 box(cab,'Hide',31.97,31,.1,0,22.88,-19.98)
 // Flip-down writing surface, stitched nappa leather.
 box(door,'Hide',34.43,38.36,.78,0,18.785,-.105,.115)
 frame('Fascia',door,34.46,38.39,3.18,0,18.785,.291,0,0)
 
 box(door,'Edge',32.62,36.52,.108,0,18.785,-.533,.051)
 box(door,'Pad',32.41,36.29,.137,0,18.785,-.588,.064)
 const turn=group('FoldDownLining',door,0,18.785,-.659);turn.rotation.y=PI
 stitch(turn,31.93,35.801,.003)
 for(let s of [-1,1]){
 const side=s<0?'StayL':'StayR'
 for(let i=0;i<14;i++){
 let stay=group(side+i,root)
 box(stay,'Hide',.131,.676,1.059,0,0,.5,.05)
 box(stay,'Edge',.121,.046,1.055,0,-.311,.5,.016)
 }
 cyl(cab,'Chrome',.223,.16,s*15.905,13.49,19.4,0,H)
 cyl(door,'Brass',.206,.106,s*16.29,13.18,-.739)
 box(door,'Hide',.43,1.351,.142,s*16.29,13.092,-.665,.065)
 }
 // Fitted lid. Thin frame returns around a recessed textile lining.
 box(lid,'Hide',34.46,1.1,42.44,0,4.68,21.25,.16)
 frame('TopPanel',lid,34.48,42.48,3,0,5.24,21.25,-H,0)
 for(let s of [-1,1]){box(lid,'Hide',1.08,4.36,40.12,s*16.69,2.18,21.25,.1)
 box(lid,'Hide',34.45,4.36,1.21,0,2.18,21.25+s*20.63,.095)
 let hinge=group(s<0?'HingeL':'HingeR',cab,s*14.85,38.5,-20.43)
 cyl(hinge,'Chrome',.27,2.7,0,0,0,0,H)
 box(hinge,'Inox',2.45,1.12,.094,0,-.65,.52,.03)
 for(let i of [-1,1])ball(hinge,'Chrome',.22,.22,.105,i*.75,-.72,.59)
 box(lid,'Inox',2.4,.13,1.08,s*14.85,.02,1.19,.04)
 }
 box(lid,'Pepita',32.28,.43,40.1,0,2.13,21.25,.085)
 box(lid,'Hide',32.28,1.65,40.12,0,3.21,21.25,.08)
 // Folded edge beneath the lid and leather piping along the shelves.
 for(let i of [-1,1]){
 box(lid,'Edge',.16,.067,42.22,17.08*i,-.015,21.25,.025)
 box(lid,'Edge',34.2,.067,.16,0,-.015,21.25+21.12*i,.025)
 }
 box(cab,'Edge',31.94,.12,.12,0,6.35,20.24,.04)
 box(cab,'Edge',14.17,.083,.081,-8.8,27.68,19.73,.022)
 seam(cab,[[-15.7,27.96,19.71],[-1.94,27.96,19.71]],'Thread',.037)
 seam(cab,[[-15.76,6.72,20.275],[15.76,6.72,20.275]],'Thread',.043)
 let band=group('LidBand',lid,0,2.19,42.50)
 stitch(band,33.78,3.73,.019)
 box(lid,'Hide',3.5,.22,1.33,0,.05,42.34,.07)
 for(let side of [-1,1]){
 box(cab,'Inox',2.46,.57,.12,side*11.91,38.17,-21.29,.05)
 cyl(cab,'Chrome',.158,2.56,side*11.91,38.51,-21.32,0,H)
 box(lid,'Inox',2.46,.44,.108,side*11.91,.32,-.058,.045)}
 let tab=new T.Shape();tab.moveTo(-1.72,.1);tab.lineTo(-1.72,-9.62);tab.lineTo(0,-11.65);tab.lineTo(1.72,-9.62);tab.lineTo(1.72,.1);tab.closePath()
 extrude(tongue,'Hide',tab,.21,0,0,-.14,.065)
 seam(tongue,[[-1.46,0,.146],[-1.46,-9.45,.146],[0,-11.22,.146],[1.46,-9.45,.146],[1.46,0,.146]])
 ball(tongue,'Chrome',1.13,1.13,.48,0,-8.73,.16);cyl(tongue,'Chrome',.44,.13,0,-8.73,-.21,H)
 ball(door,'Chrome',.79,.79,.33,0,29.36,.51)
 // The drawer has an actual semicircular cutout, not a decal.
 let notch=new T.Shape();notch.moveTo(-15.8,0);notch.lineTo(15.8,0);notch.lineTo(15.8,5.18);notch.lineTo(2.44,5.18);notch.absarc(0,5.18,2.44,0,-PI,true);notch.lineTo(-15.8,5.18);notch.closePath()
 extrude(drawer,'Hide',notch,.47,0,.225,-.47,.07).scale.y=.94
 let st=[[-15.51,.47,.114],[15.51,.47,.114],[15.51,4.92,.114]]
 for(let i=0;i<=24;i++)st.push([2.65*Math.cos(PI*i/24),4.92-2.41*Math.sin(PI*i/24),.114])
 st.push([-15.51,4.92,.114],st[0]);seam(drawer,st)
 let lip=[[-15.73,5.123,.038],[-2.46,5.123,.038]]
 for(let i=1;i<40;i++){let a=PI*i/40;lip.push([-2.468*Math.cos(a),5.137-2.38*Math.sin(a),.048+.005*Math.sin(i)])}
 lip.push([2.46,5.123,.038],[15.73,5.123,.038])
 mesh(drawer,new T.TubeGeometry((()=>{let path=new T.CurvePath;for(let i=1;i<lip.length;i++)path.add(new T.LineCurve3(new V(...lip[i-1]),new V(...lip[i])));return path})(),200,.047,6,false),'Edge',0,0,0)
 box(drawer,'Ridge',6.365,2.644,.172,0,3.74,-.794,.077)

 box(drawer,'Hide',31.52,.28,38.55,0,.315,-19.62,.09)
 for(let s of [-1,1])box(drawer,'Hide',.49,4.82,38.48,s*15.54,2.59,-19.59,.074)
 box(drawer,'Hide',30.91,4.76,.46,0,2.56,-38.95,.08)
 box(drawer,'Pad',30.75,.12,38.43,0,.49,-19.56,.052)
 for(let s of [-1,1]){
 box(drawer,'Edge',.056,.064,38,s*15.27,.571,-19.59,.022)
 box(drawer,'Edge',30.56,.064,.056,0,.571,-19.59+s*18.98,.022)
 let q=group(s<0?'StitchDL':'StitchDR',drawer,s*15.798,2.61,-19.6);q.rotation.y=H*s;stitch(q,37.67,4.46,.012)
 }
 // Foil lids are circular mesh faces with a deprojected print from the product photograph.
 // Leather-bound insert with twenty pierced wells and two individual sleeve bays.
 const insert=group('Insert',drawer,0,0,0),stock=group('Stock',drawer)
 const tray=rect(29.66,24.33,.46)
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){
 const x=(j-1.5)*6.704,z=-3.743-i*4.799
 const hole=new T.Path();hole.absarc(x,-z-13.34,1.692,0,2*PI,true);tray.holes.push(hole)
 ring(insert,'Edge',1.746,.039,x,3.713,z,H)
 cyl(insert,'Ridge',1.655,.15,x,.679,z)
 }
 extrude(insert,'Hide',tray,3.05,0,.612,-13.34,.046,-H)
 for(let s of [-1,1]){
 box(insert,'Hide',.762,3.347,12.625,s*14.541,2.256,-31.924,.106)
 box(insert,'Hide',29.78,3.257,.592,0,2.216,s<0?-25.883:-35.94,.064)
 }
 box(insert,'Hide',29.79,3.139,.412,0,2.165,-30.909,.07)
 box(insert,'Pad',29.794,3.11,2.02,0,2.106,-37.434,.21)
 let coffee=group('Coffee',drawer,0,.598,-28.115)
 const pods=group('Pods',coffee,0,0,24.372)
 for(let s of [-1,1]){
 const sleeve=group(s===1?'Fuoco':'Terra',coffee,0,0,s===1?-.332:-5.285)
 box(sleeve,s===1?'Wine':'Navy',27.8,3.78,4.19,0,1.9,0,.078)
 for(let sgn of [-1,1]){
 box(sleeve,'Ridge',.023,3.64,.021,sgn*13.779,1.901,2.086,.01)
 box(sleeve,'Ridge',.031,.023,4.09,sgn*13.762,3.789,0,.008)
 }
 for(let t of [-1,1]){
 plane(sleeve,'Letter',2.58,2.69,t*13.913,1.92,0,0,t*H)
 box(sleeve,'Ridge',.033,.052,4.02,t*13.905,.24,0,.01)}
 plane(sleeve,'Graphics',27.68,4.07,0,3.797,0,-H)
 plane(sleeve,'Letter',2.13,2.13,0,1.955,2.107)
 for(let n=0;n<10;n++){
 const row=Math.floor(n/2),col=n%2,active=n===0
 const pod=group(active?s<0?'BlackPod':'GoldPod':'Pod'+(s<0?'Black':'Gold')+n,active?pods:stock,s*(3.352+6.704*col),active?3.276:3.874,active?0:-3.743-row*4.799)
 pod.rotation.set(PI,Math.sin(7.6*n+s)*.164,0,'YXZ')
 const ma=s<0?'Capsule':'PodGold'
 turned(pod,ma,[[0,0],[1.77,0],[1.835,.014],[1.872,.049],[1.871,.103],[1.83,.137],[1.635,.147],[1.564,.188],[1.553,.32],[1.536,.39],[1.033,2.594],[1.012,2.65],[.972,2.711],[.904,2.753],[.75,2.795],[.4,2.817],[0,2.817]],0,0,0,active?N:Math.min(N,28))
 ring(pod,ma,1.83,.041,0,.076,0,H)
 mesh(pod,new T.CircleGeometry(1.805,active?N:Math.min(N,28)),'FoilPrint',0,-.009,0,H)
 }
 }
 let kit=group('Cups',root,-8.82,28.41,0)
 let acc=group('Box',kit,0,0,-14.6)
 // Remove the solid core of the upper box and model the turned-in rim.
 box(acc,'Hide',11.75,.48,8.31,0,.24,-.4,.1)
 box(acc,'Lining',10.89,.1,7.37,0,.5,-.4,.04)
 for(let side of [-1,1]){
 box(acc,'Hide',11.75,3.89,.445,0,2.12,-.4+side*3.935,.084)
 box(acc,'Hide',.445,3.89,7.56,side*5.651,2.12,-.4,.084)
 box(acc,'Ridge',11.71,.083,.39,0,4.05,-.4+side*3.935,.038)
 box(acc,'Ridge',.39,.083,7.535,side*5.651,4.05,-.4,.038)
 cyl(acc,'Brass',.127,1.551,side*3.89,4.076,-4.51,0,H)
 box(acc,'Brass',1.42,.69,.058,side*3.89,3.696,-4.562,.021)
 }
 const cover=group('BoxLid',acc,0,4.09,-4.52)
 box(cover,'Hide',11.79,.95,8.35,0,.535,4.12,.117)
 box(cover,'Pad',10.72,.18,7.152,0,.011,4.12,.085)
 plane(cover,'Letter',2.46,2.46,0,-.09,4.12,H)
 const underside=group('InnerLid',cover,0,-.082,4.12);underside.rotation.x=H;stitch(underside,10.35,6.8,.005)
 let patch=group('CaseDetail',acc,0,2,3.764)
 stitch(patch,11.12,3.31,0)
 let smallLid=group('BoxSeam',cover,0,1.016,4.12);smallLid.rotation.x=-H;stitch(smallLid,11.26,7.81,.003)

 for(let s of [-1,1]){
 let q=group(s<0?'StitchBL':'StitchBR',acc,s*5.89,2,-.4);q.rotation.y=H*s;stitch(q,7.78,3.36,.006)
 }
 let q=group('StitchBack',acc,0,2,-4.564);q.rotation.y=PI;stitch(q,11.13,3.34,.005)
 function running(parent,r,y,ma='Thread',planeZ=null,spacing=.292,width=.04){
 if(!tier)return
 let count=Math.round(PI*2*r/spacing),pts=[],nor=[],uv=[]
 for(let i=0;i<count;i++){
 for(let n of [0,1,2,2,3,0]){
 let a=PI*2*(i+(n===0||n===3?.07:.74))/count,dy=(n<2?-1:1)*width/2
 if(planeZ===null){pts.push(Math.sin(a)*r,y+dy,Math.cos(a)*r);nor.push(Math.sin(a),0,Math.cos(a))}
 else if(planeZ===true){pts.push(Math.sin(a)*(r-dy),y,Math.cos(a)*(r-dy));nor.push(0,1,0)}
 else{pts.push(Math.sin(a)*(r-dy),y+Math.cos(a)*(r-dy),planeZ);nor.push(0,0,1)}
 uv.push(0,0)
 }}
 let geo=new T.BufferGeometry();for(let [k,v,n] of [['position',pts,3],['normal',nor,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(v,n))
 mesh(parent,geo,ma,0,0,0)
 }
 for(let i=0;i<2;i++){
 let cup=group(i?'CupBack':'Cup',kit,0,0,i?-2.54:11.6)
 turned(cup,'Edge',[[0,0],[4.53,0],[4.605,.03],[4.64,.095],[4.64,.245],[4.606,.289],[0,.29]],0,0,0)
 cyl(cup,'Hide',4.602,.11,0,.293,0);ring(cup,'Hide',4.545,.055,0,.293,0,H)
 ring(cup,'Ridge',4.286,.022,0,.349,0,H)
 running(cup,4.281,.372,'Thread',true,.285,.06)
 turned(cup,'Porcelain',[[0,.35],[1.69,.35],[1.785,.356],[1.865,.388],[1.944,.461],[2.024,.56],[2.195,.851],[2.36,1.209],[2.501,1.634],[2.637,2.166],[2.781,2.928],[2.88,3.872],[2.95,4.934],[2.997,6.282],[3.002,6.589],[2.994,6.68],[2.961,6.735],[2.85,6.761]],0,0,0)
 turned(cup,'InteriorGlaze',[[2.91,6.75],[2.857,6.769],[2.816,6.735],[2.784,6.63],[2.77,6.18],[2.712,5.04],[2.58,3.55],[2.395,2.43],[2.247,1.94],[2.083,1.593],[1.82,1.303],[1.536,1.122],[1.14,1.023],[.555,.987],[.147,.98],[0,.98]],0,0,0)
 ring(cup,'Brass',2.935,.072,0,6.731,0,H)
 }
 const printware=group('Tea',root,-8.82,28.41,0)
 for(let i=0;i<2;i++){
 const c=group(i?'TeaBack':'TeaCup',printware,0,0,i?-4.3:11.25)
 turned(c,'Pot',[[0,.02],[2.824,.02],[3.04,.055],[3.18,.12],[4.144,.298],[4.75,.49],[5.36,.791],[5.76,1.073],[5.87,1.193],[5.87,1.28],[5.846,1.333],[5.763,1.356],[5.57,1.242],[5.264,1.093],[4.815,.868],[4.41,.71],[3.75,.527],[3.01,.46],[0,.46]],0,0,0)
 ring(c,'Piano',5.661,.063,0,1.298,0,H);ring(c,'Piano',5.467,.038,0,1.218,0,H)
 let body=turned(c,'Glaze',[[2.64,.457],[2.724,.54],[2.81,2.79],[2.825,2.9],[2.886,3.022],[2.909,3.22],[2.979,5.114]],0,0,0)
 const uv=body.geometry.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setXY(j,Math.floor(j/7)*19/N,(body.geometry.attributes.position.getY(j)-.43)*1.095)
 turned(c,'Piano',[[2.979,5.114],[3.022,6.485],[3.017,6.583],[2.985,6.602]],0,0,0)
 turned(c,'InteriorGlaze',[[3.017,6.56],[3.005,6.644],[2.962,6.707],[2.87,6.729],[2.812,6.68],[2.764,6.589],[2.699,5.584],[2.594,2.53],[2.5,1.845],[2.31,1.454],[2.08,1.262],[1.665,1.12],[1.024,1.057],[.4,1.05],[0,1.05]],0,0,0)
 cyl(c,'Pot',2.7,.115,0,.53,0)
 tube(c,'Milk',[[2.795,5.492,0],[3.454,5.998,0],[4.123,6.188,0],[4.737,5.965,0],[5.044,5.441,0],[5.064,4.908,0],[4.788,4.261,0],[3.644,2.853,0],[3.172,2.135,0],[2.734,1.619,0]],.308,true)
 ball(c,'Milk',.56,.95,.71,2.995,5.466,0);ball(c,'Milk',.686,1.24,.664,2.886,1.841,0)
 mesh(c,new T.CylinderGeometry(3.042,3.009,1.16,18,1,true,-.192,.384),'Letter',0,5.855,0)
 }
 const froth=group('Frother',root,-8.71,7.32,11.34)
 turned(froth,'Hide',[[0,0],[5,0],[5.35,.28],[5.32,1.27],[5.16,1.52],[0,1.52]],0,0,0)
 cyl(froth,'Rubber',4.72,.35,0,1.58,0)
 cyl(froth,'Hide',4.69,13.69,0,8.57,0)
 running(froth,4.706,1.956);running(froth,4.706,15.058);running(froth,5.356,1.06)
 for(let y of [1.79,15.35])ring(froth,'Edge',4.686,.049,0,y,0,H)
 turned(froth,'Chrome',[[0,15.412],[4.57,15.415],[4.628,15.49],[4.61,15.644],[4.43,15.725],[4.18,15.823],[4.078,15.958],[0,15.958]],0,0,0)
 cyl(froth,'Aluminum',4.112,2.09,0,16.894,0)
 function label(parent,r,w,h,y,z){let arc=w/r;mesh(parent,new T.CylinderGeometry(r,r,h,N/2,1,true,-arc/2,arc),'Print',0,y,z)}
 label(froth,4.13,3.82,.64,16.921,0)
 tube(froth,'Edge',[[0,1.91,-4.694],[0,15.19,-4.694]],.028);if(tier)for(let x of [-.17,.17])for(let i=0;i<41;i++)tube(froth,'Thread',[[x,2+i*.32,-4.696],[x,2.213+i*.32,-4.696]],.019)
 cyl(froth,'Pot',4.125,.118,0,17.969,0)
 ring(froth,'Chrome',4.066,.081,0,17.864,0,H)
 box(froth,'Smoked',1.046,.115,1.046,0,18.091,0,.052)
 for(let r of [1.24,3.53,4.186,4.376])ring(froth,'Tint',r,r>4?.083:.053,0,18.247,0,H)
 cyl(froth,'Tint',4.41,.255,0,18.215,0)
 ring(froth,'Glass',4.386,.149,0,18.201,0,H)
 for(let a=0;a<4;a++){const x=Math.sin(a*H)*1.98,z=Math.cos(a*H)*1.98;ring(froth,'Glass',.108,.028,x,18.354,z,H)}
 cyl(froth,'Rubber',1.26,.23,0,6.27,4.71,H);ring(froth,'Edge',1.343,.124,0,6.27,4.594);ring(froth,'Piano',1.123,.084,0,6.27,4.839)
 ring(froth,'Smoked',.541,.064,0,6.27,4.838,H*0)
 cyl(froth,'Piano',.465,.112,0,6.27,4.79,H)
 if(tier)for(let i=0;i<35;i++){
 let pt=a=>[1.585*Math.sin(a),6.27+1.585*Math.cos(a),Math.sqrt(4.698**2-(1.585*Math.sin(a))**2)]
 tube(froth,'Thread',[pt(i*PI*2/35),pt((i+.61)*PI*2/35)],.019)
 }
 // CitiZ • rounded leather plinth, curved spine, reservoir and brewer.
 const mach=group('Machine',root,7.64,7.32,0)
 function horizontal(p,ma,w,d,h,r,x,y,z){return extrude(p,ma,rect(w,d,r),h,x,y,z,.055,-H)}
 horizontal(mach,'Rubber',13.38,36.89,.41,5.93,0,.06,0)
 horizontal(mach,'Hide',13.74,37.04,2.37,6.1,0,.33,0)
 horizontal(mach,'Edge',13.32,36.61,.1,6.07,0,2.65,0)
 for(let i of [-1,1])tube(mach,'Edge',[[6.93*i,.52,8.1],[6.93*i,2.66,8.1]],.045)
 horizontal(mach,'Hide',13.19,36.46,.16,6.02,0,2.72,0)
 function pipeRound(w,l,r,y,ma,rad){
 let vertices=rect(w,l,r).getPoints(22).map(p=>new V(p.x,y,p.y))
 let curve=new T.CatmullRomCurve3(vertices.slice(0,-1),true)
 mesh(mach,new T.TubeGeometry(curve,A?148:68,rad,6,true),ma,0,0,0)
 }
 if(tier){pipeRound(12.482,35.927,5.459,2.946,'Thread',.021);pipeRound(13.691,36.979,6.05,.516,'Edge',.029)}
 let arch=new T.Shape();arch.moveTo(-5.04,2.92);arch.lineTo(5.04,2.92);arch.lineTo(5.04,22.16);arch.absarc(0,22.16,5.04,0,PI,false);arch.lineTo(-5.04,2.92);arch.closePath()
 extrude(mach,'Hide',arch,19.15,0,0,-8.14,.174)
 // Rolled leather cap, recessed face, foot trim and vertical seams.
 let cap=new T.Shape();cap.moveTo(-5.042,18.067);cap.lineTo(5.042,18.067);cap.lineTo(5.042,22.073);cap.absarc(0,22.073,5.042,0,PI,false);cap.closePath()
 extrude(mach,'Edge',cap,1.38,0,0,10.571,.147)
 extrude(mach,'Hide',cap,1.498,0,0,10.654,.142)
 for(let s of [-1,1]){
 let x=s*4.816
 tube(mach,'Edge',[[x,3.123,11.192],[x,17.89,11.192]],.039)
 seam(mach,[[x-.154*s,3.22,11.201],[x-.154*s,17.832,11.201]],'Thread',.029)
 seam(mach,[[s*.175,3.183,11.201],[s*.175,6.29,11.201]],'BrownThread',.045)
 }
 seam(mach,[[-4.245,6.24,11.205],[4.245,6.24,11.205]],'BrownThread')
 box(mach,'Ridge',8.715,1.926,.126,0,7.341,11.232,.034)
 box(mach,'Hide',7.451,1.026,.18,0,7.009,11.368,.081)
 let tank=group('Reservoir',mach,0,2.99,-13.03)
 cyl(tank,'Glass',4.748,20.26,0,10.166,0);cyl(tank,'Glass',4.593,20.03,0,10.207,0);cyl(tank,'Tint',4.683,.1,0,.218,0)
 horizontal(tank,'Piano',10.03,9.72,.46,4.56,0,20.3,0)
 horizontal(tank,'Hide',9.51,9.21,.19,4.25,0,20.75,0)
 cyl(tank,'Inox',1.46,.36,0,.2,0);cyl(tank,'Red',.57,.3,0,.52,0)
 for(let y of [.29,.5,20.12])ring(tank,'Glass',4.72,.091,0,y,0,H)
 for(let s of [-1,1]){
 cyl(mach,'Chrome',.723,.273,4.707*s,24.326,8.955,0,-1.04*s)
 cyl(mach,'Piano',.51,.304,4.772*s,24.376,8.955,0,-1.04*s)
 if(tier)for(let z of [-7.7,10.6])tube(mach,'Edge',[[s*5.22,3.15,z],[s*5.22,22.23,z]],.028)
 }
 cyl(mach,'Edge',4.13,.306,0,22.04,12.315,H)
 cyl(mach,'Hide',3.76,.268,0,22.04,12.412,H)
 ring(mach,'Chrome',3.894,.202,0,22.04,12.541)
 ring(mach,'Edge',3.594,.047,0,22.04,12.56)
 running(mach,3.421,22.04,'BrownThread',12.563,.291,.041)
 for(let s of [-1,1])seam(mach,[[s*1.201,19.11,12.558],[s*1.201,24.31,12.558]],'BrownThread',.053)
 box(mach,'Piano',8.68,10.02,1.02,0,13.04,11.54,.22)
 for(let i=0;i<16;i++)box(mach,'Rubber',8.47,.24,.46,0,8.38+i*.612,12.087,.107)
 tube(mach,'Piano',[[0,23.55,12.296],[0,23.483,13.339],[0,22.848,14.769],[0,21.624,15.32],[0,20.19,15.51],[0,18.333,15.51]],.987,true)
 ball(mach,'Piano',1.76,1.79,1.74,0,23.54,12.34)
 cyl(mach,'Inox',.43,.42,0,18.249,15.51)
 tube(mach,'Edge',[[0,2.98,11.21],[0,8.21,11.21]],.038)
 horizontal(mach,'Piano',4.63,12.26,.225,1.482,0,27.112,7.18)
 horizontal(mach,'Chrome',4.4,12.949,.32,1.22,0,27.32,7.742)
 const switchArch=[[ -2.06,27.526,12.11],[-1.885,27.985,12.64],[-1.242,28.094,13.01],[0,28.126,13.089],[1.242,28.094,13.01],[1.885,27.985,12.64],[2.06,27.526,12.11]]
 tube(mach,'Chrome',switchArch,.232,true)
 function grate(y,z,w,d,h){
 horizontal(mach,y>4?'Chrome':'Inox',w,d,h,d*.487,0,y,z)
 horizontal(mach,'Piano',w-.4,d-.4,.068,d*.39,0,y+h+.03,z)
 for(let i=-6;i<=6;i++){let r=i/6,width=(w-.74)*Math.sqrt(1-.753*r*r)
 box(mach,'Aluminum',width,.124,d*.051,0,y+h+.135,z+i*(d-.93)/12,.053)}
 cyl(mach,'Piano',.42,.08,0,y+h+.225,z);ring(mach,'Chrome',.44,.07,0,y+h+.273,z,H)
 }
 grate(2.94,13.76,9.65,7.39,.11);grate(7.44,14.26,8.32,6.78,.631);label(mach,3.456,3.19,.433,7.772,14.26)
 // 1:18 silver coupe. Cross sections run from the tail to the front bumper.
 const car=group('Porsche',root,-8.84,28.44,4.1)
 if(binary){
 vehicle(car,m,binary)
 box(car,'Interior',7.482,.358,2.131,0,4.742,2.838,.163)
 box(car,'Interior',7.62,.185,6.81,0,3.367,.085,.062)
 ring(car,'Interior',.947,.083,-2.045,4.848,1.254,-.386)
 for(let s of [-1,1]){
 box(car,'Seat',1.585,1.22,.654,s*2.036,5.488,-.618,.32,-.161)
 box(car,'Interior',2.561,2.34,.727,s*2.04,4.454,-.458,.26,-.192)
 }
 }
 // Bake static transforms within each moving assembly.
 for(let p of Object.values(parts)){
 let sets=new Map()
 for(let o of [...p.children])if(o.isMesh){
 o.updateMatrix();let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry
 g.applyMatrix4(o.matrix)
 // Use a common physical grain scale per face. Keep the frother's cylindrical unwrap.
 if(['Hide','Pad','Lining','Wine','Navy','Well'].includes(o.material.name)&&p!==froth){
 const pos=g.attributes.position,uv=g.attributes.uv
 const [w,h]=['Hide','Pad','Lining'].includes(o.material.name)?[12.6,5.4]:[7,7]
 const a=new V(),b=new V(),c=new V()
 for(let i=0;i<pos.count;i+=3){
 a.fromBufferAttribute(pos,i);b.fromBufferAttribute(pos,i+1).sub(a);c.fromBufferAttribute(pos,i+2).sub(a);b.cross(c)
 const face=Math.abs(b.y)>Math.max(Math.abs(b.z),Math.abs(b.x))?1:Math.abs(b.x)>Math.abs(b.z)?0:2
 for(let k=i;k<i+3;k++){
 const u=face===0?pos.getZ(k):pos.getX(k),v=face===1?-pos.getZ(k):pos.getY(k)
 uv.setXY(k,(u+.089*v+.473)/w,(v-.082*u+.231)/h)
 }}}

 if(!sets.has(o.material))sets.set(o.material,[])
 sets.get(o.material).push(g);p.remove(o)}
 for(let [ma,arr] of sets){
 let g=mergeGeometries(arr,false)
 let o=new T.Mesh(g,ma);o.name=p.name+'_'+ma.name;o.castShadow=!['Glass','Tint','Thread','BrownThread','Graphics','FoilPrint','Letter','InteriorGlaze','Pot','Milk','Glaze','Porcelain','Hem'].includes(ma.name);o.receiveShadow=true
 p.add(o)
 }}
 return {root,m,parts,tier}
}
export const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export function pose(p,t,d=0,l=smooth((t-.065)/.54),f=smooth((t-.48)/.52)){
 p.Lid.rotation.x=-l*1.637
 p.Front.rotation.x=f*H
 restClasp(p)
 p.Drawer.position.z=19.94+36.21*d*smooth((f-.999)/.001)
 const a=f*H,dy=13.18*Math.cos(a)+.723*Math.sin(a)-13,dz=1.4+13.18*Math.sin(a)-.723*Math.cos(a)
 for(let side of ['StayL','StayR']){
 let s=side==='StayL'?-1:1
 // Ease the stays outboard after clearing the cabinet lip. The drawer
 // passes between them, including the flared corners of its front.
 let pos=q=>new V(s*(15.91+.38*(f*smooth((q-.08)/.28)+(1-f)*smooth((q-.88)/.12))+.46*Math.sin(PI*q)*f*smooth(q/.23)),
 13.49+dy*q-2.26*Math.sin(PI*q)*f+5.12*(1-f)*Math.sin(PI*q),
 19.4+dz*q-.966*Math.sin(PI*2*q)*f-.26*(1-f)*Math.sin(2*PI*q))
 for(let j=0;j<14;j++){
 let o=p[side+j],v=pos(j/14),dir=pos((j+1)/14).sub(v)
 o.position.copy(v);o.rotation.set(-Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),Math.atan2(dir.x,dir.z),0,'YXZ');o.scale.z=dir.length()
 }}
 arrangePods(p,0)

}

export function arrangePods(p,phase){
 const f=smooth(phase)
 for(let s of [-1,1]){
 const o=p[s<0?'BlackPod':'GoldPod']
 o.position.set(s*(3.352-1.417*f),3.276*(1-f)+(s<0?1.805:.009)*f+.945*Math.sin(PI*f),s<0?1.208*f:0)
 o.rotation.set(PI+(s<0?PI-1.894:-PI)*f,(s<0?.673*f:0)+Math.sin(s)*.164*(1-f),0,'YXZ')
 }}
