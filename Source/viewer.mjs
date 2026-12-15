import * as T from 'three'
import {Clasp} from './clasp.mjs'
import {make,pose,smooth,finish,arrangePods,leathers} from './chest.mjs'
import maps from './embedded.json'
function buildGeometry(level,binary){
 const {root}=make(level,{},false,binary),transfers=[]
 function pack(o){
 const desc={name:o.name,p:o.position.toArray(),r:o.quaternion.toArray()}
 if(o.isMesh){
 desc.m=o.material.name;desc.a={}
 for(let [name,attr] of Object.entries(o.geometry.attributes)){desc.a[name]=attr.array;transfers.push(attr.array.buffer)}
 desc.s=o.castShadow
 }else desc.k=o.children.map(pack)
 return desc}
 return [{level,tree:pack(root)},transfers]
}
if(typeof document==='undefined'){
 self.onmessage=e=>{let [data,transfer]=buildGeometry(e.data.level,e.data.binary);self.postMessage(data,transfer)}
}else{
 const script=document.currentScript.textContent
 start(script).catch(err=>{console.error(err);document.querySelector('#poster').hidden=true;const el=document.querySelector('#loading');el.hidden=false;el.textContent='This preview needs WebGL 2. Open this file in a browser with graphics acceleration enabled.'})
}
async function start(script){
 const $=id=>document.getElementById(id),app=$('app'),stage=$('stage'),icons={
 pan:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3m14-6 3 3-3 3m-10 4 3 3 3-3',back:'M9 5l-6 6 6 6M3 11h12q6 0 6 7',
 reset:'M3 10a9 9 0 1 1 2.4 8 M3 4v6h6',
 play:'M7 4l13 8-13 8z',pause:'M8 5v14m8-14v14',
 shrink:'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 orbit:'M6 8c-2 1-4 2.4-4 4.3 0 2.7 4.5 5 10 5s10-2.3 10-5c0-1.8-1.6-3.3-4-4.3M9 14l3.3 3.3L9 20.6M12 3v7',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'M6 6l12 12M6 18L18 6',
 box:'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5m-9 5v9M7.5 5.5l9 5',
 sliders:'M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M12 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
 arrow:'M4 12h16m-6-6 6 6-6 6'}
 const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
 document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=ico(el.dataset.i))
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.04
 const canvas=renderer.domElement
 stage.appendChild(canvas);canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive coffee chest. Rotate with arrow keys, open with space and zoom with plus or minus.')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.32,1600)
 let worker,building=new Set(),versions=[],cur=null,alive=true
 const footprint={value:1},recess={value:1}
 let premium=false,resetPending=false,want=-1,texture={},shadows=false,selection=null,solo=null,soloBox=null,leather='Cognac',cloth='Ivory',variant='Cups'
 const resultNames=['C · Light','B · Balanced','A · Fine']
 let panX=0,panY=0,lid=1,lidGoal=1,flap=1,flapGoal=1,upperOpen=0,upperGoal=0,dockKey='',deferredAction=null
 let yaw=-.52,pitch=.236,zoom=1,t=0,to=0,d=0,dt=0,playing=0,clean=false,dirty=true,anim=0,last=0,frame=0,vu=0,vv=0,focus=0,targetYaw=yaw,targetPitch=pitch,targetZoom=zoom
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const V=T.Vector3,PI=Math.PI,clamp=T.MathUtils.clamp
 const labels={Machine:'Nespresso CitiZ',Frother:'Aeroccino',Cup:'Espresso cup',TeaCup:'Houndstooth cup',TeaBack:'Houndstooth cup',CupBack:'Espresso cup',Box:'Leather box',Porsche:'Porsche 911',Coffee:'Coffee collection',Pods:'Two capsules',Fuoco:'Fuoco sleeve',Terra:'Terra sleeve',Drawer:'Lower drawer'}
 const order=()=>['Machine','Frother',...(variant==='Cups'?['Cup','Box']:variant==='Tea'?['TeaCup']:['Porsche']),'Drawer','Coffee','Pods','Fuoco','Terra']
 function redraw(){dirty=true;if(!frame&&alive)frame=requestAnimationFrame(render)}
 function updateSize(){
 let w=stage.clientWidth,h=stage.clientHeight;if(!h||!w)return
 let pr=Math.min(premium?Math.max(2.5,devicePixelRatio):cur?.level===2?Math.max(1.55,devicePixelRatio):devicePixelRatio,[1,1.5,premium?3:2][cur?.level||0],Math.sqrt((premium?6400000:3500000)/(w*h)))
 footprint.value=Math.max(1,pr/devicePixelRatio);renderer.setPixelRatio(pr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();redraw()}
 new ResizeObserver(()=>{updateSize();ui()}).observe(stage);updateSize()
 const key=new T.DirectionalLight(0xfffaf5,1.885);key.position.set(-52,106,84)
 const rim=new T.DirectionalLight(0xfffffe,.814);rim.position.set(58,74,-80)
 const fill=new T.HemisphereLight(0xfffaf5,0xf5eee7,.157)
 scene.add(key,key.target,rim,fill)
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap
 Object.assign(key.shadow.camera,{left:-79,right:79,bottom:-82,top:82,near:.5,far:355})
 key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1024,1024)
 key.shadow.bias=-.00031;key.shadow.normalBias=.062;key.shadow.radius=3
 const floor=new T.Mesh(new T.PlaneGeometry(900,900),new T.ShadowMaterial({color:0x4c331f,opacity:.205,transparent:true,depthWrite:false}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-.065;floor.visible=false;floor.receiveShadow=true;scene.add(floor)
 const shadowImage=document.createElement('canvas');shadowImage.width=shadowImage.height=256
 let ctx=shadowImage.getContext('2d'),gradient=ctx.createRadialGradient(128,128,0,128,128,128)
 gradient.addColorStop(0,'rgba(57,31,9,.72)');gradient.addColorStop(.55,'rgba(62,34,12,.39)');gradient.addColorStop(1,'rgba(73,39,14,0)')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256)
 const aoMap=new T.CanvasTexture(shadowImage);aoMap.colorSpace=T.SRGBColorSpace
 function occlusion(parent,w,h,x,y,z,opacity){
 let o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:aoMap,transparent:true,opacity,depthWrite:false}));o.rotation.x=-PI/2;o.position.set(x,y,z);o.raycast=()=>{};o.userData.ao=true;parent.add(o);return o}
 const foot=occlusion(scene,58,70,0,-.04,1,.25)
 const base=occlusion(scene,95,85,13,-.055,-7,.4)
 foot.visible=false;base.visible=false;const units=new T.Group();scene.add(units)
 function studio(){

 const img=texture.studio.image,w=img.width,h=img.height
 const env=document.createElement('canvas');env.width=w;env.height=h
 let c=env.getContext('2d');c.drawImage(img,0,0)
 let pixel=c.getImageData(0,0,w,h).data,data=new Float32Array(w*h*4)
 // Photographic panorama with a narrow strip, overhead softbox and black flags.
 const clamp01=t=>Math.max(0,Math.min(t,1))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let i=4*(x+y*w),j=4*(x+(h-1-y)*w)
 let lat=PI*((y+.5)/h-.5),lng=PI*2*((x+.5)/w-.5)
 const panel=(axis,elevation,half,high,f=.017)=>{
 let du=Math.abs(Math.atan2(Math.sin(lng-axis),Math.cos(lng-axis)))
 return smooth((half-du)/f+.5)*smooth((high-Math.abs(lat-elevation))/f+.5)}
 const cards=panel(.38,.093,.087,.91)*7.2+panel(1.01,.27,.139,.87)*4.1+panel(-.81,.22,.29,.64)*2.2+panel(2.425,.264,.184,.933)*6.1+panel(-2.424,.155,.045,.833)*9.28+panel(.25,1.18,1.616,.218,.064)*5.6+panel(-2.65,1.1,1.44,.146,.08)*5.1
 const flags=clamp01(panel(.673,0,.174,1.04)+panel(-1.64,.179,.188,.97)+panel(2.968,.07,.372,.874))
 for(let k=0;k<3;k++){
 let hdr=Math.pow(2,pixel[j+k]/13-11)
 data[i+k]=(.41*hdr+.19*smooth((-lat-.12)/.54))*(1-.95*flags)+cards*.485*(k===2?.994:1)
 }
 data[i+3]=1
 }
 const src=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);src.mapping=T.EquirectangularReflectionMapping;src.needsUpdate=true
 const generator=new T.PMREMGenerator(renderer)
 scene.environment=generator.fromEquirectangular(src).texture;scene.environmentIntensity=.604;scene.environmentRotation.y=.46;src.dispose();generator.dispose()
 }
 let haveEnv=false
 const loader=new T.TextureLoader()
 let mapJobs=Object.entries(maps).map(async ([name,s])=>{
 let tex=await loader.loadAsync(s);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;if(name!=='pepita'&&name!=='glaze'&&!name.endsWith('-n')&&!name.endsWith('-r'))tex.colorSpace=T.SRGBColorSpace
 texture[name]=tex})
 function unpack({level,tree}){
 let m=make(level,texture,true),parts={}
 for(let [k,v] of Object.entries({Aluminum:1.34,Chrome:1.24,Inox:1.16,Glass:1.13,Silver:.816,Windows:.76,Lens:.79,Tyre:.32,Interior:.25,Brass:1.08,Piano:.62,Rim:.91})){
 m[k].envMapIntensity=v
 }
 m.InteriorGlaze.emissive.setHex(0xadaba6);m.InteriorGlaze.emissiveIntensity=.5
 m.Pot.emissive.setHex(0xffffff);m.Pot.emissiveIntensity=.108
 m.FoilPrint.emissiveMap=texture.seal;m.FoilPrint.emissive.setHex(0xffffff);m.FoilPrint.emissiveIntensity=.11
 m.Glass.side=T.DoubleSide
 m.Glass.forceSinglePass=false
 if(level===2){
 m.Hide.normalScale.setScalar(1.125)
 m.Frame.normalMap=texture['nappa-n'];m.Border.normalMap=texture['nappa-n']
 for(let b of [m.Frame,m.Border])b.normalScale.setScalar(.46)
 }
 if(level===2)for(let [key,cc,roughness] of [['Silver',.59,.16],['Porcelain',.32,.146],['Glaze',.22,.19],['Piano',.29,.1],['Glass',.505,.056],['Hide',.065,.42],['Windows',.42,.135],['Brass',.17,.156]]){
 const orig=m[key],phys=new T.MeshPhysicalMaterial()
 T.MeshStandardMaterial.prototype.copy.call(phys,orig)
 phys.defines={STANDARD:'',PHYSICAL:''};phys.clearcoat=cc;phys.clearcoatRoughness=roughness;m[key]=phys
 }
 for(let k of ['InteriorGlaze','Pot'])m[k].onBeforeCompile=shader=>{
 const cavity=k==='InteriorGlaze'
 shader.vertexShader='varying vec3 porcelainP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nporcelainP=position;')
 shader.fragmentShader='varying vec3 porcelainP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',(cavity?
 'float wall=smoothstep(1.05,2.68,length(porcelainP.xz));float lip=smoothstep(4.6,6.8,porcelainP.y);float shade=.762-.164*wall+.218*lip-.08*normalize(porcelainP+vec3(.001)).x;outgoingLight=mix(vec3(1.,.986,.957)*shade,outgoingLight,.075);':
 'outgoingLight*=.44+.34*smoothstep(2.66,4.07,length(porcelainP.xz));')+'\n#include <opaque_fragment>')
 }
 m.InteriorGlaze.customProgramCacheKey=()=>'cavity';m.Pot.customProgramCacheKey=()=>'dish'

 // Sample the full projected fabric footprint. Filter the high contrast weave with a slightly wider mip at minification.
 for(let material of [m.Pepita,m.Glaze]){
 material.onBeforeCompile=shader=>{
 shader.uniforms.uFoot=footprint;shader.fragmentShader='uniform float uFoot;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
 #ifdef USE_MAP
 vec2 dxP=dFdx(vMapUv)*uFoot,dyP=dFdy(vMapUv)*uFoot;
 vec2 deltaA=(dxP+dyP)*.235;
 vec2 deltaB=(dxP-dyP)*.235;
 vec4 clothTap=(textureGrad(map,vMapUv+deltaA,dxP*1.04,dyP*1.04)
 +textureGrad(map,vMapUv-deltaA,dxP*1.04,dyP*1.04)
 +textureGrad(map,vMapUv+deltaB,dxP*1.04,dyP*1.04)
 +textureGrad(map,vMapUv-deltaB,dxP*1.04,dyP*1.04))*.25;
 diffuseColor.rgb*=pow(clamp(clothTap.rgb,0.,1.),vec3(2.2));
 #endif
 `)
 }}
 // Recess and corner attenuation, evaluated at the fragment, fixed to the cabinet.
 for(let key of ['Hide','Frame','Border','Lining','Edge','Thread','BrownThread','Pad','Well','Ridge','Rubber','Inox','Chrome','Aluminum','Porcelain','Milk','Piano','Hem','Trim']){
 const mat=m[key]
 const dye=['Hide','Border','Frame','Lining','Edge','Pad','Well','Ridge','Thread','BrownThread'].includes(key)
 const trim=key==='Thread'||key==='BrownThread'
 const field=key==='Border'||key==='Frame'
 mat.customProgramCacheKey=()=>dye?(field?'frame-dye':trim?'line-dye':'leather-dye'):'cabinet-light'
 mat.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 vRoom;\n'+shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRoom=(modelMatrix*vec4(transformed,1.)).xyz;')
 shader.uniforms.uRecess=recess;shader.fragmentShader='uniform float uRecess; varying vec3 vRoom;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 pRoom=vRoom;
 float maskRoom=(1.-smoothstep(15.9,16.3,abs(pRoom.x)))*smoothstep(-20.5,-19.7,pRoom.z)*(1.-smoothstep(18.,21.3,pRoom.z))*smoothstep(5.,7.,pRoom.y)*(1.-smoothstep(33.,40.,pRoom.y));
 float insideRoom=0.84-0.65*smoothstep(19.,42.,20.-pRoom.z);
 float underShelf=(1.-smoothstep(-2.,-1.,pRoom.x))*(1.-smoothstep(27.,28.,pRoom.y));
 insideRoom*=1.-underShelf*.53;
 float edgeRoom=min(abs(abs(pRoom.x)-15.9),min(abs(pRoom.y-7.25),abs(pRoom.z+19.89)));
 float edgeRamp=.77+.23*smoothstep(.05,2.7,edgeRoom);
 // Keep the same diffuse dye under grazing light while preserving grain and moving specular detail.
 ${dye?`
 float grainLight=clamp(dot(normal-nonPerturbedNormal,normalize(vec3(-.66,.7,.19))),-.36,.36);
 float exposure=${trim?'0.78':field?'0.86':'0.782'};
 vec3 dyeBase=diffuseColor.rgb*(exposure+grainLight*.87);
 vec3 deltaLux=outgoingLight-dyeBase;
 // Limit the wash of the overhead softbox across horizontal leather surfaces.
 float upward=smoothstep(.38,.99,inverseTransformDirection(nonPerturbedNormal,viewMatrix).y);
 vec3 lit=mix(dyeBase,outgoingLight,(1.-.48*upward)*${trim?'.38':'.735'});
 outgoingLight=lit*(1.+.116*upward)+max(deltaLux-vec3(.27),vec3(0.))*.095;
 outgoingLight*=mix(1.,.23+.77*insideRoom*edgeRamp,maskRoom*uRecess);
 outgoingLight=pow(max(vec3(0.),outgoingLight),vec3(1.065))*1.037;
 `:`
 outgoingLight*=mix(1.,insideRoom*edgeRamp,maskRoom*uRecess);
 outgoingLight=pow(max(vec3(0.),outgoingLight),vec3(1.082))*1.047;
 `}
 #include <opaque_fragment>
 `)
 }}

 const paperCuts=['Wine','Navy']
 for(let key of paperCuts){
 const mat=m[key]
 mat.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_MAP\nroughnessFactor=clamp(roughnessFactor+0.37*(texture2D(map,vMapUv).r-.77),.41,1.);\n#endif')
 }}
 function get(o){let b
 if(o.m){let geo=new T.BufferGeometry()
 for(let [k,v] of Object.entries(o.a))geo.setAttribute(k,new T.BufferAttribute(v,k==='uv'?2:3))
 b=new T.Mesh(geo,m[o.m]);b.castShadow=o.s;b.receiveShadow=true}
 else{b=new T.Group();parts[o.name]=b;o.k.forEach(child=>b.add(get(child)))}
 b.name=o.name;b.position.fromArray(o.p);b.quaternion.fromArray(o.r);return b}
 let root=get(tree)
 // Vary glaze thickness toward the foot of the espresso cups.
 function bakeLayer(label,material,soften){
 let o=parts[label].children.find(q=>q.isMesh&&q.material.name===material)
 if(!o)return
 const dst=o.geometry.attributes.position,n=dst.count,attr=new Float32Array(n*3)
 for(let i=0;i<n;i++){let v=soften(dst.getX(i),dst.getY(i),dst.getZ(i));attr.fill(v,i*3,3*i+3)}
 o.geometry.setAttribute('color',new T.BufferAttribute(attr,3))
 const mat=o.material.clone();mat.onBeforeCompile=o.material.onBeforeCompile;mat.vertexColors=true;mat.color=o.material.color
 o.material=mat
 }
 for(const k of ['Cup','CupBack'])bakeLayer(k,'Porcelain',(x,y,z)=>.46+.54*smooth((y-.348)/1.98))
 for(let [p,w,h,x,y,z] of [['Machine',17,43,0,.016,0],['Frother',14,14,0,.017,0],['Cup',13,13,0,.02,0],['CupBack',13,13,0,.02,0],['Porsche',13,31,0,.018,0],['Box',17,13,0,.012,0]])occlusion(parts[p],w,h,x,y,z,.76)
 return {root,m,parts,level}}
 let mapsReady=Promise.all(mapJobs)
 const binaryReady=new Promise(resolve=>{
 function read(){
 const b=$('meshblob')
 if(b){let data=atob(b.textContent.trim());b.remove();resolve(Uint8Array.from(data,c=>c.charCodeAt(0)))}
 else fetch('Carrera.bin').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>resolve(new Uint8Array(b))).catch(()=>{resolve(null);$('status').textContent='Car file unavailable';document.querySelector('[data-set=Porsche]').disabled=true})
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',read,{once:true})
 else read()})
 let qualityStart=0,epoch=0,manual=false,qualityReady=false
 function setCube(ready){
 const label=ready?'Full 3D quality ready':'Load full 3D quality'
 $('best').setAttribute('aria-label',label);$('best').title=label
 $('best').setAttribute('aria-pressed',String(ready))
 }
 // Keep the first frame clear until the visitor starts interacting.
 function showPending(){
 if(qualityReady||manual||want===0||want===1)return
 manual=true;qualityStart=performance.now()
 $('busy').hidden=false;stage.setAttribute('aria-busy','true')
 if(cur?.level===2&&premium)finishQuality()
 }
 for(const event of ['pointerdown','wheel','touchstart']){
 stage.addEventListener(event,showPending,{capture:true,passive:true})
 }
 for(const control of ['play','reset','pan','plus','minus','pieces']){
 $(control).addEventListener('pointerdown',showPending,{capture:true,passive:true})
 }
 document.addEventListener('keydown',e=>{if(e.target===canvas||e.target===document.body)if(e.key.startsWith('Arrow')||[' ','+','-','='].includes(e.key))showPending()})
 function resetFeedback(){
 ++epoch;premium=false;manual=false;qualityReady=false
 $('busy').hidden=true;$('stage').setAttribute('aria-busy','false')
 setCube(false);$('best').classList.remove('loading');$('best').setAttribute('aria-pressed','false')
 }
 function finishQuality(){
 if(!premium||!cur||cur.level!==2)return
 const token=++epoch
 updateSize();redraw()
 requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{
 if(token!==epoch||!premium||cur?.level!==2)return
 manual=false;qualityReady=true;startWelcome()
 $('busy').hidden=true;$('stage').setAttribute('aria-busy','false')
 $('best').classList.remove('loading');$('best').setAttribute('aria-pressed','true');setCube(true)
 $('status').textContent='A · Studio lighting and supersampling'
 },Math.max(0,(manual&&!reduced?580:0)-(performance.now()-qualityStart)))))
 }
 function refine(show){
 if(show&&(manual||qualityReady))return
 if(!show&&(want!==-1||qualityReady||manual||!versions[2]))return
 premium=true;manual=show;qualityStart=performance.now()
 if(show){$('quality').value='2';want=2;$('busy').hidden=false;$('stage').setAttribute('aria-busy','true')}
 $('best').classList.add('loading');setCube(false)
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
 if(!premium)return
 if(versions[2]){if(cur===versions[2])finishQuality();else choose()}
 else ask(2)
 }))
 }
 $('best').onclick=()=>refine(true)
 async function ask(level){
 if(building.has(level)||versions[level])return
 building.add(level)
 let binary=await binaryReady
 if(worker)worker.postMessage({level,binary})
 else setTimeout(()=>receive(buildGeometry(level,binary)[0]),10)}
 function choose(){
 let v=versions[want===-1?2:want]
 if(!v||v===cur)return
 units.clear();cur=v;units.add(cur.root);finish(cur.m,leather,cloth)
 setupMotion()
 if(cur.level>0&&!haveEnv){studio();haveEnv=true}
 if(cur.level>0)for(let key of ['Chrome','Inox','Aluminum','FoilPrint','Porcelain','Glaze','Interior','Glass','Tyre','Piano','Rim','Brass','Silver','Windows','Lens','Milk','Pot']){let mat=cur.m[key];mat.envMap=scene.environment;mat.envMapRotation.y=scene.environmentRotation.y;mat.envMapIntensity=.61*({Chrome:1.29,Aluminum:1.16,Inox:1.31,Glass:1.35,FoilPrint:.46,Interior:.21,Tyre:.44,Brass:1.05,Porcelain:.966,Glaze:.68,Silver:.892,Piano:.73,Windows:.609,Rim:.95,Lens:.77,Milk:.59,Pot:.66}[key]||1)}
 if(cur.level===2&&key.shadow.mapSize.x!==2048){
 key.shadow.mapSize.set(2048,2048);key.shadow.map?.dispose();key.shadow.map=null}
 key.castShadow=cur.level>0;floor.visible=false;renderer.shadowMap.needsUpdate=true
 $('status').textContent=resultNames[cur.level]+' detail active'
 app.dataset.detail='CBA'[cur.level];if(cur.level===2){
 if(!premium){premium=true;if(!manual)qualityStart=performance.now()}
 if(premium)finishQuality()
 }
 updateSize();redraw()
 }
 async function receive(data){
 await mapsReady
 let {level}=data;versions[level]=unpack(data)
 choose()
 if(cur&&deferredAction){const run=deferredAction;deferredAction=null;requestAnimationFrame(()=>requestAnimationFrame(run))}
 }
 function fallback(){worker?.terminate();worker=null;let pending=[...building];building.clear();pending.forEach(ask)}
 try{let url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));worker=new Worker(url);URL.revokeObjectURL(url);worker.onmessage=e=>receive(e.data);worker.onerror=fallback}catch{worker=null}
 ask(2)
 function configure(){
 app.style.setProperty('--dye',leathers[leather][0])
 if(!cur)return
 cur.parts.Porsche.visible=variant==='Porsche';cur.parts.Cups.visible=variant==='Cups'
 finish(cur.m,leather,cloth);redraw()}
 let savedPositions=new WeakMap();let amount=0,returning=false,nextPiece=null,swap=0,nextSet=null,measure={},basePositions={},moving=null
 const sets=['Cups','Porsche','Tea']
 function setupMotion(){
 let p=cur.parts
 cur.root.updateMatrixWorld(true)
 basePositions=savedPositions.get(cur)||{};savedPositions.set(cur,basePositions)
 for(let name of [...Object.keys(labels),...sets]){
 let o=p[name];if(!o)continue
 basePositions[name]??=o.position.clone()
 if(!measure[name]||name==="Porsche"){
 if(name==='Pods')arrangePods(p,1);let q=o.clone();if(name==='Pods')arrangePods(p,0)
 q.position.set(0,0,0)
 let omit=[];q.traverse(n=>{if(n.userData.ao)omit.push(n)});omit.forEach(n=>n.removeFromParent())
 let b=new T.Box3().setFromObject(q,true)
 measure[name]={center:b.getCenter(new V()),size:b.getSize(new V())}
 }
 }
 }
 const smallItem=name=>['Coffee','Pods','Fuoco','Terra'].includes(name),inDrawer=name=>smallItem(name)||name==='Drawer'
 function isolate(name){
 if(!cur){deferredAction=()=>isolate(name);return}
 if(moving||returning)return
 centerView()
 upperGoal=0;lidGoal=flapGoal=1
 stop()
 if(name&&!(order().includes(name)||['CupBack','TeaBack'].includes(name)))return
 if(selection){
 nextPiece=name;returning=true;targetYaw=d?-.21:-.1;targetPitch=d?.592:.165;targetZoom=1
 vu=vv=0
 }else if(name){
 opening(1);selection=name;returning=false;amount=0
 if(inDrawer(name)||d>.9){dt=1;targetPitch=.592;targetYaw=-.21}
 vu=vv=0
 }
 ui();redraw()
 }
 function changeSet(name){
 if(!cur){deferredAction=()=>changeSet(name);return}
 if(name==='Porsche'&&!cur.parts.Porsche.children.some(n=>!n.userData.ao))return
 if(selection){nextSet=name;isolate(null);return}
 if(moving){nextSet=name;return}
 opening(1)
 if(name!==variant){swap=0;moving=name;items()}
 }
 const clasp=new Clasp()
 function advance(delta){
 const p=cur.parts
 cur.root.position.set(0,0,0)
 for(const [k,v] of Object.entries(basePositions))p[k].position.copy(v)
 // During a preview only the hinge and tab move. Keep the camera framing fixed.
 const hinge=Math.max(t,lidPeek)
 pose(p,hinge,Math.max(d,drawerPeek),smooth((hinge-.065)/.54)*lid,smooth((t-.48)/.52)*flap)
 clasp.step(p,delta,reduced)
 p.BoxLid.rotation.x=-1.754*smooth(upperOpen)
 for(let k of sets)p[k].visible=k===variant
 if(moving){
 if(t===1)swap=Math.min(1,swap+(reduced?1:delta*.48))
 let exiting=swap<.5,who=exiting?variant:moving,u=exiting?swap*2:(1-swap)*2
 for(let k of sets)p[k].visible=k===who
 let g=p[who]
 g.position.y+=.36*smooth(7*u)
 g.position.z+=46*smooth(u/.69)
 g.position.x-=129*smooth((u-.46)/.54)
 if(swap===1){variant=moving;moving=null;items();ui();if(nextSet){let n=nextSet;nextSet=null;changeSet(n)}}
 }
 let world=new V(),u=0,shift=0
 p.Fuoco.position.y=0;p.Fuoco.position.z=-.332;p.Terra.position.z=-5.285;p.Pods.position.z=24.372
 if(selection){
 const item=p[selection],metric=measure[selection]
 const needsD=inDrawer(selection)
 item.traverse(n=>{if(n.userData.ao)n.visible=amount<.03});let allowed=t===1&&(!needsD||d===1)&&!moving
 if(returning){
 if(upperOpen<.001&&Math.abs(yaw-targetYaw)<.13&&Math.abs(pitch-targetPitch)<.09&&Math.abs(zoom-1)<.1)amount=Math.max(0,amount-(reduced?1:delta*.77))
 }else if(allowed){
 const previous=amount
 amount=Math.min(1,amount+(reduced?1:delta*.724))
 if(selection==='Box'&&previous<.82&&amount>=.82)upperGoal=1
 if(previous<.77&&amount>=.77&&!returning){targetYaw=selection==='Porsche'?-.695:selection==='Pods'?-.32:selection==='Coffee'?-.14:['TeaCup','TeaBack'].includes(selection)?0:-.51;targetPitch=selection==='Box'?.505:needsD?selection==='Drawer'?.55:selection==='Coffee'?.212:.309:.278}
 }
 const pull=smooth((amount-.12)/.57)
 shift=smooth((amount-.52)/.48)
 u=smooth((amount-.14)/.86)
 let lift=smallItem(selection)?6.6:['Box','TeaBack','CupBack'].includes(selection)?9.2:selection==='Drawer'?0:.65
 item.position.y+=lift*smooth(amount/.205)
 if(selection==='Pods'||selection==='Coffee')arrangePods(p,(amount-.233)/.419)
 item.updateWorldMatrix(true,false)
 world.copy(metric.center).applyMatrix4(item.matrixWorld)
 if(selection==='Coffee'){
 p.Fuoco.position.y=3.82*smooth((amount-.49)/.21)
 p.Fuoco.position.z=-.332-2.268*smooth((amount-.68)/.32)
 p.Terra.position.z=-5.285+2.685*smooth((amount-.68)/.32)
 p.Pods.position.z=24.372-20.36*smooth((amount-.267)/.589)
 world.z-=10.18*smooth((amount-.267)/.589);world.y+=1.855*smooth((amount-.49)/.21)
 }
 const dx=-world.x*shift,dy=(metric.size.y/2-world.y)*shift,dz=(82-world.z)*pull
 item.position.x+=dx;item.position.y+=dy;item.position.z+=dz
 world.add(new V(dx,dy,dz))
 if(returning&&amount===0){item.traverse(n=>{if(n.userData.ao)n.visible=true});
 selection=null;returning=false;ui()
 if(nextSet){let n=nextSet;nextSet=null;changeSet(n)}
 else if(nextPiece){let n=nextPiece;nextPiece=null;isolate(n)}
 else if(resetPending){resetPending=false;opening(0)}
 }
 }
 if(!selection)amount=0
 // Only draw the selected assembly after the chest has cleared the frame.
 const soloItem=selection&&amount>=.31?p[selection]:null
 if(cur.isolated!==soloItem){
 cur.root.traverse(o=>o.layers.enable(0))
 if(soloItem){cur.root.traverse(o=>o.layers.disable(0));soloItem.traverse(o=>o.layers.enable(0))}
 cur.isolated=soloItem
 }
 return {world,u,shift}
 }
 // One introduction per visit. Advance on visible frames, never on a background timer.
 let untouched=!reduced,welcome=false,elapsed=0,lidPeek=0
 let drawerTime=-1,drawerPeek=0,drawerShown=false
 function startWelcome(){
 if(!untouched||welcome||playing||selection||t||to)return
 welcome=true;elapsed=0;redraw()
 }
 function welcomePose(seconds){
 const ramp=(start,duration)=>smooth((seconds-start)/duration)
 const hint=start=>ramp(start,.68)-ramp(start+.89,.75)
 return {
 yaw:-.52+.99*ramp(.95,5.2)-.57*ramp(6.15,3.75),
 pitch:.236-.071*ramp(6.15,3.75),
 peek:.196*(hint(2.1)+hint(4.65)),
 open:ramp(7.15,3.25)
 }
 }
 function interruptWelcome(){
 untouched=false
 if(welcome){
 welcome=false;targetYaw=yaw;targetPitch=pitch
 // Complete a committed opening without taking back camera control.
 if(t>0)to=1
 }
 if(drawerTime>=0)drawerTime=-1
 if(lidPeek||drawerPeek)redraw()
 }
 for(const action of ['pointerdown','touchstart','wheel','keydown','click']){
 document.addEventListener(action,interruptWelcome,{capture:true,passive:true})
 }
 function advanceWelcome(delta){
 if(!welcome){lidPeek=Math.max(0,lidPeek-delta*.66);return}
 elapsed+=delta
 const pose=welcomePose(elapsed)
 targetYaw=pose.yaw;targetPitch=pose.pitch;lidPeek=pose.peek;t=to=pose.open
 if(t===1){welcome=false;untouched=false}
 }
 function hintDrawer(delta,justOpened){
 if(!drawerShown&&!reduced&&justOpened&&!playing&&!moving&&!selection&&dt===0&&to===1&&flapGoal===1){
 drawerTime=0;drawerShown=true
 }
 if(drawerTime<0){drawerPeek=Math.max(0,drawerPeek-delta*.65);return}
 drawerTime+=delta
 drawerPeek=.19*(smooth((drawerTime-.53)/.61)-smooth((drawerTime-1.44)/.73))
 if(drawerTime>=2.17){drawerTime=-1;drawerPeek=0}
 }
 function toggleDrawer(){
 stop();centerView();flapGoal=1;dt=dt>.5?0:1;targetPitch=dt?.592:.165;targetYaw=dt?-.21:-.1;ui();redraw()
 }
 function home(name){targetYaw=name==='Porsche'?-.74:name?-.6:t>.2?-.15:-.52;targetPitch=name==='Drawer'||name==='Coffee'?.58:name?.255:t>.2?.147:.236;targetZoom=1;vu=vv=0;redraw()}
 function stop(){interruptWelcome();playing=0;$('play').innerHTML=ico('play');$('play').setAttribute('aria-label','Play presentation');$('play').title='Play presentation'}
 function opening(value,center=true){
 if(!cur){deferredAction=()=>opening(value,center);return}
 lidGoal=flapGoal=1;centerView()
 if(moving)return
 if(selection){resetPending=value===0;isolate(null);return}
 stop();to=clamp(value,0,1);if(to<1)dt=0
 if(center){targetYaw=to>.5?-.10:-.52;targetPitch=to>.5?.165:.236;targetZoom=1}
 if(reduced){d=dt;t=to}
 ui();redraw()}
 function showPanel(on){$('panel').hidden=!on;app.classList.toggle('withPanel',on);updateSize()}
 function ui(){
 let inspect=!!selection
 $('title').textContent=inspect?labels[selection]:'Montlhéry'
 $('sub').textContent=inspect?'Individual view':'Collector coffee chest'
 app.classList.toggle('inspect',inspect)
 app.classList.toggle('open',t>.98&&!inspect)
 $('tip').innerHTML=ico('orbit')+(matchMedia('(pointer:coarse)').matches||innerWidth<721?'Drag to rotate &nbsp; · &nbsp; Hold to pan &nbsp; · &nbsp; Pinch to zoom':'Drag to rotate &nbsp; · &nbsp; Shift + drag to pan &nbsp; · &nbsp; Pinch to zoom')
 $('tip').style.visibility=playing?'hidden':''
 }
 function items(){
 $('pieces').replaceChildren()
 for(let k of order()){let b=document.createElement('button');b.disabled=!!moving;b.innerHTML=labels[k]+ico('arrow');b.onclick=()=>{showPanel(false);isolate(k)};$('pieces').append(b)}}
 for(let [container,opts] of [['leather',Object.fromEntries(Object.entries(leathers).map(([k,a])=>[k,a[0]]))],['fabric',{Ivory:'#e7e2d6',Sand:'#bd9265',Slate:'#858599'}]]){
 let row=$(container)
 for(let [key,color] of Object.entries(opts)){
 let b=document.createElement('button');b.title=key;b.setAttribute('aria-label',key)
 b.style.setProperty('--fill',container==='leather'?color:'repeating-conic-gradient(#292522 0% 25%,'+color+' 25% 50%) 0 / 8px 8px')
 b.setAttribute('aria-pressed',key==='Cognac'||key==='Ivory')
 b.onclick=()=>{for(let child of row.children)child.setAttribute('aria-pressed',child===b)
 if(container==='leather'){$('finishName').textContent=leather=key}else $('clothName').textContent=cloth=key
 configure()};row.appendChild(b)}}
 for(let b of document.querySelectorAll('[data-set]'))b.onclick=()=>{
 let set=b.dataset.set;document.querySelectorAll('[data-set]').forEach(el=>el.setAttribute('aria-pressed',el===b))
 changeSet(set)}
 $('custom').onclick=()=>{stop();showPanel(true)}
 $('done').onclick=()=>showPanel(false)
 $('quality').onchange=()=>{resetFeedback();want=Number($('quality').value);ask(want===-1?2:want);choose();updateSize()
 if(cur)$('status').textContent=resultNames[cur.level]+' detail active'
 if(cur?.level===2&&(want===-1||want===2)){premium=true;finishQuality()}}
 $('shade').onclick=()=>{shadows=!shadows;$('shade').setAttribute('aria-pressed',shadows)
 foot.visible=shadows;redraw()}
 $('reset').onclick=()=>{stop();centerView();if(selection){home(selection);return}opening(0);home(null);targetYaw=-.52;targetPitch=.236}
 $('play').onclick=()=>{if(!cur){deferredAction=()=>$('play').click();return}if(moving)return;centerView();lidGoal=flapGoal=1;if(playing){stop();ui();return}if(selection){resetPending=true;isolate(null);return}
 if(t>.001||moving){opening(0);return}
 t=to=d=dt=0;vu=vv=0;playing=performance.now();$('play').innerHTML=ico('pause');$('play').setAttribute('aria-label','Pause presentation');$('play').title='Pause presentation';ui();redraw()}
 // Keep one exit control even on phones that cannot fullscreen an HTML element.
 function syncFullscreen(){
 const fullscreen=document.fullscreenElement===app||document.webkitFullscreenElement===app
 const active=fullscreen||app.classList.contains('showcase')
 const label=active?'Exit full screen':'Full screen'
 $('expand').innerHTML=ico(active?'shrink':'expand')
 $('expand').setAttribute('aria-label',label);$('expand').title=label
 requestAnimationFrame(updateSize)
 }
 function exitShowcase(){app.classList.remove('showcase');syncFullscreen()}
 document.addEventListener('fullscreenchange',syncFullscreen)
 document.addEventListener('webkitfullscreenchange',syncFullscreen)
 $('expand').onclick=async()=>{
 if(app.classList.contains('showcase')){exitShowcase();return}
 const exit=document.exitFullscreen||document.webkitExitFullscreen
 if(document.fullscreenElement||document.webkitFullscreenElement){
 try{await exit.call(document)}finally{syncFullscreen()}return
 }
 const enter=app.requestFullscreen||app.webkitRequestFullscreen
 try{
 if(!enter)throw new Error('Element fullscreen unavailable')
 await enter.call(app)
 }catch{app.classList.add('showcase')}
 syncFullscreen()
 }
 const changeZoom=(s,x,y)=>{
 stop()
 const z=clamp(targetZoom*s,.64,5),ratio=z/targetZoom
 const b=canvas.getBoundingClientRect()
 const px=x===undefined?0:(x-b.left)/b.width-.5,py=y===undefined?0:(y-b.top)/b.height-.5
 panX=px+(panX-px)*ratio;panY=py+(panY-py)*ratio
 targetZoom=z;panBy(0,0);redraw()}
 $('plus').onclick=()=>changeZoom(1.23);$('minus').onclick=()=>changeZoom(1/1.23)
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 function hit(e){
 const rect=canvas.getBoundingClientRect()
 pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
 ray.setFromCamera(pointer,camera)
 ray.layers.enableAll();let hits=ray.intersectObject(cur.root,true)
 for(let h of hits){let o=h.object,tag=null,visible=true
 while(o){if(!o.visible)visible=false;if(o.name==='Stock')tag='Pods';if(!tag&&(labels[o.name]||['Lid','Front','Tab','Cabinet','BoxLid'].includes(o.name)))tag=o.name;o=o.parent}
 if(visible&&tag){
 // The clasp can be narrower than a fingertip in the full-chest view.
 // Extend its hit area over the adjacent leather only when facing the user.
 if(e.pointerType==='touch'&&!selection&&(tag==='Lid'||tag==='Front')){
 const tab=cur.parts.Tab
 const pin=tab.localToWorld(new V(0,-7.5,0))
 if(h.distance+1>=pin.distanceTo(camera.position)){
 pin.project(camera)
 if(Math.hypot((pointer.x-pin.x)*rect.width/2,(pointer.y-pin.y)*rect.height/2)<17)return 'Tab'
 }}
 return tag
 }}}
 let pointers=new Map(),from=null,gesture=null,panMode=false
 const holdDelay=320,touchSlop=9
 let holdTimer=null,heldPan=false,pinching=false
 function cancelHold(){
 clearTimeout(holdTimer);holdTimer=null
 }
 function setHeldPan(active){
 cancelHold()
 heldPan=active
 $('panCue').hidden=!active
 if(active){
 // Claim this contact until release, including over movable parts.
 from=null;pinching=false;vu=vv=0
 targetYaw=yaw;targetPitch=pitch
 gesture=metrics()
 }
 }
 function armHold(){
 cancelHold()
 for(const p of pointers.values()){p.startX=p.x;p.startY=p.y}
 holdTimer=setTimeout(()=>setHeldPan(true),holdDelay)
 }
 function releaseClasp(){if(from?.pull==='clasp'){clasp.release();redraw()}}
 function cancelContacts(){
 releaseClasp()
 pointers.clear();setHeldPan(false);from=gesture=null;pinching=false;vu=vv=0
 }
 window.addEventListener('blur',cancelContacts)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelContacts()})
 function metrics(){
 const pts=Array.from(pointers.values()),x=pts.reduce((a,p)=>a+p.x,0)/pts.length,y=pts.reduce((a,p)=>a+p.y,0)/pts.length
 return {x,y,r:Math.max(8,Math.hypot(...pts.map(p=>Math.hypot(p.x-x,p.y-y))))}
 }
 function panBy(x,y){
 const w=stage.clientWidth,h=stage.clientHeight
 panX=clamp(panX+x/w,-.43*targetZoom,.43*targetZoom)
 panY=clamp(panY+y/h,-.43*targetZoom,.43*targetZoom)
 vu=vv=0;redraw()
 }
 $('pan').onclick=()=>{panMode=!panMode;app.classList.toggle('pan',panMode);$('pan').setAttribute('aria-pressed',panMode)}
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
 if(!cur||returning||moving||selection&&amount<1)return
 if(!$('panel').hidden&&innerWidth<950){showPanel(false);return}
 const touch=e.pointerType==='touch'||e.pointerType==='pen'||innerWidth<721
 stop();ui();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,touch})
 vu=vv=0
 if(pointers.size>1){
 releaseClasp();cancelHold();gesture=metrics();from=null;pinching=false
 if(pointers.size>=3)setHeldPan(true)
 else if(!heldPan)armHold()
 return
 }
 pinching=false
 const immediatePan=panMode||e.button!==0||e.shiftKey
 if(touch&&!immediatePan)armHold()
 const tag=hit(e)
 from={x:e.clientX,y:e.clientY,tag,moved:false,d,top:upperOpen,l:lid,f:flap,pan:immediatePan||(!touch&&!tag&&zoom>1.03)}
 }
 canvas.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p)return
 let dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY
 if(heldPan){
 const g=metrics()
 panBy(g.x-gesture.x,g.y-gesture.y);gesture=g;return
 }
 if(holdTimer!==null&&Math.hypot(p.x-p.startX,p.y-p.startY)>=touchSlop)cancelHold()
 if(pointers.size>1&&gesture){
 // A pinch keeps its initial midpoint. Translating both fingers without
 // holding should never shift the model or alternately zoom in and out.
 const g=metrics()
 if(!pinching&&Math.abs(g.r-gesture.r)<5)return
 pinching=true;cancelHold()
 changeZoom(g.r/gesture.r,gesture.x,gesture.y)
 gesture.r=g.r;return
 }
 if(!from)return
 let tx=e.clientX-from.x,ty=e.clientY-from.y
 if(!from.moved&&Math.hypot(tx,ty)<(p.touch&&!from.pan?touchSlop:4))return
 if(!from.moved){
 cancelHold()
 from.moved=true;const vertical=Math.abs(ty)>Math.abs(tx)*1.08
 if(!from.pan&&!selection&&from.tag==='Tab')from.pull='clasp'
 else if(!from.pan&&vertical){
 if(selection==='Box'&&from.tag==='BoxLid')from.pull='box'
 else if(!selection&&t>.98){
 if(from.tag==='Drawer'){flapGoal=1;from.pull='drawer'}
 if(from.tag==='Front'&&!d&&!dt&&!drawerPeek)from.pull='front'
 if(from.tag==='Lid')from.pull='lid'
 }
 }}
 if(from.pan){panBy(dx,dy);return}
 if(from.pull){
 const travel=ty/Math.min(stage.clientHeight*.28,185)
 if(from.pull==='clasp')clasp.grab(tx,ty,Math.cos(yaw)<0?-1:1)
 if(from.pull==='drawer'){dt=clamp(from.d+travel,0,1);if(flap===1&&t===1)d=dt}
 if(from.pull==='box')upperOpen=upperGoal=clamp(from.top-travel,0,1)
 if(from.pull==='front')flap=flapGoal=clamp(from.f+travel,0,1)
 if(from.pull==='lid')lid=lidGoal=clamp(from.l-travel,.04,1)
 redraw();return}
 if(!selection&&!reduced&&t>.98)clasp.lateral=clamp(clasp.lateral-dx*.046,-2.6,2.6)
 vu=-dx*.007;vv=dy*.006;targetYaw+=vu;targetPitch=clamp(targetPitch+vv,selection?-1.29:.035,1.42);redraw()}
 function end(e){
 if(!pointers.delete(e.pointerId))return
 cancelHold()
 if(e.type!=='pointerup'){cancelContacts();return}
 if(pointers.size){
 // Rebase when a finger lifts so the view does not jump or register a tap.
 gesture=metrics();from=null;pinching=false
 if(!heldPan)armHold()
 return
 }
 setHeldPan(false);pinching=false
 gesture=null
 if(!from)return
 if(from.pull){
 releaseClasp()
 if(from.pull==='drawer')dt=dt>.45?1:0
 if(from.pull==='box')upperGoal=upperOpen>.5?1:0
 ui();redraw()
 }else if(!from.moved&&e.type==='pointerup'&&e.button===0){
 let k=from.tag
 if(selection==='Box'&&(k==='Box'||k==='BoxLid'))toggleBox()
 else if(selection==='Drawer'){if(smallItem(k))isolate(k)}
 else if(!selection){
 if(k==='Drawer'&&t>.98)toggleDrawer()
 else if(k==='Coffee'&&d>.4)isolate(k)
 else if(t>.93&&(k==='Box'||k==='BoxLid'))isolate('Box')
 else if(t>.93&&labels[k]&&k!=='Coffee')isolate(k)
 else if(k==='Tab'){clasp.flick();redraw()}
 else if(t>.98&&k==='Lid'){lidGoal=lidGoal>.5?.04:1;redraw()}
 else if(t>.98&&k==='Front'){if(!d&&!dt){flapGoal=flapGoal>.5?0:1;redraw()}}
 else if(k)opening(t>.98?0:1)
 }}
 from=null}
 canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=e=>{if(pointers.has(e.pointerId))end(e)}
 canvas.onwheel=e=>{
 if(!cur||moving||returning||selection&&amount<1)return
 let steps=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?480:1)
 if(e.ctrlKey||e.metaKey){e.preventDefault();changeZoom(Math.exp(-steps*.009),e.clientX,e.clientY);return}
 if(e.shiftKey||panMode||Math.abs(e.deltaX)>.1||((selection||targetZoom>1.01)&&!e.deltaMode&&Math.abs(steps)<74)){
 e.preventDefault();panBy(-e.deltaX,-steps);return}
 if(selection||targetZoom>1.01){e.preventDefault();changeZoom(Math.exp(-steps*.0028),e.clientX,e.clientY);return}
 if(to===1&&steps>0||to===0&&steps<0)return
 e.preventDefault();opening(to+clamp(steps/620,-.21,.21),false)
 targetYaw=-.52+.42*to;targetPitch=.236-.071*to
 }
 document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(app.classList.contains('showcase')){exitShowcase();return}if(!$('panel').hidden)showPanel(false);else if(selection)isolate(null);else opening(0);return}
 if(['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return
 if(e.key===' '){e.preventDefault();if(selection)isolate(null);else opening(t>.98?0:1)}
 else if(e.key==='+'||e.key==='=')changeZoom(1.19)
 else if(e.key==='-')changeZoom(1/1.19)
 else if(e.key.startsWith('Arrow')){stop();e.preventDefault();targetYaw+=e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0;targetPitch=clamp(targetPitch+(e.key==='ArrowUp'?.14:e.key==='ArrowDown'?-.14:0),.04,1.4);redraw()}
 })
 // Render the unselected pieces once into a separate, stationary return control.
 const dock=$('dock'),preview=document.createElement('canvas')
 preview.id='preview';preview.hidden=true;preview.setAttribute('aria-hidden','true')
 stage.insertBefore(preview,canvas)
 dock.onclick=()=>{if(!returning)isolate(null)}
 function centerView(){panX=panY=vu=vv=0;targetZoom=1;if(panMode)$('pan').click()}
 function toggleBox(){upperGoal=upperGoal>.5?0:1;redraw()}
 // Reserve room for the title and gesture hint below the lowered flap.
 function openFrame(w,h){
 const margin=w<721?113:92
 const usable=Math.max(.49,Math.min(w<721?.68:.75,(h-margin-65)/h))
 return {fit:usable,offset:w<721?.046:Math.min(.045,31/h)}
 }
 function dockPose(w,h,phase){
 if(!phase){if(dockKey){preview.width=preview.height=1}preview.hidden=dock.hidden=true;dockKey='';return}
 const src=cur.parts[selection],key=[selection,w,h,variant,leather,cloth,d,cur.level].join('/')
 if(dockKey!==key){
 dockKey=key
 const c=camera.clone(),pitch0=d?.592:.165,yaw0=d?-.21:-.1
 const at=new V(0,38.2-3.4*d,6+8*d)
 const vr=1/Math.tan(c.fov*PI/360),frac=openFrame(w,h).fit
 const r=Math.max((99.7+16*d)/frac,62/(w<721?.84:.825)/c.aspect)*.5*vr+7
 c.zoom=1;c.position.set(r*Math.sin(yaw0)*Math.cos(pitch0),at.y+r*Math.sin(pitch0),at.z+r*Math.cos(yaw0)*Math.cos(pitch0))
 c.near=.4;c.lookAt(at);c.setViewOffset(w,h,0,openFrame(w,h).offset*h,w,h)
 const visible=src.visible;src.visible=false
 cur.root.traverse(o=>o.layers.enable(0))
 renderer.shadowMap.needsUpdate=true;renderer.render(scene,c)
 preview.width=canvas.width;preview.height=canvas.height
 preview.getContext('2d').drawImage(canvas,0,0)
 src.visible=visible;cur.root.traverse(o=>o.layers.disable(0));src.traverse(o=>o.layers.enable(0))
 renderer.shadowMap.needsUpdate=true
 }
 dock.hidden=false;preview.hidden=false
 const box=dock.getBoundingClientRect(),bounds=stage.getBoundingClientRect()
 const scale=Math.min(box.height/(h*.94),box.width/(Math.min(w*.85,h*.51)))
 const s=1+(scale-1)*phase
 const x=box.left+box.width*.5-bounds.left-w*.5,y=box.top+box.height*.5-bounds.top-h*.5-(w<721?.015:.042)*h*scale
 preview.style.transform='translate('+x*phase+'px,'+y*phase+'px) scale('+s+')'
 preview.style.zIndex=phase>.98?'1':'0'
 dock.style.opacity=smooth((phase-.8)*5)
 dock.style.pointerEvents=phase<.95?'none':'auto'
 }
 function render(now){
 frame=0;if(!cur||!alive)return
 let delta=Math.min(.048,(now-last)/1000||.017);last=now
 let openBefore=t>.98,wasClosed=t<1
 advanceWelcome(delta)
 if(playing){
 let s=(now-playing)/1000
 targetYaw=-.64+.62*smooth(s/3)-.14*smooth((s-5)/3)
 targetPitch=.25-.12*smooth(s/5)+.16*smooth((s-6)/2)
 t=to=smooth((s-1.55)/4.45);d=dt=smooth((s-6.45)/1.35);targetZoom=1+.09*smooth((s-5)/2)
 if(s>8.1){stop();ui()}
 }
 let a=reduced?1:1-Math.exp(-delta*12)
 if(!pointers.size&&Math.abs(vu)+Math.abs(vv)>.001&&!playing){vu*=.79;vv*=.76;targetYaw+=vu;targetPitch=clamp(targetPitch+vv,selection?-1.29:.035,1.42)}
 function move(v,goal,step){return v+clamp(goal-v,-step,step)}
 lid=move(lid,lidGoal,reduced?1:delta*1.82);flap=move(flap,(d||drawerPeek)?1:flapGoal,reduced?1:delta*1.85)
 upperOpen=move(upperOpen,upperGoal,reduced?1:delta*1.38)
 if(!playing){if((t===1&&flap===1)||dt===0)d=move(d,dt,reduced?1:delta*1.63);if(d===0||to>=t)t=move(t,to,reduced?1:delta*.49)}
 hintDrawer(delta,wasClosed&&t===1)
 if(openBefore!==(t>.98))ui()
 if(Math.abs(targetYaw-yaw)>PI)yaw+=Math.round((targetYaw-yaw)/(2*PI))*2*PI; yaw+=(targetYaw-yaw)*a;pitch+=(targetPitch-pitch)*a;zoom+=(targetZoom-zoom)*a
 const {world,u,shift}=advance(delta)

 let w=stage.clientWidth,h=stage.clientHeight,narrow=w<721,side=app.classList.contains('withPanel')&&innerWidth<950
 let l=smooth((t-.065)/.54),f=smooth((t-.48)/.52)
 let z=f*6+8*d,cy=22+17.4*l-1.2*f-3.4*d
 let targetHeight=58.7+38*l+3*f+16*d,span=59+3*f
 const vr=1/Math.tan(camera.fov*PI/360)
 let frac=openFrame(w,h).fit
 if(side)frac=.78
 let distance=Math.max(targetHeight/frac,span/(narrow?.84:.825)/camera.aspect)*.5*vr+7

 // The poster and the closed camera share a square 186-unit projection.
 const depart=smooth(t/.38)
 const square=Math.min(.78*w,.67*h)
 distance=186+(distance-186)*depart
 let at=new V(0,cy,z)
 if(selection){
 let size=measure[selection].size,diag=Math.hypot(size.x,size.z)
 let big=Math.max(diag,size.y*1.14)
 const partFit=h<565?.608:narrow?.68:.75
 let dest=vr*.5*Math.max(big/partFit,diag/.79/camera.aspect)*1.065
 if(selection==='Coffee')dest*=.78;if(selection==='Machine')dest*=.84;if(selection==='Porsche')dest*=.816;if(smallItem(selection))dest*=.95;if(['Cup','CupBack','TeaCup','TeaBack'].includes(selection))dest*=.885
 if(selection==='Box'){
 dest*=1+.19*smooth(upperOpen)
 world.y+=2.84*smooth(upperOpen);world.z-=1.1*smooth(upperOpen)
 }
 at.lerp(world,u)
 distance+=(dest-distance)*smooth((u-.09)/.91)
 foot.scale.set(1+shift*(size.x/40-1),1+shift*(size.z/45-1),1);base.scale.set(1+shift*(diag/72-1),1+shift*(diag/72-1),1)
 }else{foot.scale.set(1,1,1);base.scale.set(1,1,1)}
 foot.position.set(-170*shift*(1-shift),-.04,1+81*shift)
 base.position.set(11*(1-shift)+4,-.055,-7+86*shift)
 key.target.position.set(0,0,82*shift);key.position.set(-52,106,84+82*shift)
  let r=distance;camera.zoom=zoom*((square/h)*(1-depart)+depart)
 camera.position.set(at.x+r*Math.sin(yaw)*Math.cos(pitch),at.y+r*Math.sin(pitch),at.z+r*Math.cos(yaw)*Math.cos(pitch))
 camera.near=Math.max(.15,r*.095);camera.lookAt(at)
 camera.setViewOffset(w,h,-panX*w+square*.039*(1-depart),square*.045*(1-depart)+((side?-.027:openFrame(w,h).offset)*depart-panY)*h,w,h)
 app.classList.toggle('zooming',Math.abs(targetZoom-1)>.035)
 const phase=selection&&amount>=.31?.001+.999*smooth((amount-.31)/.58):0
 dockPose(w,h,phase)
 let stamp=[clasp.angle,clasp.swing,t,d,lidPeek,drawerPeek,upperOpen,lid,flap,selection,amount,swap,variant,cur.level].join(':')
 if(stamp!==render.stamp){renderer.shadowMap.needsUpdate=true;render.stamp=stamp}
 renderer.render(scene,camera)
 $('poster').hidden=true;app.classList.add('ready')
 dirty=false
 if(clasp.active||welcome||lidPeek>0||drawerTime>=0||drawerPeek>0||upperOpen!==upperGoal||lid!==lidGoal||flap!==flapGoal||playing||moving||returning||selection&&amount<1||t!==to||d!==dt||Math.abs(targetZoom-zoom)+Math.abs(targetPitch-pitch)+Math.abs(targetYaw-yaw)>.0004||Math.abs(vu)+Math.abs(vv)>.001&&!pointers.size)redraw()
 }
 document.addEventListener('visibilitychange',()=>{alive=!document.hidden;if(alive){last=performance.now();redraw()}})
 canvas.onwebglcontextrestored=()=>location.reload()
 items();ui()
}
