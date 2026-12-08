// Plane motion is integrated in air-relative coordinates. Wind advects it over
// the surveyed terrain. Every throw, including fast-forwarded CPU turns, uses
// these fixed steps and the same first-contact test.
export const players=[
 {name:'You',color:'#e88b38'},
 {name:'Maya',color:'#c25f55'},
 {name:'Jules',color:'#4eb3af'},
 {name:'Ben',color:'#e9be4e'}
];
const rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function breeze(round,rng=Math.random){
 return {cross:(rng()<.5?-1:1)*(.65+rng()*1.22),tail:.1+rng()*1.05,phase:rng()*6.28+round};
}
export function cpuThrow(i,wind,rng=Math.random){
 const noise=()=>rng()-.5;
 return {fold:i===1?'glider':i===2?'dart':rng()<.55?'dart':'glider',
  pitch:[0,12,21,15][i]+noise()*12,
  aim:-wind.cross*(1.9+i*.4)+noise()*(8+i*2),
  power:clamp([0,.73,.81,.86][i]+noise()*.22,.54,.99)};
}
export function releaseFlight(origin,courseYaw,settings,wind){
 const dart=settings.fold==='dart',power=clamp(settings.power,0,1);
 const yaw=courseYaw-settings.aim*rad;
 return {...origin,origin:{...origin},yaw,courseYaw,wind,fold:settings.fold,
  pitch:settings.pitch*rad,bank:0,speed:(dart?7.1:7.0)+power*(dart?13.4:7.6),
  elapsed:0,distance:0,landed:false,stalled:false};
}
export function stepFlight(f,dt,floor,roofAt){
 if(f.landed)return;
 const glider=f.fold==='glider',trim=glider?6.15:8.05,w=f.wind;
 const gust=Math.sin(f.elapsed*1.52+w.phase)*.23+Math.sin(f.elapsed*2.9+w.phase)*.09;
 const targetBank=clamp((w.cross*.049+gust*.18)*(glider?1.6:1)+Math.sin(f.elapsed*2.35+w.phase)*.028,-.29,.29);
 f.bank+=(targetBank-f.bank)*(1-Math.exp(-dt*2));
 const stall=clamp((trim*.89-f.speed)/(trim*.28),0,1);
 f.stalled||=stall>.35;
 const lift=clamp((f.speed/trim)**2,.20,1.24)*(1-.48*stall)*Math.cos(f.bank);
 f.pitch+=dt*((lift-Math.cos(f.pitch))*8.9/Math.max(3.4,f.speed)-1.28*(f.pitch+(glider?.17:.24))-.92*stall);
 f.pitch=clamp(f.pitch,-1.05,.76);
 const drag=(glider?.0118:.0076)*f.speed**2+(glider?1.20:1.39)+.65*stall;
 f.speed=clamp(f.speed+dt*(-8.9*Math.sin(f.pitch)-drag),2.4,19);
 f.yaw-=dt*Math.tan(f.bank)*4.7/Math.max(4,f.speed);
 const lateral=w.cross+gust,windX=Math.sin(f.courseYaw)*w.tail-Math.cos(f.courseYaw)*lateral;
 const windZ=Math.cos(f.courseYaw)*w.tail+Math.sin(f.courseYaw)*lateral;
 const h=f.speed*Math.cos(f.pitch),old={x:f.x,y:f.y,z:f.z};
 f.x+=(Math.sin(f.yaw)*h+windX)*dt;f.z+=(Math.cos(f.yaw)*h+windZ)*dt;
 f.y+=(Math.sin(f.pitch)*f.speed+(glider?.14:.10)*gust)*dt;f.elapsed+=dt;
 const surface=(x,z)=>Math.max(floor(x,z),roofAt?.(x,z)??-Infinity)+.044;
 const ground=surface(f.x,f.z);
 if(f.y<=ground){
  const prev=old.y-surface(old.x,old.z),a=clamp(prev/(prev+ground-f.y||1),0,1);
  f.x=old.x+(f.x-old.x)*a;f.z=old.z+(f.z-old.z)*a;f.y=surface(f.x,f.z);
  f.landed=true;f.pitch=-.025;f.bank*=.22;
 }
 f.distance=Math.hypot(f.x-f.origin.x,f.z-f.origin.z);
}
export function makeMeet(rng=Math.random){
 const winds=[breeze(0,rng),breeze(1,rng)],scores=players.map(()=>[]);
 let turnIndex=0,recorded=false;
 return {scores,get who(){return turnIndex%4},get round(){return Math.floor(turnIndex/4)},get wind(){return winds[Math.floor(turnIndex/4)]},
  record(distance){if(recorded||!Number.isFinite(distance))return;scores[this.who].push(Math.round(distance*3.28084*10)/10);recorded=true},
  advance(){if(!recorded||turnIndex===7)return false;turnIndex++;recorded=false;return true},
  standings(){return players.map((player,i)=>({i,name:player.name,color:player.color,best:scores[i].length?Math.max(...scores[i]):null})).sort((a,b)=>(b.best??-1)-(a.best??-1)||a.i-b.i)}
 };
}
