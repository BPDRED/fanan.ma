import {build} from 'esbuild'
import fs from 'node:fs'
import zlib from 'node:zlib'
let output=process.argv[2]||'../docs'
fs.mkdirSync(output,{recursive:true})
function dataURL(f){return 'data:image/'+(f.endsWith('.webp')?'webp':f.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(f).toString('base64')}
let maps={}
for(let f of fs.readdirSync('maps'))if(!['crest.png','lining.jpg'].includes(f))maps[f.split('.')[0]]=dataURL('maps/'+f)
fs.writeFileSync('embedded.json',JSON.stringify(maps))
let js=(await build({entryPoints:['viewer.mjs'],bundle:true,write:false,format:'iife',target:'es2020',minify:true,legalComments:'inline'})).outputFiles[0].text
const brand=id=>'data:image/svg+xml;base64,'+fs.readFileSync('brand/Fanan-'+id+'.svg').toString('base64')
let html=fs.readFileSync('ui.html','utf8').replaceAll('FANAN_ICON',brand('icon')).replace('FANAN_WORD',brand('wordmark')).replace('POSTER_DATA',dataURL('start.webp')).replace('APP_BUNDLE',()=>js.replaceAll('</script','<\\/script'))
const car=fs.readFileSync('Carrera.bin')
fs.writeFileSync(output+'/index.html',html.replace('CAR_DATA',''))
fs.writeFileSync(output+'/Carrera.bin',car)
fs.writeFileSync(output+'/../Open-3D.html',html.replace('CAR_DATA','<script id="meshblob" type="application/octet-stream">'+car.toString('base64')+'</script>'))
console.log('HTML bytes',Buffer.byteLength(html),'gzip',zlib.gzipSync(html).length)
