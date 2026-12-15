// Vector redraw from Fanan's profile. Render the same artwork on a foil stamp and sleeve.
import fs from 'node:fs'
import sharp from 'sharp'
const artwork=name=>fs.readFileSync('brand/Fanan-'+name+'.svg','utf8').replace('#161310','currentColor').replace('<svg ','<symbol id="'+name+'" ').replace('</svg>','</symbol>')
const defs=artwork('icon')+artwork('wordmark')
function draw(w,h,shape){
 return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" color="#f5ca84"><defs>${defs}</defs>${shape}</svg>`.replaceAll(' href=',' xlink:href=')),{density:216}).resize(w,h)
}
const mark=(x,y,h)=>`<use href="#icon" x="${x}" y="${y}" width="${h*340/393}" height="${h}"/>`
await draw(256,256,mark(36,22,212)).png().toFile('maps/monogram.png')
await draw(1024,152,`<defs><pattern id="mesh" patternUnits="userSpaceOnUse" width="32" height="32"><path d="M0 0l32 32M32 0L0 32" stroke="#efbc75" stroke-width="1.8" opacity=".85"/></pattern></defs>
<path d="M2 2H1022V150H2Z" stroke="currentColor" stroke-width="4" fill="none"/>
<path d="M3 4H300L350 76L300 148H3ZM1021 4H724L674 76L724 148H1021Z" fill="url(#mesh)" stroke="currentColor" stroke-width="2"/>
<use href="#wordmark" x="374" y="34" width="276" height="83"/>`).png().toFile('maps/foiltype.png')
let motif=''
for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
 const x=192+i*46+(j%2)*23,y=192+j*39
 if(Math.hypot(x-192,y-192)<145)motif+=mark(x-10,y-12,24)
}
const data=await draw(384,384,`<rect width="384" height="384" fill="#cecece"/><circle cx="192" cy="192" r="175" fill="#e5e4e2"/><g color="#5b5856">${motif}</g>`).removeAlpha().raw().toBuffer()
let seed=327
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5
for(let x=0;x<384;x++){
 const scratch=rand()*10
 for(let y=0;y<384;y++){
 const grain=scratch+rand()*20+Math.sin((x+y)*1.56)*3
 for(let k=0;k<3;k++){const index=(y*384+x)*3+k;data[index]=Math.max(0,Math.min(255,data[index]+grain))}
 }}
await sharp(data,{raw:{width:384,height:384,channels:3}}).jpeg({quality:91}).toFile('maps/seal.jpg')
