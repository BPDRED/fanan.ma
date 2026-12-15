const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const s=fs.readFileSync(require('node:path').join(__dirname,'viewer.mjs'),'utf8')
const pieces=s.slice(s.indexOf(' const changeZoom='),s.indexOf(' const ray='))+s.slice(s.indexOf(' let pointers='),s.indexOf(' canvas.onwheel='))
function make(tag='Cabinet',touch=true){
 let time=0,id=0,clock=new Map(),events={},taps=[],targets={}
 let state={
 window:{addEventListener:(k,fn)=>events[k]=fn},document:{addEventListener:(k,fn)=>events[k]=fn},
 setTimeout(fn,ms){clock.set(++id,[time+ms,fn]);return id},clearTimeout(id){clock.delete(id)},
 canvas:{setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:390,height:844})},
 stage:{clientWidth:390,clientHeight:844},$:k=>targets[k]??={hidden:true,setAttribute(){},click(){taps.push(k)}},
 vu:0,vv:0,yaw:0,targetYaw:0,pitch:.2,targetPitch:.2,zoom:1,targetZoom:1,panX:0,panY:0,
 innerWidth:touch?390:1200,cur:true,selection:null,returning:false,moving:false,amount:0,
 reduced:false,clasp:{lateral:0,grab(x,y){this.drag=[x,y]},release(){this.dropped=true},flick(){this.tapped=true}},drawerPeek:0,d:0,t:0,to:0,dt:0,lid:1,lidGoal:1,flap:1,flapGoal:1,upperOpen:0,upperGoal:0,labels:{},stop(){},ui(){},redraw(){},
 hit:()=>tag,opening:()=>taps.push(tag),toggleBox:()=>taps.push('Box'),clamp:(v,a,b)=>Math.min(b,Math.max(a,v))
 }
 vm.runInNewContext(pieces,state)
 const send=(type,pointerId=1,x=195,y=422)=>state.canvas['onpointer'+type]({type:'pointer'+type,pointerType:touch?'touch':'mouse',pointerId,clientX:x,clientY:y,button:0})
 function tick(ms){time+=ms;for(let [key,[due,cb]] of clock)if(due<=time){clock.delete(key);cb()}}
 return {s:state,tick,events,send,taps,pan:()=>targets.panCue?.hidden===false}
}
let k=0
const test=(label,body)=>{body();console.log(++k,label)}
test('short touch still activates the chest',()=>{const {send,tick,taps,pan}=make();send('down');tick(120);send('up');tick(500);assert.equal(taps.length,1);assert(!pan())})
test('one finger hold tolerates jitter, pans and releases without a tap',()=>{
 const {send,tick,taps,pan,s}=make();send('down');tick(200);send('move',1,198,425);assert(!pan());tick(120);assert(pan());send('move',1,237,636);assert.equal(s.panX,.1);assert.equal(s.panY,.25);assert.equal(s.targetYaw,0);assert.equal(s.targetZoom,1);send('up');assert(!pan());assert(!taps.length)
 send('down');send('move',1,250,422);tick(500);assert(!pan());assert(s.targetYaw<0)
})
test('one finger hold never activates a drawer, front, lid or upper box',()=>{
 for(let tag of ['Drawer','Front','Lid','BoxLid']){
 const {send,tick,taps,s}=make(tag);s.t=1;if(tag==='BoxLid'){s.selection='Box';s.amount=1}
 send('down');tick(350);send('move',1,195,300);send('up');assert(s.panY<0);assert(!taps.length)
 assert.deepEqual([s.d,s.flap,s.lid,s.upperOpen],[0,1,1,0])
 }})
