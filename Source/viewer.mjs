import * as T from 'three'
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
 reset:'M3 10a9 9 0 1 1 2.4 8 M3 4v6h6',
 play:'M7 4l13 8-13 8z',pause:'M8 5v14m8-14v14',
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
 new ResizeObserver(updateSize).observe(stage);updateSize()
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
 let tex=await loader.loadAsync(s);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;if(name!=='pepita'&&name!=='glaze'&&!name.endsWith('-n'))tex.colorSpace=T.SRGBColorSpace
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
 vec3 lit=mix(dyeBase,outgoingLight,(1.-.61*upward)*${trim?'.38':'.735'});
 outgoingLight=lit+max(deltaLux-vec3(.27),vec3(0.))*.095;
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
 function resetFeedback(){
 ++epoch;premium=false;manual=false;qualityReady=false
 $('busy').hidden=true;$('stage').setAttribute('aria-busy','false')
 $('bestLabel').textContent='Best quality';$('best').classList.remove('loading');$('best').setAttribute('aria-pressed','false')
 }
 function finishQuality(){
 if(!premium||!cur||cur.level!==2)return
 const token=++epoch
 updateSize();redraw()
 requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{
 if(token!==epoch||!premium||cur?.level!==2)return
 manual=false;qualityReady=true
 $('busy').hidden=true;$('stage').setAttribute('aria-busy','false')
 $('best').classList.remove('loading');$('best').setAttribute('aria-pressed','true');$('bestLabel').textContent='Best quality ✓'
 $('status').textContent='A · Studio lighting and supersampling'
 },Math.max(0,(manual&&!reduced?1240:0)-(performance.now()-qualityStart)))))
 }
 function refine(show){
 if(show&&manual)return
 if(!show&&(want!==-1||qualityReady||manual||!versions[2]))return
 premium=true;manual=show;qualityStart=performance.now()
 if(show){$('quality').value='2';want=2;$('busy').hidden=false;$('stage').setAttribute('aria-busy','true')}
 $('best').classList.add('loading');$('bestLabel').textContent='Refining…'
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
 let binary=level===2?await binaryReady:null
 if(worker)worker.postMessage({level,binary})
 else setTimeout(()=>receive(buildGeometry(level,binary)[0]),10)}
 function choose(){
 let v=versions[want]||versions.filter(Boolean).at(-1)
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
 if(premium)finishQuality()
 else if(want===-1)setTimeout(()=>refine(false),950)
 }
 updateSize();redraw()
 }
 async function receive(data){
 await mapsReady
 let {level}=data;versions[level]=unpack(data);if(level===1&&!premium&&want===-1&&!versions[2])$('best').classList.add('loading');if(level===2){for(let low of versions.slice(0,2))if(low)low.parts.Porsche.add(...versions[2].parts.Porsche.children.filter(x=>!x.userData.ao).map(x=>x.clone()));if(cur&&cur.level!==2){let model=versions[2].parts.Porsche.clone();model.children.filter(x=>x.userData.ao).forEach(x=>x.removeFromParent());let b=new T.Box3().setFromObject(model,true);if(!b.isEmpty())measure.Porsche={center:b.getCenter(new V()).sub(versions[2].parts.Porsche.position),size:b.getSize(new V())}}if(nextSet&&!selection&&!moving){let n=nextSet;nextSet=null;changeSet(n)}}
 choose()
 if(level<2)setTimeout(()=>ask(level+1),level===0?130:330)
 if(versions[0]&&versions[1]&&versions[2]){worker?.terminate();worker=null}
 }
 function fallback(){worker?.terminate();worker=null;let pending=[...building];building.clear();pending.forEach(ask)}
 try{let url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));worker=new Worker(url);URL.revokeObjectURL(url);worker.onmessage=e=>receive(e.data);worker.onerror=fallback}catch{worker=null}
 ask(0)
 function configure(){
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
 if(!cur||moving)return
 stop()
 if(name&&!(order().includes(name)||['CupBack','TeaBack'].includes(name)))return
 if(selection){
 nextPiece=name;returning=true;targetYaw=-.12;targetPitch=.165;targetZoom=1
 vu=vv=0
 }else if(name){
 opening(1);selection=name;returning=false;amount=0
 if(inDrawer(name))dt=1
 vu=vv=0
 }
 ui();redraw()
 }
 function changeSet(name){
 if(!cur)return
 if(name==='Porsche'&&!versions[2]){nextSet=name;ask(2);return}
 if(selection){nextSet=name;isolate(null);return}
 if(moving){nextSet=name;return}
 opening(1)
 if(name!==variant){swap=0;moving=name;items()}
 }
 function advance(delta){
 const p=cur.parts
 cur.root.position.set(0,0,0)
 for(const [k,v] of Object.entries(basePositions))p[k].position.copy(v)
 pose(p,t,d)
 for(let k of sets)p[k].visible=k===variant
 if(moving){
 if(t===1)swap=Math.min(1,swap+(reduced?1:delta*.48))
 let exiting=swap<.5,who=exiting?variant:moving,u=exiting?swap*2:(1-swap)*2
 for(let k of sets)p[k].visible=k===who
 let g=p[who]
 g.position.y+=.36*smooth(7*u)
 g.position.z+=46*smooth(u/.69)
 g.position.x-=129*smooth((u-.46)/.54)
 if(swap===1){variant=moving;moving=null;items();if(nextSet){let n=nextSet;nextSet=null;changeSet(n)}}
 }
 let world=new V(),u=0,shift=0
 p.Fuoco.position.y=0;p.Fuoco.position.z=-.332;p.Terra.position.z=-5.285;p.Pods.position.z=24.372
 if(selection){
 const item=p[selection],metric=measure[selection]
 const needsD=inDrawer(selection)
 item.traverse(n=>{if(n.userData.ao)n.visible=amount<.03});let allowed=t===1&&(!needsD||d===1)&&!moving
 if(returning){
 if(Math.abs(yaw-targetYaw)<.13&&Math.abs(pitch-targetPitch)<.09&&Math.abs(zoom-1)<.1)amount=Math.max(0,amount-(reduced?1:delta*.77))
 }else if(allowed){
 amount=Math.min(1,amount+(reduced?1:delta*.724))
 if(amount>.74&&amount<1&&!returning){targetYaw=selection==='Porsche'?-.695:selection==='Pods'?-.32:selection==='Coffee'?-.14:['TeaCup','TeaBack'].includes(selection)?0:-.51;targetPitch=needsD?selection==='Drawer'?.55:selection==='Coffee'?.212:.309:.278}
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
 cur.root.position.x=-170*shift
 item.position.x+=170*shift+dx;item.position.y+=dy;item.position.z+=dz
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
 const soloItem=selection&&shift===1?p[selection]:null
 if(cur.isolated!==soloItem){
 cur.root.traverse(o=>o.layers.enable(0))
 if(soloItem){cur.root.traverse(o=>o.layers.disable(0));soloItem.traverse(o=>o.layers.enable(0))}
 cur.isolated=soloItem
 }
 return {world,u,shift}
 }
 function home(name){targetYaw=name==='Porsche'?-.74:name?-.6:t>.2?-.15:-.52;targetPitch=name==='Drawer'||name==='Coffee'?.58:name?.255:t>.2?.147:.236;targetZoom=1;vu=vv=0;redraw()}
 function stop(){playing=0;$('play').innerHTML=ico('play');$('play').setAttribute('aria-label','Play presentation');$('play').title='Play presentation'}
 function opening(value,center=true){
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
 $('openText').textContent=inspect?'Return to chest':to>.5?'Close chest':'Open chest'
 $('progress').hidden=inspect;$('drawerButton').hidden=inspect||t<.98
 $('drawerButton').textContent=dt?'Shut drawer':'Drawer'
 app.classList.toggle('open',t>.98&&!inspect)
 $('tip').innerHTML=ico('orbit')+(inspect?'Drag to rotate &nbsp; · &nbsp; Pinch to zoom':t>.95?'Select a piece to inspect':matchMedia('(pointer:coarse)').matches?'Drag to rotate &nbsp; · &nbsp; Pinch to zoom':'Drag to rotate &nbsp; · &nbsp; Scroll to open')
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
 $('quality').onchange=()=>{resetFeedback();want=Number($('quality').value);choose();updateSize()
 if(cur)$('status').textContent=resultNames[cur.level]+' detail active'
 if(want===-1&&cur?.level===2)refine(false)}
 $('shade').onclick=()=>{shadows=!shadows;$('shade').setAttribute('aria-pressed',shadows)
 foot.visible=shadows;redraw()}
 $('reset').onclick=()=>{stop();if(selection){resetPending=true;isolate(null);return}opening(0);home(null);targetYaw=-.52;targetPitch=.236}
 $('openButton').onclick=()=>{if(!cur||moving)return;if(selection)isolate(null);else opening(to>.5?0:1)}
 $('drawerButton').onclick=()=>{stop();dt=1-dt;targetPitch=dt?.592:.165;targetYaw=dt?-.21:-.1;targetZoom=1;ui();redraw()}
 $('progress').oninput=e=>{stop();if(moving)return;t=to=Number(e.target.value)/1000;dt=d=0;targetPitch=.236-.078*t;targetYaw=-.52+.45*t;ui();redraw()}
 $('play').onclick=()=>{if(!cur||moving)return;if(playing){stop();ui();return}if(selection){resetPending=true;isolate(null);return}
 if(t>.001||moving){opening(0);return}
 t=to=d=dt=0;vu=vv=0;playing=performance.now();$('play').innerHTML=ico('pause');$('play').setAttribute('aria-label','Pause presentation');$('play').title='Pause presentation';ui();redraw()}
 $('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(app.requestFullscreen)await app.requestFullscreen();else throw 0}catch{app.classList.toggle('showcase');if(app.classList.contains('showcase')){let restore=document.createElement('button');restore.className='icon';restore.innerHTML=ico('x');restore.style.cssText='position:absolute;top:12px;right:12px';app.append(restore);restore.onclick=()=>{restore.remove();app.classList.remove('showcase')}}}}
 const changeZoom=s=>{stop();targetZoom=clamp(targetZoom*s,.64,3.6);redraw()}
 $('plus').onclick=()=>changeZoom(1.23);$('minus').onclick=()=>changeZoom(1/1.23)
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 function hit(e){
 const rect=canvas.getBoundingClientRect()
 pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
 ray.setFromCamera(pointer,camera)
 let hits=ray.intersectObject(cur.root,true)
 for(let h of hits){let o=h.object,tag=null,visible=true
 while(o){if(!o.visible)visible=false;if(o.name==='Stock')tag='Pods';if(!tag&&(labels[o.name]||['Lid','Front','Tab','Cabinet'].includes(o.name)))tag=o.name;o=o.parent}
 if(visible&&tag)return tag}}
 let pointers=new Map(),from=null,pinch=0
 function sep(){let [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{
 if(!cur||returning||moving||selection&&amount<1)return
 if(!$('panel').hidden&&innerWidth<950){showPanel(false);return}
 stop();ui();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 vu=vv=0
 if(pointers.size===2){pinch=sep();from=null}
 else from={x:e.clientX,y:e.clientY,t:performance.now(),tag:selection&&selection!=='Drawer'?null:hit(e),moved:false,d}}
 canvas.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p)return
 let dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY
 if(pointers.size===2){let r=sep();if(pinch)changeZoom(r/pinch);pinch=r;return}
 if(!from)return
 let tx=e.clientX-from.x,ty=e.clientY-from.y
 if(!from.moved&&Math.hypot(tx,ty)<4)return
 if(!from.moved){from.moved=true;from.pull=from.tag==='Drawer'&&t>.98&&Math.abs(ty)>Math.abs(tx)}
 if(from.pull){d=dt=clamp(from.d+ty/120,0,1);redraw();return}
 vu=-dx*.007;vv=dy*.006;targetYaw+=vu;targetPitch=clamp(targetPitch+vv,selection?-1.29:.035,1.42);redraw()}
 function end(e){
 pointers.delete(e.pointerId);if(!from)return
 if(from.pull){dt=d>.45?1:0;ui();redraw()}
 else if(!from.moved&&e.type==='pointerup'&&(!selection||selection==='Drawer')){
 let k=from.tag
 if(selection==='Drawer'){if(smallItem(k))isolate(k)}
 else if(k==='Drawer')$('drawerButton').click()
 else if(k==='Coffee'&&d>.4)isolate(k)
 else if(t>.93&&labels[k]&&k!=='Coffee')isolate(k)
 else if(k)opening(to>.5?0:1)}
 from=null}
 canvas.onpointerup=end;canvas.onpointercancel=end
 canvas.onwheel=e=>{
 if(!cur||moving||returning||selection&&amount<1)return
 let steps=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?480:1)
 if(e.ctrlKey||e.metaKey||selection){e.preventDefault();changeZoom(Math.exp(-steps*.0028));return}
 if(to===1&&steps>0||to===0&&steps<0)return
 e.preventDefault();opening(to+clamp(steps/620,-.21,.21),false)
 targetYaw=-.52+.42*to;targetPitch=.236-.071*to
 }
 document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!$('panel').hidden)showPanel(false);else if(selection)isolate(null);else opening(0);return}
 if(['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return
 if(e.key===' '){e.preventDefault();$('openButton').click()}
 else if(e.key==='+'||e.key==='=')changeZoom(1.19)
 else if(e.key==='-')changeZoom(1/1.19)
 else if(e.key.startsWith('Arrow')){stop();e.preventDefault();targetYaw+=e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0;targetPitch=clamp(targetPitch+(e.key==='ArrowUp'?.14:e.key==='ArrowDown'?-.14:0),.04,1.4);redraw()}
 })
 function render(now){
 frame=0;if(!cur||!alive)return
 let delta=Math.min(.048,(now-last)/1000||.017);last=now
 let openBefore=t>.98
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
 if(!playing){if(t===1||dt===0)d=move(d,dt,reduced?1:delta*1.63);if(d===0||to>=t)t=move(t,to,reduced?1:delta*.49)}
 if(openBefore!==(t>.98))ui()
 if(Math.abs(targetYaw-yaw)>PI)yaw+=Math.round((targetYaw-yaw)/(2*PI))*2*PI; yaw+=(targetYaw-yaw)*a;pitch+=(targetPitch-pitch)*a;zoom+=(targetZoom-zoom)*a
 const {world,u,shift}=advance(delta)
  $('progress').value=Math.round(1000*t);$('progress').style.setProperty('--pct',100*t+'%')
 let w=stage.clientWidth,h=stage.clientHeight,narrow=w<721,side=app.classList.contains('withPanel')&&innerWidth<950
 let l=smooth((t-.065)/.54),f=smooth((t-.48)/.52)
 let z=f*6+8*d,cy=22+17.4*l-1.2*f-3.4*d
 let targetHeight=58.7+38*l+3*f+16*d,span=59+3*f
 const vr=1/Math.tan(camera.fov*PI/360)
 let frac=h<565?.72:narrow?.68:.75
 if(side)frac=.78
 let distance=Math.max(targetHeight/frac,span/(narrow?.84:.825)/camera.aspect)*.5*vr+7

 let at=new V(0,cy,z)
 if(selection){
 let size=measure[selection].size,diag=Math.hypot(size.x,size.z)
 let big=Math.max(diag,size.y*1.14)
 let dest=vr*.5*Math.max(big/frac,diag/.79/camera.aspect)*1.065
 if(selection==='Coffee')dest*=.78;if(selection==='Machine')dest*=.84;if(selection==='Porsche')dest*=.816;if(smallItem(selection))dest*=.95;if(['Cup','CupBack','TeaCup','TeaBack'].includes(selection))dest*=.885
 at.lerp(world,u)
 distance+=(dest-distance)*smooth((u-.09)/.91)
 foot.scale.set(1+shift*(size.x/40-1),1+shift*(size.z/45-1),1);base.scale.set(1+shift*(diag/72-1),1+shift*(diag/72-1),1)
 }else{foot.scale.set(1,1,1);base.scale.set(1,1,1)}
 foot.position.set(-170*shift*(1-shift),-.04,1+81*shift)
 base.position.set(11*(1-shift)+4,-.055,-7+86*shift)
 key.target.position.set(0,0,82*shift);key.position.set(-52,106,84+82*shift)
  let r=distance/zoom
 camera.position.set(at.x+r*Math.sin(yaw)*Math.cos(pitch),at.y+r*Math.sin(pitch),at.z+r*Math.cos(yaw)*Math.cos(pitch))
 camera.near=Math.max(.15,r*.095);camera.lookAt(at)
 camera.setViewOffset(w,h,0,(side?-.027:narrow&&h>565?.046:.007)*h,w,h)
 let stamp=[t,d,selection,amount,swap,variant,cur.level].join(':')
 if(stamp!==render.stamp){renderer.shadowMap.needsUpdate=true;render.stamp=stamp}
 renderer.render(scene,camera)
 $('poster').hidden=true
 dirty=false
 if(playing||moving||returning||selection&&amount<1||t!==to||d!==dt||Math.abs(targetZoom-zoom)+Math.abs(targetPitch-pitch)+Math.abs(targetYaw-yaw)>.0004||Math.abs(vu)+Math.abs(vv)>.001&&!pointers.size)redraw()
 }
 document.addEventListener('visibilitychange',()=>{alive=!document.hidden;if(alive)redraw()})
 canvas.onwebglcontextrestored=()=>location.reload()
 items();ui()
}
