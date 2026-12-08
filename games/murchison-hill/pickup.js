import * as T from './three.module.min.js';
import {attackAxis,golfPin,nearbySport} from './field-play.js';

export function createPickup({game,camera,floor,walkPosition,place,begin,end,tone}){
 const $=id=>document.getElementById(id);
 const join=$('joinField'),panel=$('fieldGame'),score=$('fieldScore'),hint=$('fieldHint');
 const pad=$('fieldPad'),pass=$('fieldPass'),shoot=$('fieldShoot'),replay=$('matchAgain');
 const aim=$('chipAim'),power=$('chipPower'),chip=$('takeChip'),next=$('nextHole');
 const down=new Set(),target=new T.Vector3(),eye=new T.Vector3(),look=new T.Vector3();
 let available='',showing='',fresh=true,lastEvent='';
 const changeText=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 function proximity(walk){
  const p=walkPosition();available=walk&&!game.sport?nearbySport(p.x,p.z):'';
  join.hidden=!available;
  if(available)changeText(join,available==='soccer'?'Join soccer':'Chip with the crew');
 }
 function enter(){
  if(!available||game.sport)return;
  game.join(available);$('chipResults').hidden=true;begin();fresh=true;lastEvent='';showing='';available='';join.hidden=true;panel.hidden=false;
  $('fieldSoccer').hidden=game.sport!=='soccer';$('fieldGolf').hidden=game.sport!=='golf';
  $('fieldName').textContent=game.sport==='soccer'?'Pickup soccer · First to 3':'Closest to the pin';
  update(0);
 }
 function leave(returnToField=true){
  if(!game.sport)return;
  const a=game.athlete;const x=a.x,z=a.z,yaw=a.yaw,golf=game.sport==='golf';
  game.leave();panel.hidden=true;down.clear();
  if(returnToField){place(x+(golf?1.7:0),z,Math.sin(yaw),Math.cos(yaw));end()}
 }
 function input(key,on){
  if(on)down.add(key);else down.delete(key);
 }
 const directions={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
 function key(e,on){
  if(!game.sport){
   if(on&&e.code==='KeyF'&&available&&!e.repeat){enter();return true}return false;
  }
  if(e.code==='KeyF'&&on&&!e.repeat){leave();return true}
  if(game.sport==='soccer'){
   if(directions[e.code])input(e.code,on);
   else if(on&&!e.repeat){
    if(e.code==='Space')game.soccerAction(false);
    else if(e.code==='KeyX')game.soccerAction(true);
    else if(e.code==='Enter'&&game.finished)game.kickoff();
    else return false;
   }
  }else if(on&&e.target?.type!=='range'&&e.target?.tagName!=='BUTTON'){
   if(e.code==='Space'&&!e.repeat)chip.click();else return false;
  }else return false;
  return true;
 }
 function clear(){down.clear();game.move(0,0)}
 for(const b of pad.querySelectorAll('[data-dir]')){
  const id='pad-'+b.dataset.dir;
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);input(id,true)};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>input(id,false);
 }
 join.onclick=enter;$('leaveField').onclick=()=>leave();
 pass.onclick=()=>game.soccerAction(false);shoot.onclick=()=>game.soccerAction(true);
 replay.onclick=()=>game.kickoff();
 function adjust(){game.lineUp(+aim.value,+power.value);updateGolf()}
 aim.oninput=power.oninput=adjust;chip.onclick=()=>{game.chip();tone(360,.08,.035)};
 next.onclick=()=>{game.nextHole();showing='';fresh=true;update(0)};
 const held=d=>down.has('pad-'+d)||Object.keys(directions).some(code=>directions[code]===d&&down.has(code));
 function updateGolf(){
  const c=game.contest;if(!c)return;
  const ready=c.phase==='aim',result=c.phase==='results',actor=game.golfActor;
  const winner=result?[...c.results].sort((a,b)=>a.feet-b.feet)[0]:null;
  changeText(score,result?(winner.name==='You'?'You win the hole':winner.name+' wins the hole'):'Hole '+c.number+' · '+(['Maya','Jules','Ben','Your turn'][c.turn]));
  const yards=Math.hypot(actor.x-golfPin.x,actor.z-golfPin.z)/.9144;
  changeText(hint,ready?'Flag '+yards.toFixed(0)+' yd away':result?'Closest ball wins':c.phase==='flight'?'Watching the ball':'At the tee');
  $('golfInputs').hidden=!ready;chip.hidden=!ready;next.hidden=!result;
  if(ready&&showing!=='aim'){aim.value=c.aim;power.value=c.yards}
  showing=c.phase;
  changeText($('aimRead'),c.aim?Math.abs(c.aim)+'° '+(c.aim<0?'left':'right'):'Straight');
  changeText($('powerRead'),c.yards+' yd');
  const scores=c.results.map(r=>r.name+' '+r.feet.toFixed(1)+' ft').join('  ·  ');
  changeText($('chipResults'),scores);$('chipResults').hidden=!scores;
 }
 function update(dt){
  if(!game.sport)return;
  let dx,dz,back,height,lead,focus;
  if(game.sport==='soccer'){
   game.move(Number(held('up'))-Number(held('down')),Number(held('left'))-Number(held('right')));
   const a=game.athlete,b=game.soccerBall,d=Math.hypot(b.x-a.x,b.z-a.z);
   const follow=Math.min(.23,4/Math.max(1,d));focus={x:a.x+(b.x-a.x)*follow,z:a.z+(b.z-a.z)*follow};
   dx=attackAxis.x;dz=attackAxis.z;back=12;height=9;lead=4;
   const [us,them]=game.score;
   changeText(score,'Coral '+us+' – '+them+' Blue');const ms=b.s-a.s,ml=b.l-a.l;
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(Math.atan2(-ml,ms)/(Math.PI/4))+8)%8];
   const message=game.finished?(us===3?'Coral wins!':'Blue wins!'):game.notice||
    (game.hasBall?'Your ball · attack ↑':arrow+' Ball '+Math.round(d)+' m · '+(game.friendlyBall?'call for a pass':'close down Blue'));
   changeText(hint,message);changeText(pass,game.hasBall?'Pass':game.friendlyBall?'Call for pass':'Tackle');
   shoot.disabled=!game.hasBall;
   replay.hidden=!game.finished;pad.hidden=game.finished;$('ballActions').hidden=game.finished;
   if(game.notice&&game.notice!==lastEvent){tone(game.notice.includes('scores')?680:310,.08,.035)}lastEvent=game.notice;
  }else{
   updateGolf();const c=game.contest,a=game.golfActor;
   const len=Math.hypot(golfPin.x-a.x,golfPin.z-a.z);dx=(golfPin.x-a.x)/len;dz=(golfPin.z-a.z)/len;
   const f=c.shot&&['flight','rest','results'].includes(c.phase)?c.shot:null;
   focus=f||a;back=f?7:5;height=f?4.1:2.5;lead=f?1.4:4;
  }
  const {x,z}=focus,y=floor(x,z);
  target.set(x+dx*lead,Math.max(y+.65,(focus.y??y)+.15),z+dz*lead);
  const offset=game.sport==='golf'?2.1:0;
  eye.set(x-dx*back+dz*offset,y+height,z-dz*back-dx*offset);
  eye.y=Math.max(eye.y,floor(eye.x,eye.z)+1.1);
  const alpha=fresh?1:1-Math.exp(-dt*5.4);
  camera.position.lerp(eye,alpha);look.lerp(target,alpha);camera.lookAt(look);fresh=false;
 }
 return {proximity,enter,leave,key,clear,update,get active(){return !!game.sport}};
}
