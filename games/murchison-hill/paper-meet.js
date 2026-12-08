import {createThrowLine} from './throw-line.js';
import * as T from './three.module.min.js';
import {players,cpuThrow,releaseFlight,stepFlight,makeMeet} from './paper-flight.js';
import {createPaperModel} from './paper-model.js';
import {createThrowCrew} from './throw-crew.js';
const el=id=>document.getElementById(id),ft=m=>m*3.28084,rad=Math.PI/180;
const signed=v=>v===0?'Center':Math.abs(v)+'° '+(v<0?'left':'right');
const ease=(dt,rate)=>1-Math.exp(-dt*rate);
function powerAt(seconds){
 if(seconds<.20)return .68;
 const t=(seconds-.20)%1.65;
 return t<.98?.38+.62*t/.98:1-.62*(t-.98)/.67;
}
export function createPaperMeet({scene,camera,floor,roofAt,data,useGL,chime,leave,airSound,tall}){
 const model=createPaperModel(scene,floor,useGL),crew=createThrowCrew(scene,floor,useGL);
 const origin=data.start,yaw=Math.atan2(data.finish.x-origin.x,data.finish.z-origin.z);

 const tee=createThrowLine(scene,floor,origin,yaw,useGL);
 const target=new T.Vector3(),destination=new T.Vector3(),aimAt=new T.Vector3(),panTo=new T.Vector3();
 const marks=[],path=[],limit=58;
 const pinMat=players.map(p=>new T.MeshBasicMaterial({color:p.color,side:T.DoubleSide}));
 const pinGeo=new T.ConeGeometry(.10,.78,4);
 const ink=new T.BufferGeometry(),coords=new Float32Array(limit*3);
 ink.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));ink.setDrawRange(0,0);
 const trace=new T.Points(ink,new T.PointsMaterial({color:0xf2e8c9,size:.028,sizeAttenuation:true,transparent:true,opacity:.48,depthWrite:false}));
 trace.frustumCulled=false;if(useGL)scene.add(trace);
 let fastForwarding=false,fixedRemainder=0;
 let match,state='off',settings,flight,chargeStart=null,remaining=0,time=0,paused=false,scoresOpen=false,pose=null,camPrimed=false,frameStamp='',statusText='',record=0,preference='dart',savedKey='murchison.paper-best.1.'+(tall?'tall':'survey');
 function readBest(){try{const n=Number(localStorage.getItem(savedKey));return Number.isFinite(n)&&n>0?n:0}catch{return 0}}
 function clearTrace(){path.length=0;ink.setDrawRange(0,0);trace.visible=false}
 function trail(){
  if(!flight||flight.landed||path.length&&flight.elapsed-path.at(-1).t<.055)return;
  path.push({x:flight.x,y:flight.y,z:flight.z,t:flight.elapsed});
  if(path.length>limit||flight.elapsed-path[0].t>1.3)path.shift();
  if(useGL){path.forEach((p,i)=>coords.set([p.x,p.y,p.z],i*3));ink.attributes.position.needsUpdate=true;ink.setDrawRange(0,path.length);trace.visible=true}
 }
 function addMark(){
  const mark={x:flight.x,y:flight.y,z:flight.z,i:match.who};
  if(useGL){mark.mesh=new T.Mesh(pinGeo,pinMat[match.who]);mark.mesh.position.set(mark.x,mark.y+.39,mark.z);scene.add(mark.mesh)}marks.push(mark);
 }
 function clearMarks(){for(const m of marks)if(m.mesh)scene.remove(m.mesh);marks.length=0}
 function scorecard(){
  const rows=match.standings(),leader=rows[0].best;
  el('paperRows').replaceChildren(...rows.map(s=>{
   const li=document.createElement('li'),name=document.createElement('b'),best=document.createElement('strong');
   li.style.setProperty('--pencil',s.color);name.textContent=s.name;li.append(name);
   for(let i=0;i<2;i++){const v=document.createElement('span');v.textContent=match.scores[s.i][i]?.toFixed(1)??'—';li.append(v)}
   best.textContent=s.best===null?'—':s.best.toFixed(1);li.append(best);return li;
  }));
  el('paperScoreTitle').textContent=state==='end'?(rows.filter(s=>s.best===leader).length>1?'Tie at the crest':rows[0].i===0?'You won the meet':rows[0].name+' wins the meet'):'Flight standings';
  el('paperPersonal').textContent=record?'Your hill best · '+record.toFixed(1)+' ft':'Longest throw wins';
  el('paperResume').hidden=state==='end';el('paperRematch').hidden=state!=='end';
 }
 function sync(){
  const who=players[match.who],human=match.who===0,ready=state==='aim';
  el('flightUI').style.setProperty('--pencil',who.color);
  el('paperRound').textContent='Throw '+(match.round+1)+' of 2';
  el('paperName').textContent=state==='landed'?who.name+' landed':human?(ready?'Your throw':'Your plane'):who.name+(ready?' is up':'’s plane');
  el('paperPrep').hidden=!ready||!human;el('paperFollow').hidden=ready&&human;
  el('paperFast').hidden=state==='end';el('paperFast').textContent=human?(state==='landed'?'Next throw':'See landing'):'Skip friends’ throws';
  el('paperScorePanel').hidden=!scoresOpen&&state!=='end';
  el('paperActions').hidden=scoresOpen||state==='end';el('paperLive').hidden=state==='end';
  el('paperVane').style.transform='rotate('+(match.wind.cross<0?-40:40)+'deg)';
  el('paperWind').textContent=Math.round(Math.hypot(match.wind.cross,match.wind.tail)*2.237)+' mph';
  el('paperWind').setAttribute('aria-label','Wind blows '+(match.wind.cross<0?'left':'right')+' and downhill');
  el('foldDart').setAttribute('aria-pressed',settings.fold==='dart');el('foldGlide').setAttribute('aria-pressed',settings.fold==='glider');
  el('planeAim').value=settings.aim;el('planePitch').value=settings.pitch;
  el('aimNumber').textContent=signed(Math.round(settings.aim));el('pitchNumber').textContent=Math.round(settings.pitch)+'°';
  const leader=match.standings()[0];
  el('meetTarget').textContent=leader.best===null?'Two throws each · Longest wins':(leader.i===0?'You lead':leader.name+' leads')+' · '+leader.best.toFixed(1)+' ft';
  el('paperFlightHint').textContent=ready?'At the throwing line':state==='landed'?statusText:human?'Following your plane':'Following '+who.name+' · 2×';
  el('throwMessage').textContent=state==='end'?el('paperScoreTitle').textContent:state==='landed'?statusText:ready?(human?'Your turn to throw.':who.name+' is up.'):who.name+' released a '+settings.fold+'.';
  if(scoresOpen||state==='end')scorecard();el('flightTop').inert=scoresOpen;el('paperLive').hidden=state==='end'||scoresOpen;frameStamp='';
 }
 function metrics(){
  const power=chargeStart===null?.68:powerAt((performance.now()-chargeStart)/1000);
  const distance=flight?ft(flight.distance):0,alt=flight?Math.max(0,ft(flight.y-floor(flight.x,flight.z))):0;
  const key=[Math.round(power*100),Math.round(distance),Math.round(alt),state].join('/');
  if(frameStamp===key)return;frameStamp=key;
  el('planePower').style.width=Math.round(power*100)+'%';
  el('paperThrow').classList.toggle('charging',chargeStart!==null);
  el('paperThrowLabel').textContent=chargeStart!==null?'Release to throw':'Hold to throw';
  el('paperPowerText').textContent=chargeStart!==null?Math.round(power*100)+'%':'';
  el('paperDistance').textContent=state==='landed'?distance.toFixed(1):String(Math.round(distance));
  el('paperHeight').textContent=Math.round(alt)+' ft up';
 }
 function nextTurn(){
  state='aim';flight=null;chargeStart=null;camPrimed=false;remaining=1.1;fixedRemainder=0;time=0;clearTrace();
  settings=match.who===0?{fold:preference,aim:0,pitch:14,power:.68}:cpuThrow(match.who,match.wind);
  statusText='';sync();metrics();
 }
 function setActors(release=0){
  const charge=chargeStart!==null?powerAt((performance.now()-chargeStart)/1000):match.who&&state==='aim'?Math.max(0,1-remaining):0;
  crew.set({origin,yaw:yaw-settings.aim*rad,turn:match.who,charge,release,time});
 }
 function throwPlane(power){
  if(state!=='aim'||paused||scoresOpen)return;
  settings.power=power;setActors();const hand=crew.hand();
  flight=releaseFlight(hand,yaw,settings,match.wind);state='flying';chargeStart=null;time=0;camPrimed=true;
  if(!fastForwarding)chime(match.who?550:750,.075,.04);sync();metrics();view(0);
 }
 function land(){
  if(state!=='flying')return;
  clearTrace();match.record(flight.distance);addMark();state='landed';remaining=match.who===0?1.75:1.1;
  const result=match.scores[match.who].at(-1);
  statusText=players[match.who].name+' · '+result.toFixed(1)+' ft';
  if(!match.who&&result>record){record=result;statusText+=' · personal best';try{localStorage.setItem(savedKey,String(record))}catch{}}
  if(!fastForwarding)chime(385,.10,.048);sync();metrics();
 }
 function advance(){
  if(match.advance()){nextTurn();return}
  state='end';scoresOpen=true;scorecard();sync();el('paperRematch').focus({preventScroll:true});chime(690,.18,.045);
 }
 function simulate(dt){
  fixedRemainder+=dt;
  while(fixedRemainder>=1/120&&!flight.landed){stepFlight(flight,1/120,floor,roofAt);fixedRemainder-=1/120;trail()}
  if(flight.landed)land();
 }
 function fast(){
  if(paused||scoresOpen)return;
  if(match.who===0){if(state==='flying'){while(!flight.landed)simulate(.25);view(0)}else if(state==='landed')advance();return}
  const wasFast=fastForwarding;fastForwarding=true;
  while(match.who&&state!=='end'){
   if(state==='aim')throwPlane(settings.power);
   while(state==='flying')simulate(.25);
   if(state==='landed')advance();
  }
  fastForwarding=wasFast;camPrimed=false;view(0);
 }
 function view(dt){
  if(state==='off')return;
  const ready=state==='aim',landed=state==='landed'||state==='end';
  tee.update(match.wind,time);setActors(ready?0:Math.min(1,(flight?.elapsed||0)/.32));
  const hand=crew.hand();
  pose=ready?{...hand,yaw:yaw-settings.aim*rad,pitch:settings.pitch*rad,bank:0}:flight;
  if(!pose)return;
  pose={...pose,color:players[match.who].color,fold:settings.fold};model.set(pose);
  const dir=new T.Vector3(Math.sin(pose.yaw),0,Math.cos(pose.yaw)),side=new T.Vector3(dir.z,0,-dir.x);
  target.set(pose.x,pose.y,pose.z);
  if(ready){
   destination.copy(target).addScaledVector(dir,-2.75).addScaledVector(side,1.16);destination.y+=.58;
   aimAt.copy(target).addScaledVector(dir,1.7);aimAt.y-=.22;
  }else{
   const start=Math.min(1,(flight.elapsed||0)*1.35);
   destination.copy(target).addScaledVector(dir,landed?-1.9:-2.0-start*.45).addScaledVector(side,landed?1.45:.68);
   destination.y+=landed?1.14:.68+Math.max(0,-flight.pitch)*.45;
   aimAt.copy(target).addScaledVector(dir,landed?.05:.46);aimAt.y+=landed?0:.08;
  }
  destination.y=Math.max(destination.y,floor(destination.x,destination.z)+.45);
  const factor=camPrimed&&dt>0?ease(dt,ready?5:14):1;
  camera.position.lerp(destination,factor);
  // Keep the target inside the frame even when the camera eases into a banking turn.
  panTo.lerp(aimAt,camPrimed&&dt>0?ease(dt,ready?7:24):1);camera.lookAt(panTo);camPrimed=true;
 }
 function press(){if(match?.who===0&&state==='aim'&&!scoresOpen&&!paused&&chargeStart===null){chargeStart=performance.now();frameStamp='';metrics()}}
 function release(){if(chargeStart===null)return;const p=powerAt((performance.now()-chargeStart)/1000);throwPlane(p)}
 function cancel(){chargeStart=null;frameStamp='';if(state!=='off')metrics()}
 const button=el('paperThrow');
 button.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();button.setPointerCapture(e.pointerId);press()};
 button.onpointerup=e=>{if(e.isPrimary){e.preventDefault();release()}};
 button.onpointercancel=button.onlostpointercapture=cancel;
 button.onclick=e=>{if(e.detail===0&&state==='aim'&&!paused&&!scoresOpen)throwPlane(.68)};
 el('planeAim').oninput=e=>{settings.aim=Number(e.target.value);el('aimNumber').textContent=signed(settings.aim)};
 el('planePitch').oninput=e=>{settings.pitch=Number(e.target.value);el('pitchNumber').textContent=settings.pitch+'°'};
 for(const [id,fold] of [['foldDart','dart'],['foldGlide','glider']])el(id).onclick=()=>{preference=settings.fold=fold;sync()};
 const showScores=()=>{if(state==='off'||state==='end')return;cancel();scoresOpen=true;paused=true;airSound(0);sync();el('paperResume').focus()};
 el('paperScores').onclick=showScores;
 el('paperResume').onclick=()=>{scoresOpen=false;paused=false;sync();el(match.who===0&&state==='aim'?'paperThrow':'paperScores').focus()};
 el('paperFast').onclick=fast;
 function start(){record=readBest();match=makeMeet();clearMarks();scoresOpen=false;paused=false;camPrimed=false;nextTurn();view(0)}
 el('paperRematch').onclick=()=>{start();el('paperThrow').focus({preventScroll:true})};
 el('paperExit').onclick=leave;
 addEventListener('keydown',e=>{
  if(state==='off')return;
  if(e.code==='Escape'){e.preventDefault();if(state==='end')leave();else if(scoresOpen)el('paperResume').click();else showScores();return}
  if(e.code!=='Space'||paused||scoresOpen||match.who!==0||state!=='aim')return;
  if(e.target.closest('input,button')&&e.target!==button&&e.target.id!=='paperEntry')return;
  e.preventDefault();if(!e.repeat)press();
 });
 addEventListener('keyup',e=>{if(state!=='off'&&e.code==='Space'&&chargeStart!==null){e.preventDefault();release()}});
 return {start,pause:showScores,isPaused:()=>paused||state==='end',stop(){state='off';paused=false;chargeStart=null;model.set(null);crew.set(null);tee.hide();clearMarks();clearTrace();airSound(0)},
  tick(dt){if(paused||state==='end')return;time+=dt;
   if(state==='aim'&&match.who){remaining-=dt;if(remaining<=0)throwPlane(settings.power)}
   else if(state==='flying')simulate(dt*(match.who?2:1));
   else if(state==='landed'){remaining-=dt;if(remaining<=0)advance()}
   metrics();view(dt);airSound(state==='flying'?Math.min(1,flight.speed/18):0);
  },
  resizing(){if(state!=='off'){view(0)}},
  draw(ctx,project,cam){
   if(state==='off')return;
   tee.draw(ctx,project,cam);
   for(const m of marks){const p=project(m.x,m.y,m.z),q=project(m.x,m.y+.78,m.z);if(!p.ok||!q.ok)continue;
    ctx.strokeStyle=players[m.i].color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke()}
   if(path.length>1){ctx.save();ctx.fillStyle='#eee1bf';
    for(let i=0;i<path.length;i++){const p=path[i],q=project(p.x,p.y,p.z);if(!q.ok)continue;
     ctx.globalAlpha=.08+.5*i/path.length;ctx.beginPath();ctx.arc(q.x,q.y,1.35,0,Math.PI*2);ctx.fill()}ctx.restore()}
   crew.draw(ctx,project,cam);model.draw(ctx,project,cam);
  }
 };
}
