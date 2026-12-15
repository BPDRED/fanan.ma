// Angles are measured from vertical in the cabinet frame. The upper stop
// keeps the free end clear of the lid rim, including when it passes vertical.
export const claspStop=lift=>-.12*lift/1.637
export function restClasp(parts){
 const lift=-parts.Lid.rotation.x
 parts.Tab.rotation.set(lift+claspStop(lift),0,0)
}
export class Clasp {
 angle=0
 swing=0
 speed=0
 lateral=0
 lift=0
 held=false
 get active(){return !this.held&&(Math.abs(this.angle-claspStop(this.lift))+Math.abs(this.swing)+Math.abs(this.speed)+Math.abs(this.lateral)>.0001)}
 grab(dx,dy,side=1){
 this.held=true
 this.angle=claspStop(this.lift)-Math.min(1.3,Math.hypot(dx*.45,dy)*.014)
 this.swing=side*Math.max(-.28,Math.min(.28,dx*.004))
 this.speed=this.lateral=0
 }
 release(){this.held=false}
 flick(){this.speed=-8;this.lateral=1.4}
 step(parts,dt,reduced=false){
 const lift=-parts.Lid.rotation.x,stop=claspStop(lift)
 // A leather fold drags the strap briefly as the lid starts and stops.
 const rate=dt>0?Math.max(-5,Math.min(5,(lift-this.lift)/dt)):0
 this.lift=lift
 if(!this.held){
 if(reduced){this.angle=stop;this.swing=this.speed=this.lateral=0}
 else{
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps
 for(let i=0;i<steps;i++){
 this.speed+=(-142*Math.sin(this.angle)-6.7*this.speed-5.3*rate)*h
 this.lateral+=(-162*Math.sin(this.swing)-7.6*this.lateral)*h
 this.angle+=this.speed*h;this.swing+=this.lateral*h
 if(this.angle>=stop){
 this.angle=stop
 this.speed=this.speed>.54?-.26*this.speed:Math.min(0,this.speed)
 }
 if(this.angle<-1.45){this.angle=-1.45;this.speed=Math.max(0,this.speed)}
 }
 if(Math.abs(this.speed)<.013&&Math.abs(this.angle-stop)<.001){this.speed=0;this.angle=stop}
 if(Math.abs(this.lateral)<.012&&Math.abs(this.swing)<.001){this.lateral=this.swing=0}
 }}
 this.angle=Math.min(this.angle,stop)
 parts.Tab.rotation.set(lift+this.angle,0,this.swing)
 }
}
