// Repeatable microsurface maps. Heights and polishing haze share the same local UV coordinates.
import sharp from 'sharp'
const n=512
let seed=54371
const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
function noise(w,h){
 const table=Float32Array.from({length:w*h},()=>random()*2-1)
 const at=(i,j)=>table[(i%w)+(j%h)*w]
 return (x,y)=>{
 const u=x*w/n,v=y*h/n,i=Math.floor(u),j=Math.floor(v)
 return mix(mix(at(i,j),at(i+1,j),u-i),mix(at(i,j+1),at(i+1,j+1),u-i),v-j)
 }}
const byte=x=>Math.max(0,Math.min(255,Math.round(x)))
for(const metal of [true,false]){
 const broad=noise(7,5),soft=noise(18,16),fine=noise(78,61),lines=noise(7,512),swirl=noise(9,12)
 const heights=new Float32Array(n*n),normal=Buffer.alloc(n*n*3),rough=Buffer.alloc(n*n*3)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const i=x+y*n,a=broad(x,y),b=soft(x,y),c=fine(x,y),l=lines(x,y),s=swirl(x,y)
 heights[i]=metal?l*3+c*.55+a*16+s*4:b*4+c*.2+a*42+s*13
 const haze=metal?184+22*a+14*b+10*c+32*l:171+37*a+19*b+10*c+6*s
 rough.set([255,byte(haze),255],i*3)
 }
 for(let k=0;k<(metal?127:37);k++){
 const x0=random()*n,y0=random()*n,len=5+random()*random()*68,angle=metal?.18*(random()-.5):random()*Math.PI
 for(let j=0;j<len;j++){
 const x=Math.round(x0+Math.cos(angle)*j+n)%n,y=Math.round(y0+Math.sin(angle)*j+.0007*j*j+n)%n,i=x+n*y
 heights[i]+=Math.sin(Math.PI*j/len)*14;rough[i*3+1]=byte(rough[i*3+1]+53)
 }}
 const h=(x,y)=>heights[(x+n)%n+n*((y+n)%n)]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const a=(h(x-1,y)-h(x+1,y))*5,b=(h(x,y+1)-h(x,y-1))*5,q=127/Math.hypot(a,b,127)
 normal.set([byte(128+q*a),byte(128+q*b),byte(128+q*127)],3*(x+n*y))
 }
 const id=metal?'brush':'polish'
 for(const [data,tag] of [[normal,'n'],[rough,'r']])await sharp(data,{raw:{width:n,height:n,channels:3}}).jpeg({quality:82,chromaSubsampling:'4:4:4'}).toFile('maps/'+id+'-'+tag+'.jpg')
}
