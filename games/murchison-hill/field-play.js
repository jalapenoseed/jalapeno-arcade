import {trackPoint} from './scenery.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.s-b.s,a.l-b.l);
const teamOf=p=>p.id<5?0:1;
const signOf=p=>p.id<5?1:-1;
const wings=[0,0,-1,1,0];
const lines=[-52,-19,3,5,23];
const pitch=(s,l)=>trackPoint(8.8+s,.12+l);
const [pitchX,pitchZ]=pitch(0,0),[endX,endZ]=pitch(1,0),[sideX,sideZ]=pitch(0,1);
export const attackAxis={x:endX-pitchX,z:endZ-pitchZ};
function pitchCoords(x,z){
 const dx=x-pitchX,dz=z-pitchZ;
 return {s:dx*attackAxis.x+dz*attackAxis.z,l:dx*(sideX-pitchX)+dz*(sideZ-pitchZ)};
}
export function nearbySport(x,z){
 const p=pitchCoords(x,z);
 if(Math.abs(p.s)<=59&&Math.abs(p.l)<=33)return 'soccer';
 if(Math.hypot(x-21,z+59)<20||Math.hypot(x-1.2,z+64.2)<12)return 'golf';
 return '';
}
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
 const human=players[2],score=[0,0];
 let sport='',finished=false,kickoffReady=false,pressure=0,actionDelay=0,notice='',noticeTime=0,moveS=0,moveL=0;
 const say=text=>{notice=text;noticeTime=2};
 function possess(p){
  owner=p;pressure=0;route=null;decision=p.keeper?.62:1.35+random()*1.25;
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
  if(sport==='soccer'&&(finished||kickoffReady))return;
  actionDelay=Math.max(0,actionDelay-dt);
  const attack=owner?teamOf(owner):(passBack<5?0:1);
  const movingPass=route?.kind==='pass';
  const defending=players.filter(p=>teamOf(p)!==attack&&!p.keeper);
  const presser=defending.reduce((a,b)=>distance(a,ball)<distance(b,ball)?a:b);
  for(const p of players){
   const dir=signOf(p),u=dir*ball.s,onBall=owner===p;
   let s,l,pace=4.5;
   if(sport==='soccer'&&p===human){
    const mag=Math.hypot(moveS,moveL);
    s=p.s+moveS;l=p.l+moveL;pace=mag?(onBall?6.1:7.3):0;
   }else if(movingPass&&route.receiver===p){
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
   else if(!onBall&&!(sport==='soccer'&&p===human))p.yaw=Math.atan2(ball.x-p.x,ball.z-p.z);
   p.speed=speed;p.stride+=speed*dt*3.8;p.kick=Math.max(0,p.kick-dt*2.9);
  }
  let altitude=0;
  if(route){
   const r=route;r.age+=dt;const f=clamp(r.age/r.duration,0,1);
   ball.s=r.s+(r.endS-r.s)*f;ball.l=r.l+(r.endL-r.l)*f;
   altitude=4*r.arc*f*(1-f);
   if(r.kind==='shot'){
    const keeper=players[attack===0?5:0];
    if(distance(keeper,ball)<1.02&&altitude<1.45){stats.saves++;possess(keeper);if(sport==='soccer')say('Keeper saves!')}
    else if(f===1){stats.goals++;if(sport==='soccer'){score[attack]++;finished=score[attack]>=3;say(attack===0?'Coral scores!':'Blue scores!')}route={...r,kind:'net',age:0,duration:1.2,s:ball.s,l:ball.l,arc:0,receiver:keeper}}
   }else if(r.kind==='loose'&&f===1){
    possess(players.reduce((a,b)=>distance(a,ball)<distance(b,ball)?a:b));
   }else if(r.kind==='net'&&f===1){
    // The goalkeeper collects the ball at the net before distributing it.
    route={...r,kind:'collect',age:0,duration:.62,s:ball.s,l:ball.l,endS:r.receiver.s,endL:r.receiver.l,arc:.08};
   }else if(r.kind==='collect'&&f===1)possess(r.receiver);
   else if(r.kind==='pass'){
    if(r.age>.14&&f<.94&&altitude<.88&&distance(presser,ball)<.7){stats.tackles++;passCount=0;possess(presser)}
    else if(sport==='soccer'&&r.age>.18&&altitude<1&&distance(human,ball)<1.55&&passBack!==human.id)possess(human);
    else if(f===1&&distance(r.receiver,ball)<.85)possess(r.receiver);
    else if(sport==='soccer'&&f===1&&r.age>r.duration+.65)possess(players.reduce((a,b)=>distance(a,ball)<distance(b,ball)?a:b));
   }
   ball.spin+=dt*(r.kind==='net'?0:6.8);
  }else{
   const dir=signOf(owner),touch=.42+.23*Math.abs(Math.sin(owner.stride));
   if(sport==='soccer'&&owner===human){
    const dx=Math.sin(human.yaw),dz=Math.cos(human.yaw);
    ball.s=human.s+(dx*attackAxis.x+dz*attackAxis.z)*touch;
    ball.l=human.l+(dx*(sideX-pitchX)+dz*(sideZ-pitchZ))*touch;
   }else{ball.s=owner.s+dir*touch;ball.l=owner.l+.12*Math.sin(owner.stride*.48)}
   ball.spin+=owner.speed*dt*3.8;
   decision-=dt;
   if(sport==='soccer'&&owner===human){
    pressure=distance(presser,human)<1.15?pressure+dt:Math.max(0,pressure-2*dt);
    if(actionDelay===0&&pressure>.48){possess(presser);actionDelay=.75;say('Blue wins it')}
   }else if(!owner.keeper&&decision<.75&&passCount>1&&distance(owner,presser)<.72&&random()<1.05*dt){
    stats.tackles++;passCount=0;possess(presser);
   }else if(decision<=0)decide();
  }
  [ball.x,ball.z]=pitch(ball.s,ball.l);ball.y=floor(ball.x,ball.z)+ball.r+altitude;
 }
 // The north practice rectangle lies beyond the track and west of the diamonds.
 const golfers=[[18,-54],[23,-59],[26,-64]].map(([x,z],i)=>({
  type:'athlete',sport:'golf',id:10+i,team:['green','gold','coral'][i],x,z,y:floor(x,z),ht:2.5,
  yaw:Math.atan2(golfPin.x-x,golfPin.z-z),stride:0,speed:0,kick:0,swing:0}));
 const guest={...golfers[0],id:13,team:'blue',x:17,z:-60,player:true};
 guest.y=floor(guest.x,guest.z);
 const names=['Maya','Jules','Ben','You'];
 let contest=null;
 const pile=[],flying=[],round=3.55,windup=1.84;let active=0,clock=.74,released=false;
 function contact(g){return {x:g.x+.55*Math.cos(g.yaw),z:g.z-.55*Math.sin(g.yaw)}}
 function white(x,z){return {type:'fieldBall',sport:'golf',ht:.12,r:.043,x,z,y:floor(x,z)+.043}}
 const tees=golfers.map(g=>{const p=contact(g);return white(p.x,p.z)});
 function newHole(number){
  const spots=[[17,-60],[23,-50],[27,-66]],spot=spots[(number-1)%spots.length];
  guest.x=spot[0];guest.z=spot[1];guest.y=floor(...spot);guest.swing=0;
  guest.yaw=Math.atan2(golfPin.x-guest.x,golfPin.z-guest.z);
  contest={number,turn:3,phase:'aim',aim:0,yards:18,results:[],shot:null,delay:0,swing:0};
  contest.tee=white(contact(guest).x,contact(guest).z);
  for(const g of golfers)g.swing=0;
  tees.forEach(b=>b.hidden=false);
 }
 function flight(p,endX,endZ){
  const dx=endX-p.x,dz=endZ-p.z,duration=1.4+Math.hypot(dx,dz)*.017;
  const b={...white(p.x,p.z),start:p,dx,dz,travel:.86,duration,elapsed:0,apex:duration*duration*1.23};
  flying.push(b);return b;
 }
 function lineUp(angle,yards){
  if(!contest||contest.phase!=='aim')return;
  contest.aim=clamp(angle,-20,20);contest.yards=clamp(yards,8,38);
  guest.yaw=Math.atan2(golfPin.x-guest.x,golfPin.z-guest.z)-contest.aim*Math.PI/180;
  const p=contact(guest);Object.assign(contest.tee,white(p.x,p.z));
 }
 function chip(){
  if(!contest||contest.phase!=='aim')return;
  contest.phase='swing';contest.swing=0;
 }
 function contestStep(dt){
  const c=contest,g=c.turn===3?guest:golfers[c.turn];
  if(c.phase==='aim'||c.phase==='results')return;
  if(c.phase==='swing'||c.phase==='flight'){
   c.swing=Math.min(1,c.swing+dt/1.15);g.swing=c.swing;
   if(c.phase==='swing'&&c.swing>=.55){
    const p=contact(g),d=c.yards*.9144;
    const x=c.turn===3?p.x+Math.sin(g.yaw)*d:golfPin.x+(random()-.5)*5.5;
    const z=c.turn===3?p.z+Math.cos(g.yaw)*d:golfPin.z+(random()-.5)*5.5;
    c.shot=flight(p,x,z);c.phase='flight';stats.chips++;
    if(c.turn===3)c.tee.hidden=true;else tees[c.turn].hidden=true;
   }
   if(c.phase==='flight'&&!flying.includes(c.shot)){
    const b=c.shot;c.results.push({name:names[c.turn],feet:Math.hypot(b.x-golfPin.x,b.z-golfPin.z)*3.28084});
    c.phase='rest';c.delay=.8;
   }
  }else if(c.phase==='rest'&&(c.delay-=dt)<=0){
   if(c.turn===2){c.phase='results';return}
   c.turn=(c.turn+1)%4;c.swing=0;c.shot=null;c.phase='swing';
  }
 }
 function golf(dt){
  const g=golfers[active];if(!contest){clock+=dt;g.swing=clamp(clock/windup,0,1);
  if(!released&&g.swing>=.55){
   released=true;stats.chips++;
   const p=contact(g),endX=golfPin.x+(random()-.5)*5,endZ=golfPin.z+(random()-.5)*4;
   flight(p,endX,endZ);
   tees[active].hidden=true;
  }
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
  if(contest)contestStep(dt);
  else if(clock>=round){g.swing=0;tees[active].hidden=false;active=(active+1)%3;clock-=round;released=false}
 }
 function kickoff(){
  for(const p of players){
   const dir=signOf(p);p.s=lines[p.slot]*dir;p.l=wings[p.slot]*15*dir;
   [p.x,p.z]=pitch(p.s,p.l);p.y=floor(p.x,p.z);p.speed=p.kick=0;
  }
  human.s=0;human.l=0;[human.x,human.z]=pitch(0,0);human.y=floor(human.x,human.z);
  human.yaw=Math.atan2(attackAxis.x,attackAxis.z);moveS=moveL=0;
  score.fill(0);finished=false;kickoffReady=true;passCount=0;passBack=-1;actionDelay=1.2;
  ball.s=0;ball.l=0;ball.x=human.x;ball.z=human.z;ball.y=human.y+ball.r;possess(human);say('Your kickoff');
 }
 function soccerAction(shot){
  if(sport!=='soccer'||finished||(!owner&&actionDelay>0))return;
  kickoffReady=false;
  if(owner===human){
   if(shot){
    if(human.s<12){
     const endS=human.s+33,endL=human.l*.55;
     kickAt(human,{s:endS,l:endL},'shot');route.kind='loose';say('Long ball');actionDelay=.45;return;
    }
    const lateral=moveL||clamp(human.l/12,-1,1);
    kickAt(human,{s:55.35,l:clamp(lateral*2.95,-3,3)},'shot');say('Shot on goal');
   }else{
    const mates=players.filter(p=>p!==human&&p.id<5&&!p.keeper);
    const rank=p=>{const ds=p.s-human.s,dl=p.l-human.l,d=Math.hypot(ds,dl)||1;
     return ((moveS||(!moveL?1:0))*ds+moveL*dl)/d*13-Math.abs(d-16)*.3};
    mates.sort((a,b)=>rank(b)-rank(a));const q=mates[0];
    kickAt(human,{s:q.s,l:q.l,player:q},'pass');say('Pass');
   }
   actionDelay=.45;
  }else if(owner&&teamOf(owner)===0){
   kickAt(owner,{s:human.s,l:human.l,player:human},'pass');say('Ball coming your way');
  }else if(owner&&!owner.keeper&&distance(human,owner)<=2.6){
   possess(human);stats.tackles++;actionDelay=1.05;say('You won the ball');
  }else say('Close down the ball carrier');
 }
 function leave(){
  if(sport==='golf'){contest=null;clock=0;released=false;tees.forEach(b=>b.hidden=false);golfers.forEach(g=>g.swing=0)}
  human.player=false;sport='';finished=false;moveS=moveL=0;notice='';
 }
 function join(which){
  leave();sport=which;
  if(which==='soccer'){human.player=true;kickoff()}
  else if(which==='golf')newHole(1);
 }
 soccer(1/60);
 return {get actors(){return contest?[...players,...golfers,guest]:[...players,...golfers]},get sport(){return sport},
  get athlete(){return sport==='soccer'?human:guest},get hasBall(){return owner===human},
  get friendlyBall(){return !!owner&&teamOf(owner)===0},get score(){return score},get finished(){return finished},
  get notice(){return sport==='soccer'&&kickoffReady?'Your kickoff · run or pass':noticeTime>0?notice:''},get contest(){return contest},get golfActor(){return contest?.turn===3?guest:golfers[contest?.turn??active]},
  move(s,l){moveS=s;moveL=l;if(s||l)kickoffReady=false},join,leave,kickoff,soccerAction,chip,lineUp,nextHole(){if(contest?.phase==='results')newHole(contest.number+1)},
  soccerBall:ball,golfers,stats,
  get golfBalls(){return [...(contest&&!contest.tee.hidden?[contest.tee]:[]),...tees.filter(b=>!b.hidden),...pile,...flying]},
  step(dt){for(let left=Math.min(dt,1);left>1e-8;){const h=Math.min(1/30,left);left-=h;time+=h;noticeTime-=h;soccer(h);golf(h)}},
  get time(){return time},
  get golfFocus(){return golfers[active]}
 };
}
