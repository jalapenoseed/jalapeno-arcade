import {trackPoint} from './scenery.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.s-b.s,a.l-b.l);
const teamOf=p=>p.id<5?0:1;
const signOf=p=>p.id<5?1:-1;
const wings=[0,0,-1,1,0];
const lines=[-52,-19,3,5,23];
const pitch=(s,l)=>trackPoint(8.8+s,.12+l);
export const golfPin={x:1.2,z:-64.2};
export const fieldVisits={
 soccer:{x:-198.2,z:-59.4},
 golf:{x:28.5,z:-49.6}
};
export function createFieldPlay(floor){
 let time=0,seed=20821;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const players=Array.from({length:10},(_,id)=>{
  const slot=id%5,sign=id<5?1:-1,s=lines[slot]*sign,l=wings[slot]*15*sign+(slot===1?-4:slot===4?4:0)*sign;
  const [x,z]=pitch(s,l);
  return {type:'athlete',sport:'soccer',id,slot,keeper:slot===0,team:id<5?'coral':'blue',
   s,l,x,z,y:floor(x,z),ht:1.9,yaw:0,stride:id*.9,speed:0,kick:0};
 });
 const ball={type:'fieldBall',sport:'soccer',r:.137,ht:.3,x:0,y:0,z:0,s:0,l:0,spin:0};
 let owner=players[2],route=null,decision=.9,passBack=-1,passCount=0;
 const stats={passes:0,shots:0,goals:0,saves:0,tackles:0,chips:0};
 function possess(p){
  owner=p;route=null;decision=p.keeper?.62:1.35+random()*1.25;
 }
 function kickAt(p,target,kind){
  const s=ball.s,l=ball.l,span=Math.hypot(target.s-s,target.l-l);
  const duration=Math.max(.35,span/(kind==='shot'?22:15.8));
  route={s,l,endS:target.s,endL:target.l,kind,receiver:target.player,
   age:0,duration,arc:kind==='shot'?.8+random()*.68:.14+span*.019};
  p.kick=1;owner=null;passBack=p.id;
  if(kind==='shot'){stats.shots++;passCount=0}else{stats.passes++;passCount++}
 }
 function decide(){
  const p=owner,dir=signOf(p),u=p.s*dir;
  if(u>33&&!p.keeper){kickAt(p,{s:dir*55.35,l:(random()-.5)*6.4},'shot');return}
  const teammates=players.filter(q=>teamOf(q)===teamOf(p)&&q!==p&&!q.keeper);
  const opponents=players.filter(q=>teamOf(q)!==teamOf(p));
  let best=null,bestScore=-Infinity;
  for(const q of teammates){
   const d=distance(q,p),space=Math.min(...opponents.map(o=>distance(q,o)));
   const score=(q.s-p.s)*dir*.85+Math.min(space,14)*.75-Math.abs(d-18)*.38+(q.id===passBack?-8:0)+random()*5;
   if(score>bestScore){best=q;bestScore=score}
  }
  if(!p.keeper&&u>21&&best.s*dir<u+2){decision=1.45;return}
  kickAt(p,{s:clamp(best.s+dir*(2.5+random()*2),-48,48),l:best.l,player:best},'pass');
 }
 function soccer(dt){
  const attack=owner?teamOf(owner):(passBack<5?0:1);
  const movingPass=route?.kind==='pass';
  const defending=players.filter(p=>teamOf(p)!==attack&&!p.keeper);
  const presser=defending.reduce((a,b)=>distance(a,ball)<distance(b,ball)?a:b);
  for(const p of players){
   const dir=signOf(p),u=dir*ball.s,onBall=owner===p;
   let s,l,pace=4.5;
   if(movingPass&&route.receiver===p){
    s=route.endS;l=route.endL;pace=6.5;
   }else if(p.keeper){
    s=dir*(-51+clamp((10-u)*.04,0,2));l=clamp(ball.l*.19,-2.85,2.85);pace=3.2;
    if(route?.kind==='shot'&&teamOf(p)!==attack){s=-dir*52.6;l=route.endL;pace=3.9}
   }else if(onBall){
    s=p.s+dir*6;l=clamp(p.l*.76+Math.sin(time*.32+p.id)*2.2,-20,20);pace=4.3;
   }else if(teamOf(p)!==attack&&p===presser){
    s=ball.s+dir*.8;l=ball.l;pace=5.6;
   }else{
    const offensive=teamOf(p)===attack;
    const shift=offensive?[0,-11,7,12,20][p.slot]:[0,-10,-2,4,11][p.slot];
    s=dir*clamp(u*(offensive?.79:.70)+shift+Math.sin(time*.27+p.id)*2,-43,47);
    l=wings[p.slot]*(offensive?14:10)*dir+ball.l*(offensive?.12:.31)+Math.sin(time*.37+p.id*2.1)*2.4;
   }
   s=clamp(s,-53.6,53.6);l=clamp(l,-23.2,23.2);
   const ds=s-p.s,dl=l-p.l,d=Math.hypot(ds,dl),step=Math.min(d,pace*dt);
   const lastX=p.x,lastZ=p.z;
   if(d>.04){p.s+=ds/d*step;p.l+=dl/d*step}
   [p.x,p.z]=pitch(p.s,p.l);p.y=floor(p.x,p.z);
   const dx=p.x-lastX,dz=p.z-lastZ,speed=Math.hypot(dx,dz)/dt;
   if(speed>.4)p.yaw=Math.atan2(dx,dz);
   else if(!onBall)p.yaw=Math.atan2(ball.x-p.x,ball.z-p.z);
   p.speed=speed;p.stride+=speed*dt*3.8;p.kick=Math.max(0,p.kick-dt*2.9);
  }
  let altitude=0;
  if(route){
   const r=route;r.age+=dt;const f=clamp(r.age/r.duration,0,1);
   ball.s=r.s+(r.endS-r.s)*f;ball.l=r.l+(r.endL-r.l)*f;
   altitude=4*r.arc*f*(1-f);
   if(r.kind==='shot'){
    const keeper=players[attack===0?5:0];
    if(distance(keeper,ball)<1.02&&altitude<1.45){stats.saves++;possess(keeper)}
    else if(f===1){stats.goals++;route={...r,kind:'net',age:0,duration:1.2,s:ball.s,l:ball.l,arc:0,receiver:keeper}}
   }else if(r.kind==='net'&&f===1){
    // The goalkeeper collects the ball at the net before distributing it.
    route={...r,kind:'collect',age:0,duration:.62,s:ball.s,l:ball.l,endS:r.receiver.s,endL:r.receiver.l,arc:.08};
   }else if(r.kind==='collect'&&f===1)possess(r.receiver);
   else if(r.kind==='pass'){
    if(r.age>.14&&f<.94&&altitude<.88&&distance(presser,ball)<.7){stats.tackles++;passCount=0;possess(presser)}
    else if(f===1&&distance(r.receiver,ball)<.85)possess(r.receiver);
   }
   ball.spin+=dt*(r.kind==='net'?0:6.8);
  }else{
   const dir=signOf(owner),touch=.42+.23*Math.abs(Math.sin(owner.stride));
   ball.s=owner.s+dir*touch;ball.l=owner.l+.12*Math.sin(owner.stride*.48);
   ball.spin+=owner.speed*dt*3.8;
   decision-=dt;
   if(!owner.keeper&&decision<.75&&passCount>1&&distance(owner,presser)<.72&&random()<1.05*dt){
    stats.tackles++;passCount=0;possess(presser);
   }else if(decision<=0)decide();
  }
  [ball.x,ball.z]=pitch(ball.s,ball.l);ball.y=floor(ball.x,ball.z)+ball.r+altitude;
 }
 // The north practice rectangle lies beyond the track and west of the diamonds.
 const golfers=[[18,-54],[23,-59],[26,-64]].map(([x,z],i)=>({
  type:'athlete',sport:'golf',id:10+i,team:['green','gold','coral'][i],x,z,y:floor(x,z),ht:2.5,
  yaw:Math.atan2(golfPin.x-x,golfPin.z-z),stride:0,speed:0,kick:0,swing:0}));
 const pile=[],flying=[],round=3.55,windup=1.84;let active=0,clock=.74,released=false;
 function contact(g){return {x:g.x+.55*Math.cos(g.yaw),z:g.z-.55*Math.sin(g.yaw)}}
 function white(x,z){return {type:'fieldBall',sport:'golf',ht:.12,r:.043,x,z,y:floor(x,z)+.043}}
 const tees=golfers.map(g=>{const p=contact(g);return white(p.x,p.z)});
 function golf(dt){
  clock+=dt;const g=golfers[active];g.swing=clamp(clock/windup,0,1);
  if(!released&&g.swing>=.55){
   released=true;stats.chips++;
   const p=contact(g),endX=golfPin.x+(random()-.5)*5,endZ=golfPin.z+(random()-.5)*4;
   const d=Math.hypot(endX-p.x,endZ-p.z),duration=1.4+d*.017,travel=.86;
   const dx=endX-p.x,dz=endZ-p.z;
   flying.push({...white(p.x,p.z),start:p,dx,dz,travel,duration,elapsed:0,apex:duration*duration*1.23});
   tees[active].hidden=true;
  }
  for(let i=flying.length-1;i>=0;i--){
   const b=flying[i];b.elapsed+=dt;const f=b.elapsed/b.duration;
   let progress,h;
   if(f<1){progress=b.travel*f;h=b.apex*4*f*(1-f)}
   else if(f<1.22){const q=(f-1)/.22;progress=b.travel+.085*q;h=b.apex*.09*4*q*(1-q)}
   else {const q=clamp((f-1.22)/.42,0,1);progress=.945+.055*(1-(1-q)**2);h=0}
   b.x=b.start.x+b.dx*progress;b.z=b.start.z+b.dz*progress;
   b.y=floor(b.x,b.z)+b.r+h;
   if(f>=1.64){pile.push(b);if(pile.length>12)pile.shift();flying.splice(i,1)}
  }
  if(clock>=round){g.swing=0;tees[active].hidden=false;active=(active+1)%3;clock-=round;released=false}
 }
 soccer(1/60);
 return {actors:[...players,...golfers],soccerBall:ball,golfers,stats,
  get golfBalls(){return [...tees.filter(b=>!b.hidden),...pile,...flying]},
  step(dt){for(let left=Math.min(dt,1);left>1e-8;){const h=Math.min(1/30,left);left-=h;time+=h;soccer(h);golf(h)}},
  get time(){return time},
  get golfFocus(){return golfers[active]}
 };
}