test('two finger hold locks zoom and preserves pan as one finger lifts',()=>{
 const {send,tick,pan,s,taps}=make();send('down',1,145);tick(100);send('down',2,245);tick(330);assert(pan());send('move',1,105);send('move',2,205);assert.equal(s.targetZoom,1);assert.equal(s.panX,-40/390)
 send('up',2);send('move',1,115);assert(Math.abs(s.panX+30/390)<1e-8);send('up',1);assert(!pan());assert(!taps.length)
})
test('pinch centred on model changes zoom without entering pan or tapping',()=>{
 const {send,tick,pan,s,taps}=make();send('down',1,145);send('down',2,245);send('move',1,95);send('move',2,295);tick(500);assert(!pan());assert.equal(s.targetZoom,2);assert.equal(s.panX,0);assert.equal(s.panY,0);send('up',2);send('up',1);assert(!taps.length)
})
test('cancel and blur release a pending or active hold',()=>{for(let ms of [100,350])for(let action of ['blur','cancel']){const {send,tick,pan,events,taps}=make();send('down');tick(ms);if(action==='blur')events.blur();else send('cancel');tick(500);assert(!pan());assert(!taps.length)}})
test('zoomed background drag rotates, hold pans',()=>{const {s,send,tick,pan}=make(null);s.zoom=s.targetZoom=2;send('down');send('move',1,235);tick(500);assert(s.targetYaw!==0);assert.equal(s.panX,0);send('up');send('down');tick(350);assert(pan());send('move',1,205);assert(s.panX>0)})
test('desktop mouse drag still rotates',()=>{const {s,send,tick,pan}=make('Cabinet',false);send('down');tick(500);send('move',1,260);assert(!pan());assert(s.targetYaw!==0)})
test('immediate vertical drawer drag still pulls out',()=>{const {s,send,tick,pan}=make('Drawer');s.t=1;send('down');send('move',1,195,560);tick(500);assert(!pan());send('up');assert.equal(s.dt,1)})
function intro(reduced=false){
 const module=s.slice(s.indexOf(' let untouched='),s.indexOf(' function toggleDrawer()'))
 const state={reduced,t:0,to:0,dt:0,flapGoal:1,playing:0,moving:null,selection:null,yaw:-.52,pitch:.236,document:{addEventListener(){}},redraw(){},smooth:x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}}
 vm.runInNewContext(module+';this.read=()=>({welcome,lidPeek,drawerPeek})',state)
 return state
}
test('two partial openings then one full opening and one drawer cue',()=>{
 const m=intro();m.startWelcome()
 let pulses=0,slides=0,lid=0,drawer=0
 for(let i=0;i<16*60;i++){
 const last=m.t
 m.advanceWelcome(1/60);m.hintDrawer(1/60,last<1&&m.t===1)
 const a=m.read();if(a.lidPeek>0&&!lid)pulses++;if(a.drawerPeek>0&&!drawer)slides++
 if(a.drawerPeek>0)assert.equal(m.t,1)
 lid=a.lidPeek;drawer=a.drawerPeek
 }
 assert.deepEqual([pulses,slides,lid,drawer,m.t],[2,1,0,0,1])
 m.t=m.to=0;m.startWelcome();assert(!m.read().welcome)
})
test('interaction cancels previews and reduced motion suppresses autoplay',()=>{
 const m=intro();m.startWelcome();m.advanceWelcome(2.8);assert(m.read().lidPeek>0)
 m.interruptWelcome();m.advanceWelcome(15);assert.equal(m.t,0);assert.equal(m.read().lidPeek,0)
 const r=intro(true);r.startWelcome();r.advanceWelcome(15);assert.equal(r.t,0)
})

test('a tap or drag on the clasp leaves the lid alone',()=>{
 for(const open of [0,1]){
 const {s,send,taps}=make('Tab');s.t=open
 send('down');send('up');assert(s.clasp.tapped)
 send('down');send('move',1,224,481);assert.deepEqual(s.clasp.drag,[29,59])
 send('up');assert(s.clasp.dropped);assert.equal(s.lidGoal,1)
 assert.equal(s.targetYaw,0);assert(!taps.length)
 }
})
test('a stationary hold on the clasp still pans',()=>{
 const {s,send,tick}=make('Tab');s.t=1
 send('down');tick(350);send('move',1,200,500);send('up')
 assert(s.panY>0);assert(!s.clasp.drag&&!s.clasp.tapped)
})
test('the front stays down while the drawer is in use',()=>{
 const {s,send}=make('Front');s.t=1;s.d=.26;s.dt=1
 send('down');send('move',1,195,313);send('up')
 assert.equal(s.flap,1);assert.equal(s.flapGoal,1)
})
