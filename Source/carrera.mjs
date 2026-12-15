// Adapted from Porsche 911 Carrera 4S, Lionsharp Studios / Karol Miklas.
// CC BY-SA 4.0. See CREDITS.md for the source, changes and license.
import * as T from 'three'
import {inflateSync} from 'fflate'
export function vehicle(car,materials,compressed){
 const raw=inflateSync(compressed),end=raw.indexOf(10)
 const batches=JSON.parse(new TextDecoder().decode(raw.slice(0,end)))
 const v=new DataView(raw.buffer,raw.byteOffset);let start=end+1
 const ids={window:'Windows',plastic:'Rubber',paint:'Silver',full_black:'Interior',silver:'Rim',rubber:'Tyre','Material.001':'Red',lights:'Lens',glass:'Lens',tex_shiny:'Lamps',logo:'Badge'}
 for(let [name,n,len,stride] of batches){
 let pos=new Float32Array(n*3),norm=new Float32Array(n*3),uv=new Float32Array(n*2)
 for(let i=0;i<n;i++){
 for(let k=0;k<3;k++){pos[3*i+k]=v.getInt16(start+2*k,true)/2048;norm[3*i+k]=v.getInt8(start+6+k)/127}
 if(stride===13){uv[2*i]=v.getInt16(start+9,true)/8192;uv[2*i+1]=1-v.getInt16(start+11,true)/8192}
 else if(ids[name]==='Windows'||ids[name]==='Lens'){uv[2*i]=pos[3*i]*.178+pos[3*i+2]*.127;uv[2*i+1]=pos[3*i+1]*.24-pos[3*i+2]*.05}
 start+=stride}
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(norm,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 const Type=n>65535?Uint32Array:Uint16Array,bytes=len*Type.BYTES_PER_ELEMENT
 geo.setIndex(new T.BufferAttribute(new Type(raw.slice(start,start+bytes).buffer),1));start+=bytes
 car.add(new T.Mesh(geo,materials[ids[name]]))
 }
}
