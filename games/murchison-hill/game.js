import {createPickup} from './pickup.js';
import {createFieldActivity} from './field-activity.js';
import {fieldVisits} from './field-play.js';
import {createPaperMeet} from './paper-meet.js';
import {makeGroundSound} from './ground-sound.js';
import {loadHardscape} from './hardscape.js';
import {drewsPoint} from './canopy.js';
import * as T from './three.module.min.js';
import {createHill} from './world.js';
import {createCanvasHill,makeAtlasImage} from './canvas-hill.js';
import {createExcursionActors} from './excursion-actors.js';
import {makeRun,makeCrew,buildingCollision,rides} from './run.js';
import {shapeCourse} from './crest.js';
import {setupNeighborhoodMap} from './neighborhood-map.js';
import {prepareNeighborhood,addNeighborhood} from './geo/neighborhood.js';
import {loadSurface} from './geo/surface.js';
import {loadDistrictRoofs} from './geo/surface-district.js';
import {createFriends} from './friends.js';
import {schoolBuildings} from './scenery.js';
import {makeTracks} from './tracks.js';
import {makeRider} from './rider.js';
import {lines,setLine,measureSkill,skillDone,resultFor,readBook,unlocked} from './lines.js';
import {makePace} from './pace.js';
const $=id=>document.getElementById(id), clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
let phase='load',mode='cardboard',run,rider,scene,camera,renderer,hill,terrain,last,age=0,rideClock=0,camAim=new T.Vector3(),markers=[],gateGroup,signalLeft=0,marks={},audio=null,sound=false,windGain,windFilter,shadow,dust,dustGeo,dustPool=[],dIndex=0,imgs={},frameSkip=0;
const keys={forward:false,left:false,right:false,brake:false,action:false},up=new T.Vector3(0,1,0);
let holding=new Set(),friends,sendoff=0,excursion,crew,groupOption=false,groupOut=false,blocked,tracks,passengerPark=null;
const tall=new URL(location.href).searchParams.get('hill')==='tall';
let paperMeet,fieldActivity,pickup;
let flags=true,book={},pace,level=0,verdict=null,stageKey='',hardscape,groundSound;
const bookKey='murchison.crew-cards.1.'+(tall?'tall':'survey');
try{flags=localStorage.getItem('murchison.flags')!=='off';book=readBook(localStorage,bookKey)}catch{}
const partyKey=()=>mode==='cardboard'&&groupOption?'-crew':'';
const keyFor=i=>mode+partyKey()+'.'+i;
const stageMax=()=>unlocked(book,mode,partyKey());
function selectLevel(i){level=i;flags=i>=0;try{localStorage.setItem('murchison.flags',flags?'on':'off')}catch{};$('slalom').checked=flags}
function refreshCard(){
 const select=$('route'),max=stageMax();
 select.replaceChildren(...lines[mode].map((line,i)=>{
  const item=new Option((book[keyFor(i)]?'✓ ':'')+line.name+(i>max?' · locked':''),i);item.disabled=i>max;return item;
 }),new Option('Free ride','-1'));
 select.value=flags?String(level):'-1';const stamps=Object.keys(lines).reduce((n,k)=>n+lines[k].filter((_,i)=>book[k+'.'+i]||book[k+'-crew.'+i]).length,0);
 $('stamps').textContent=stamps+' / 12 stamps';
 const tip=flags?lines[mode][level].tip:(mode==='cardboard'&&groupOption?'One friend shares your sheet. Two ride beside you.':rides[mode].brief);
 const derby=flags&&level===2&&mode==='cardboard'&&groupOption;
 const best=flags&&book[keyFor(level)];$('brief').textContent=tip+(derby?' Race the other two sheets to the field.':'')+(best?' Your ghost · '+formats(best.time):'');
}
$('route').onchange=e=>{selectLevel(Number(e.target.value));pick(mode,true)};
function hideResult(){verdict=null;$('routeResult').hidden=true}
function finishCard(reason){
 if(!run.line||verdict)return;const prior=book[stageKey],result=reason?{cleared:false,goals:[reason]}:resultFor(run);
 verdict=result;const record=result.cleared&&(!prior||run.elapsed<prior.time);
 if(record){book[stageKey]={time:run.elapsed,path:pace.finish(run)};try{localStorage.setItem(bookKey,JSON.stringify(book))}catch{}}
 $('runTitle').textContent=result.cleared?(prior?(record?'Personal best':'Line cleared'):'Card stamped'):'Another go?';
 $('runSummary').textContent=result.cleared?run.line.name+' · '+formats(run.elapsed)+' · '+run.hits+'/'+run.gates.length+' gates':reason||('Still needed · '+result.goals.join(', '));
 if(!reason&&groupOut&&run.line.name==='The cardboard derby'){
  const rank=crew.place(run.elapsed);$('runSummary').textContent+= ' · '+['','1st','2nd','3rd'][rank]+' of 3 sheets';
 }
 $('nextRun').hidden=!result.cleared||level>=lines[mode].length-1;$('routeResult').hidden=false;
 if(result.cleared){tone(588,.12);setTimeout(()=>tone(784,.18),110)}else tone(200,.1);
}
$('retryRun').onclick=()=>launch();
$('nextRun').onclick=()=>{selectLevel(Math.min(level+1,stageMax()));launch()};
$('keepGoing').onclick=()=>{$('routeResult').hidden=true};
$('restartTrial').onclick=()=>launch();

const pref='murchison.splits.geo.2.'+(tall?'tall':'survey');try{marks=JSON.parse(localStorage.getItem(pref)||'{}')||{}}catch{}
const formats=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
function clearInput(){pickup?.clear();holding.clear();for(let k in keys)keys[k]=false;document.querySelectorAll('.down').forEach(b=>b.classList.remove('down'))}
function bind(key,id,on){let tag=key+'/'+id;if(on)holding.add(tag);else holding.delete(tag);keys[key]=[...holding].some(x=>x.startsWith(key+'/'))}
function setPhase(p){
 if(p==='menu'||p==='paper')pickup?.leave(false);
 phase=p;let inRun=p==='play';$('stage').className=p;$('lobby').hidden=p!=='menu';$('hud').hidden=!inRun;$('roamTools').hidden=!inRun;$('touch').hidden=!inRun;$('playingHelp').hidden=!inRun;$('pause').hidden=!inRun;$('sheet').hidden=!['result','paused'].includes(p);
 if(pickup?.active)fieldInterface(inRun);else $('fieldGame').hidden=true;
 if(!inRun){$('routeResult').hidden=true;clearInput();$('signal').textContent=''}if(windGain)windGain.gain.setTargetAtTime(sound&&inRun?.025:0,audio.currentTime,.1)
}
function fieldInterface(playing){
 $('fieldGame').hidden=!playing;
 for(const id of ['hud','roamTools','touch','playingHelp','overlook'])$(id).hidden=true;
}
function startPaper(){
 clearInput();sendoff=0;hideResult();setPhase('paper');$('flightUI').hidden=false;
 run.showFlags=false;gateGroup.visible=false;rider.group.visible=false;shadow.visible=false;dust.visible=false;
 tracks.reset(false);hill.season(false);pace.reset(run,null);excursion.update({walk:false,peers:[],time:age});
 for(const f of friends.cast)if(f.sprite)f.sprite.visible=false;
 paperMeet.start();$('paperThrow').focus({preventScroll:true});
}
function leavePaper(){
 paperMeet.stop();$('flightUI').hidden=true;setPhase('menu');pick(mode);
 $('paperEntry').focus({preventScroll:true});
}
function tone(note,duration,gain=.09){
 if(!audio||!sound)return;let osc=audio.createOscillator(),out=audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(note,audio.currentTime);out.gain.setValueAtTime(gain,audio.currentTime);out.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);osc.connect(out).connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration)
}
function toggleSound(){
 if(!audio){let AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio=new AC();groundSound=makeGroundSound(audio);let buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),d=buffer.getChannelData(0);let v=0;for(let i=0;i<d.length;i++){v=.76*v+.24*(Math.random()*2-1);d[i]=v}let src=audio.createBufferSource();src.buffer=buffer;src.loop=true;windFilter=audio.createBiquadFilter();windFilter.type='lowpass';windGain=audio.createGain();windGain.gain.value=0;src.connect(windFilter).connect(windGain).connect(audio.destination);src.start()}
 sound=!sound;audio.resume().catch(()=>{});$('audio').textContent=sound?'Sound on':'Sound off';$('audio').setAttribute('aria-pressed',sound);$('paperAudio').textContent=$('audio').textContent;$('paperAudio').setAttribute('aria-pressed',sound);windGain.gain.setTargetAtTime(sound&&phase==='play'?.06:0,audio.currentTime,.08);if(sound)tone(480,.1)
}
$('audio').onclick=toggleSound;$('paperAudio').onclick=toggleSound;
function badge(text){$('signal').textContent=text;signalLeft=1.3}
function event(e){if(['miss','gate','airgate'].includes(e)){
 const i=run.gates.findLastIndex(g=>g.status);if(markers[i])markers[i].bright.color.set(e==='miss'?0x937868:0x74c598);
 }if(e==='split'){if(run.line)finishCard();else saveSplit();return}if(e==='land'){if(run.line&&!verdict)finishCard('Landed before the finish');badge('Feet down · back on the hill');refreshControls();return}if(e==='hop'){tone(160,.08,.045);return}if(e==='miss'){badge(run.line?'Wide':'Wide · +2s');tone(170,.19,.08)}else{badge(e==='airgate'?run.line?'Clean hop':'Air gate · −0.5s':'Clean gate');tone(580,.13);setTimeout(()=>tone(860,.13,.065),70)}}
function makeIcons(){
 for(let [k,conf] of Object.entries(rides)){
  let m=makeRider(T,k);imgs[k]=m;let icon=document.createElement('canvas');icon.width=160;icon.height=88;const atlas=makeAtlasImage(k);const draw=()=>icon.getContext('2d').drawImage(atlas,1152,0,384,256,12,0,136,88);if(atlas.complete&&atlas.naturalWidth)draw();else atlas.onload=draw;
  let b=document.createElement('button');b.append(icon,document.createTextNode(conf.short));b.title=conf.name;b.onclick=()=>{pick(k);tone(380,.07)};b.dataset.mode=k;$('rack').append(b);
 }
}
function flagMarker(group,s,l,height,w,color,isAir,isFinish){
 const p=run.coords(s,l),ang=Math.atan2(-run.fx,-run.fz);
 let flag=new T.Group();group.add(flag);flag.position.set(p.x,run.ground(s,l),p.z);flag.rotation.y=ang;
 const material=c=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide});
 const bright=material(color),ivory=material(0xffedbf),pole=material(0x4d5140);
 const add=(geom,mat,x,y,z)=>{let m=new T.Mesh(geom,mat);m.position.set(x,y,z);flag.add(m);return m};
 if(isAir){
  let tor=add(new T.TorusGeometry(1,.042,6,52),bright,0,height,0);tor.scale.set(w,3.4,1);
  let bars=add(new T.TorusGeometry(1,.032,5,54,Math.PI*.22),ivory,0,height,-.08);bars.scale.set(w,3.4,1);
 }else{
  for(let sign of [-1,1]){
   let q=run.coords(s,l+w*sign),rel=hill.floor(q.x,q.z)-flag.position.y;
   add(new T.CylinderGeometry(.055,.065,isFinish?4:2.5,8),pole,w*sign,rel+(isFinish?2:1.25),0);
   if(!isFinish){
    let x=w*sign,geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute([x,rel+2.44,0,x+sign*1.2,rel+2.25,.14,x,rel+1.79,0],3));geom.computeVertexNormals();add(geom,bright,0,0,0);add(new T.CylinderGeometry(.068,.068,.40,8),ivory,x,rel+1.54,0)}
  }
  if(isFinish){let canvas=document.createElement('canvas');canvas.width=512;canvas.height=64;let c=canvas.getContext('2d');c.fillStyle='#f2dcad';c.fillRect(0,0,512,64);c.fillStyle='#20493b';for(let x=0;x<64;x+=16)for(let y=0;y<64;y+=16)if((x+y)%32===0){c.fillRect(x,y,16,16);c.fillRect(448+x,y,16,16)}c.font='900 39px system-ui';c.textAlign='center';c.fillText('FIELD FINISH',256,46);let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;add(new T.PlaneGeometry(w*2,.96),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),0,3.63,0); // Face the rider.
  }else if(mode==='bike'){let q=run.coords(s,l);let line=add(new T.BoxGeometry(w*2,.045,.20),ivory,0,.035,0)}
 }
 return {flag,bright}
}
function rebuildCourse(){
 if(gateGroup){scene.remove(gateGroup);gateGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}})}
 gateGroup=new T.Group();scene.add(gateGroup);markers=run.gates.map((g,i)=>flagMarker(gateGroup,g.s,g.l,g.air,g.w,mode==='lid'?0xe64e28:i===1?0xffaa31:0xff6536,mode==='glider',false));
 flagMarker(gateGroup,run.length,0,0,14,0xffb64f,false,true);
}
function positionRider(dt,instant=false){
 let {s,l,alt,fx,fz}=run,p=run.coords(s,l),y=hill.floor(p.x,p.z);
 const yaw=run.yaw;
 const yawQ=new T.Quaternion().setFromAxisAngle(up,yaw);
 const slope=(hill.floor(p.x+run.dirX,p.z+run.dirZ)-hill.floor(p.x-run.dirX,p.z-run.dirZ))*.5;
 let tilt=mode==='glider'?(run.action?-.16:.01):Math.atan(slope)*.82;
 rider.group.quaternion.copy(yawQ).multiply(new T.Quaternion().setFromEuler(new T.Euler(tilt,0,mode==='glider'?-run.roll*.45:0)));
 rider.group.position.set(p.x,y+alt+.06,p.z);rider.update(dt,{time:age,speed:phase==='menu'||sendoff>0?0:run.v,steer:run.roll,action:run.action,air:alt});
 shadow.position.set(p.x,y+.055,p.z);shadow.rotation.order='YXZ';shadow.rotation.set(-Math.PI/2+Math.atan(slope),yaw,0,'YXZ');
 shadow.visible=!run.walk&&!groupOut;shadow.scale.set(mode==='glider'?3.8:mode==='bike'?.65:.93,mode==='glider'?1.3:1.25,1);shadow.material.opacity=clamp(.37-alt*.023,.06,.37);
 const offset=look.yaw,dx=run.dirX*Math.cos(offset)-run.dirZ*Math.sin(offset),dz=run.dirZ*Math.cos(offset)+run.dirX*Math.sin(offset);
 const side=new T.Vector3(-dz,0,dx),forward=new T.Vector3(dx,0,dz),player=rider.group.position;
 rider.group.visible=!run.walk&&!groupOut;
 excursion.update({walk:run.walk,player:{x:p.x,y:player.y,z:p.z,yaw,speed:Math.abs(run.v)},peers:groupOut?crew.actors:[],passenger:groupOut&&!run.walk,time:age,winter:mode==='lid'});
 if(groupOut&&run.walk&&passengerPark){
  const f=friends.cast[0];Object.assign(f,passengerPark);if(f.sprite)f.sprite.position.set(f.x,f.y,f.z);
 }
 for(const f of friends.cast)if(f.sprite)f.sprite.visible=!groupOut||(run.walk&&f.index===0&&!!passengerPark);
 const air=mode==='glider'&&!run.walk,wide=innerWidth/innerHeight>1.2;
 const summit=phase==='menu'||sendoff>0;
 const normalBack=summit?(air?12.8:wide?7.0:8.2):(air?10.6:groupOut&&!run.walk?7.9:run.walk?4.6:5.6);
 const followBack=groupOut&&!run.walk?Math.max(normalBack,4.25/(Math.tan(camera.fov*Math.PI/360)*camera.aspect)):normalBack;
 const back=aerialView?108:followBack;
 let dest=player.clone().addScaledVector(forward,-back).addScaledVector(side,summit?(wide?-2.8:-1.15):-.22*run.side);
 dest.y+=(summit?(air?4.9:3.1):(air?3.7:2.65))+look.pitch*back;
 let aim=player.clone().addScaledVector(forward,summit?2.5:air?7:5).addScaledVector(side,summit?(wide?-2.4:0):.32*run.side);
 aim.y+=(summit?.78:air?.04:.35)-look.pitch*1.7;
 if(!summit&&!air)aim.y+=clamp(hill.floor(p.x+run.dirX*5,p.z+run.dirZ*5)-y,-3.5,3.5)*.72;if(run.walk)aim.y+=.7;
 if(aerialView){dest.y=player.y+91+look.pitch*49;aim.copy(player).addScaledVector(forward,38);aim.y=hill.floor(aim.x,aim.z)+2}
 dest.y=Math.max(dest.y,hill.floor(dest.x,dest.z)+1.15);
 if(!aerialView&&!summit&&blocked){const origin=player.clone();origin.y+=1.05;const ray=dest.clone().sub(origin);
  for(let i=1;i<=10;i++){let t=i/10;if(blocked(origin.x+ray.x*t,origin.z+ray.z*t,origin.y+ray.y*t)){dest.copy(origin).addScaledVector(ray,Math.max(.1,t-.1));break}}}

 let f=instant?1:1-Math.exp(-dt*5);camera.position.lerp(dest,f);camAim.lerp(aim,f);camera.lookAt(camAim);
}
function pick(k,keepLevel=false){
 pickup?.leave(false);$('overlook').hidden=false;
 look.yaw=look.pitch=0;mode=k;hideResult();
 if(!keepLevel)level=flags?stageMax():-1;
 if(flags)level=clamp(level,0,stageMax());stageKey=keyFor(level);
 run=makeRun(k,terrain,hill.floor,blocked,hardscape.surfaceAt);run.showFlags=flags;run.timing=flags;if(flags)setLine(run,lines[k][level]);
 pace.reset(run,flags?book[stageKey]?.path:null);passengerPark=null;crew=makeCrew(run);groupOut=phase==='play'&&k==='cardboard'&&groupOption;crew.step(0,false);$('party').hidden=k!=='cardboard';if(rider)scene.remove(rider.group);rider=imgs[k];scene.add(rider.group);
 hill.season(k==='lid');tracks.reset(k==='lid');friends.place(run,k);friends.step(age,false);rebuildCourse();gateGroup.visible=flags;positionRider(0,true);
 const m=rides[k];$('gearname').textContent=m.name;$('season').textContent=m.season;$('brief').textContent=m.brief;syncParty();refreshCard();
 for(let b of $('rack').children)b.setAttribute('aria-pressed',b.dataset.mode===k);
 refreshControls();dustPool.length=0;dust.visible=false;
}
function syncParty(){$('solo').setAttribute('aria-pressed',!groupOption);$('together').setAttribute('aria-pressed',groupOption)}
function chooseParty(value){groupOption=value;pick(mode)}
$('solo').onclick=()=>chooseParty(false);$('together').onclick=()=>chooseParty(true);
function refreshControls(){
 const walk=run.walk,air=mode==='glider'&&!walk;
 $('ridelabel').textContent=walk?'On foot':groupOut?'Cardboard crew':rides[mode].name;
 $('thrust').textContent=walk?'Walk':air?'Climb':mode==='bike'?'Pedal':'Push';
 $('touch').querySelector('.action').textContent=walk?'Jog':rides[mode].action;
 $('touch').querySelector('.brake').textContent=walk?'Back':air?'Flare':'Brake';
 $('switchRide').textContent=walk?(mode==='glider'?'Launch here':'Ride here'):air?(run.landing?'Landing…':'Land & walk'):'Get off & walk';
 $('playingHelp').textContent=walk?'W or ↑ to walk  ·  A/D to turn  ·  Shift + W to jog  ·  E to ride':
 'A/D to turn  ·  W to '+$('thrust').textContent.toLowerCase()+'  ·  Space to '+rides[mode].action.toLowerCase()+'  ·  S to brake  ·  E to '+(air?'land':'walk');
 $('change').hidden=phase==='paused'&&run.summitDistance>5;
}
function launch(){if(!hill)return;clearInput();setPhase('play');sendoff=1;pick(mode,true);badge(groupOut?'Everybody ready?':'You’re up!');tone(450,.13);updateHUD()}
function saveSplit(){globalThis.CabinetRecords?.score();const score=run.split,key=mode+(groupOut?'.group':'');let record=!marks[key]||marks[key]>score;
 if(record){marks[key]=score;try{localStorage.setItem(pref,JSON.stringify(marks))}catch{}}
 badge((record?'Best split · ':'Field split · ')+formats(score));tone(730,.22)
}
function changeMovement(){
 if(phase!=='play'||sendoff>0||run.landing)return;clearInput();
 if(run.walk){run.mount();passengerPark=null}else{if(run.line&&run.timing&&!verdict){finishCard('Left the timed run');run.timing=false}run.dismount();if(groupOut&&run.walk){const p=run.coords(run.s,run.l);passengerPark={x:p.x+run.dirZ,y:0,z:p.z-run.dirX};passengerPark.y=hill.floor(passengerPark.x,passengerPark.z)}}
 refreshControls();badge(run.walk?'On foot':run.landing?'Coming in to land':'Ride on');positionRider(0,true);updateHUD()
}
$('switchRide').onclick=changeMovement;
function summitMenu(){if(!run||run.summitDistance>5||run.alt>1)return;sendoff=0;setPhase('menu');pick(mode)}
$('summitGear').onclick=summitMenu;
function updateHUD(){
 const walk=run.walk;pickup?.proximity(walk);
 if(age-lastStreetCheck>.55){const p=run.coords(run.s,run.l);streetLabel=run.walk&&Math.hypot(p.x-drewsPoint[0],p.z-drewsPoint[1])<11?'Drew’s tree':streetAt(p.x,p.z);lastStreetCheck=age}
 $('time').textContent=run.split?'Finish '+formats(run.line?run.elapsed:run.split):run.timing?formats(run.elapsed):(streetLabel||'Explore');
 $('meter').style.width=clamp(run.s/run.length*100,0,100)+'%';
 $('speed').textContent=Math.round(Math.abs(sendoff>0?0:run.v)*2.237)+' mph'+(mode==='glider'&&!walk?' · '+Math.round(run.alt*3.281)+' ft up':'');
 const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(run.homeAngle/(Math.PI/4))+8)%8];
 $('gates').textContent=walk||!run.timing?(run.summitDistance<5?'At the summit':arrow+' Summit '+Math.round(run.summitDistance*3.281)+' ft'):run.hits+' / '+run.gates.length+' gates';
 const objective=$('objective');objective.hidden=!run.line||!run.timing;
 if(!objective.hidden){
  const word={tuck:'Tuck '+Math.min(2,run.skillTime).toFixed(1)+'/2s',hop:'Hop a gate',dive:'Dive a ring',heel:'Heel turn '+Math.round(Math.min(1,run.skillTime/.5)*100)+'%'};
  objective.textContent=run.line.name+'  ·  '+run.line.need+' gates'+(run.line.skill?'  ·  '+word[run.line.skill]+(skillDone(run)?' ✓':''):'')+(run.line.limit?'  ·  '+run.line.limit+'s':'');
 }
 $('summitGear').hidden=!(walk&&run.summitDistance<=5);
}

function showStats(entries){$('stats').replaceChildren(...entries.map(([n,k])=>{let root=document.createElement('div');root.className='stat';let b=document.createElement('b'),s=document.createElement('span');b.textContent=n;s.textContent=k;root.append(b,s);return root}))}
function pause(){if(phase==='paper'){paperMeet.pause();return}if(phase!=='play')return;$('restartTrial').hidden=!run.line;setPhase('paused');$('eyebrow').textContent=rides[mode].name;$('sheettitle').textContent='Taking a breather.';$('summary').textContent='Your run is paused.';if(pickup?.active){$('eyebrow').textContent=fieldActivity.game.sport==='soccer'?'Pickup soccer':'Closest to the pin';$('summary').textContent='Your game is paused.';$('restartTrial').hidden=true}showStats(run.split?[[formats(run.line?run.elapsed:run.split),'Field finish'],[run.hits+' / '+run.gates.length,'Gates']]:[]);$('change').hidden=false;$('change').textContent=run.summitDistance>5||run.alt>1?'Back to crest & gear':'Choose a ride';$('again').textContent='Resume'}
$('pause').onclick=pause;$('again').onclick=()=>{if(phase==='paused'){setPhase('play');last=performance.now()}else launch()};$('change').onclick=()=>{sendoff=0;setPhase('menu');pick(mode)};$('drop').onclick=launch;
const controls={KeyW:'forward',ArrowUp:'forward',ShiftLeft:'action',ShiftRight:'action',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',Space:'action'};
addEventListener('keydown',e=>{if(e.code==='Escape'){if(!$('mapview').hidden){$('mapclose').click();return}if(phase==='play')pause();else if(phase==='paused')$('again').click();return}if(phase!=='play'||!$('mapview').hidden)return;if(pickup?.key(e,true)){e.preventDefault();return}if(pickup?.active)return;if(e.code==='KeyE'&&!e.repeat){changeMovement();return}if(e.code==='KeyG'&&run.walk){summitMenu();return}let k=controls[e.code];if(k){e.preventDefault();bind(k,e.code,true)}});
addEventListener('keyup',e=>{if(pickup?.active){pickup.key(e,false);return}if(controls[e.code])bind(controls[e.code],e.code,false)});
for(let b of $('touch').querySelectorAll('button')){let k=b.dataset.bind;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);bind(k,e.pointerId,true);b.classList.add('down')};b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{bind(k,e.pointerId,false);b.classList.remove('down')}}
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function trail(dt){
 if(run.walk||mode==='glider'||phase!=='play'){dust.visible=false;return}dust.visible=true;
 if(run.alt<.2){let pt=run.coords(run.s,run.l);pt.x-=run.dirX*.6;pt.z-=run.dirZ*.6;dustPool.push({x:pt.x+(Math.random()-.5)*.34,y:hill.floor(pt.x,pt.z)+.1,z:pt.z+(Math.random()-.5)*.34,t:0})}
 dustPool=dustPool.filter(p=>p.t<.56).slice(-36);let buf=dustGeo.attributes.position.array;dustPool.forEach((p,i)=>{p.t+=dt;p.y+=dt*.45;buf.set([p.x,p.y,p.z],i*3)});dustGeo.attributes.position.needsUpdate=true;dustGeo.setDrawRange(0,dustPool.length);dust.material.color.set(mode==='lid'?0xfafcff:0xc4ab70)
}
function drawFrame(){if(renderer)renderer.render(scene,camera);else hill.render(camera,run,rider,mode,phase,age,phase==='paper'?[]:groupOut?(run.walk&&passengerPark?[friends.cast[0]]:[]):friends.cast,excursion,tracks,pace,phase==='paper'?paperMeet:null,fieldActivity)}
function animate(now){
 requestAnimationFrame(animate);const elapsed=Math.max(0,(now-(last??now))/1000);let dt=Math.min(.16,elapsed);last=now;
 if(phase==='paper'){if(!document.hidden){paperMeet.tick(Math.min(.75,elapsed));if(!paperMeet.isPaused())fieldActivity.step(Math.min(.75,elapsed),camera.position);hill.step(dt,camera.position);drawFrame()}return}
 if(phase==='paused'||phase==='result'||!$('mapview').hidden)return;age+=dt;
 if(pickup?.active){
  fieldActivity.step(dt,camera.position);pickup.update(dt);hill.step(dt,camera.position);drawFrame();return;
 }
 friends.step(age,phase==='play'&&run.s<6);
 if(phase==='play'&&sendoff>0){sendoff=Math.max(0,sendoff-dt);positionRider(dt);if(sendoff===0){badge('Drop in!');tone(600,.14)}}
 else if(phase==='play'){let left=dt;while(left>1e-7){let part=Math.min(1/90,left);run.step(part,keys,event);if(groupOut)crew.step(part,!run.walk);measureSkill(run,part);
 if(run.line&&run.timing&&run.s>run.length+10&&!verdict){run.timing=false;finishCard('Missed the finish flags')}
 tracks.update(run);left-=part}pace.sample(run);positionRider(dt);updateHUD();if(signalLeft>0&&((signalLeft-=dt)<=0))$('signal').textContent='';if(windGain&&sound){const p=run.coords(run.s,run.l);groundSound(run,dt,hardscape.surfaceAt(p.x,p.z)==='concrete');windGain.gain.setTargetAtTime(.016+Math.abs(run.v)*.005,audio.currentTime,.15);windFilter.frequency.value=380+Math.abs(run.v)*75}}
 else positionRider(dt);
 fieldActivity.step(Math.min(.5,elapsed),camera.position);trail(dt);hill.step(dt,camera.position);drawFrame()
}
let aerialView=false,streetAt=()=>'',streetLabel='',lastStreetCheck=-1;
const look={yaw:0,pitch:0,id:null,x:0,y:0};
const viewport=$('view');
viewport.addEventListener('pointerdown',e=>{if(!['menu','play'].includes(phase)||!e.isPrimary)return;look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;viewport.setPointerCapture(e.pointerId)});
viewport.addEventListener('pointermove',e=>{if(e.pointerId!==look.id)return;look.yaw-=(e.clientX-look.x)*.007;look.pitch=clamp(look.pitch+(e.clientY-look.y)*.003,-.48,1.12);look.x=e.clientX;look.y=e.clientY});
viewport.addEventListener('lostpointercapture',()=>{look.id=null});
viewport.addEventListener('dblclick',()=>{look.yaw=look.pitch=0});
async function start(){
 let glCanvas=$('view'),options={alpha:false,antialias:true,powerPreference:'high-performance'};let gl=glCanvas.getContext('webgl2',options)||glCanvas.getContext('webgl',options);if(gl){renderer=new T.WebGLRenderer({canvas:glCanvas,context:gl,...options});renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=T.SRGBColorSpace;}
 camera=new T.PerspectiveCamera(57,1,.12,3800);scene=new T.Scene();scene.fog=new T.FogExp2(0xb7c9d9,.00062);
 scene.add(new T.HemisphereLight(0xf3f7ff,0x959587,1.55));let sun=new T.DirectionalLight(0xfff0d6,1.42);sun.position.set(-70,105,-50);scene.add(sun);
 const loadJson=async path=>{let r=await fetch(path);if(!r.ok)throw Error(path);return r.json()};
 const texLoader=new T.TextureLoader();
 const [survey,texture,landmarks,dem,footprints,regionTex,turf,sky,surface,districtRoofs]=await Promise.all([
  loadJson('terrain.json'),texLoader.loadAsync('geo/campus.webp'),loadJson('landmarks.json'),
  loadJson('geo/neighborhood.json'),loadJson('geo/footprints.json'),texLoader.loadAsync('geo/neighborhood.jpg'),
  texLoader.loadAsync('geo/turf-detail.jpg'),texLoader.loadAsync('geo/sky.jpg'),loadSurface(),loadDistrictRoofs()
 ]);
 const data=shapeCourse(survey,tall),region=prepareNeighborhood(dem,footprints,data);
 data.roamWidth=region.width;data.roamDepth=region.depth;terrain=data;
 texture.colorSpace=regionTex.colorSpace=sky.colorSpace=T.SRGBColorSpace;sky.wrapS=T.RepeatWrapping;turf.wrapS=turf.wrapT=T.RepeatWrapping;
 region.datumOffset=survey.finishElevation-data.finishElevation;
 hardscape=await loadHardscape(region.floor);
 const assets={hardscape,districtRoofs,region,regionImage:regionTex.image,turf,sky,surface,datumOffset:survey.finishElevation-data.finishElevation};
 if(renderer){
  texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());turf.anisotropy=Math.min(4,texture.anisotropy);regionTex.anisotropy=texture.anisotropy;
  assets.district=addNeighborhood(scene,region,regionTex,districtRoofs);
  hill=createHill(scene,data,texture,landmarks,assets);
 }else hill=createCanvasHill($('view'),data,texture.image,landmarks,assets);
 hill.floor=(x,z)=>region.floor(x,z)+hardscape.heightAt(x,z);
 streetAt=setupNeighborhoodMap(data,texture.image,()=>run&&run.coords(run.s,run.l),regionTex.image);
 $('mapbtn').addEventListener('click',()=>{clearInput();$('hillProfile').disabled=phase!=='menu';$('slalom').disabled=phase!=='menu';if(sound)windGain.gain.setTargetAtTime(0,audio.currentTime,.08)});
 function visitOnFoot(x,z,dx,dz){
  if(!$('mapview').hidden)$('mapclose').click();pickup?.leave(false);clearInput();sendoff=0;setPhase('play');pick(mode,true);
  groupOut=false;run.line=null;run.showFlags=false;gateGroup.visible=false;run.timing=false;
  run.placeOnFoot(x,z,dx,dz);
  aerialView=false;$('overlook').textContent='Aerial view';$('overlook').setAttribute('aria-pressed','false');
  lastStreetCheck=-1;signalLeft=0;$('signal').textContent='';refreshControls();positionRider(0,true);updateHUD();drawFrame();
 };
 $('walkCrest').disabled=false;$('walkCrest').onclick=()=>visitOnFoot(terrain.start.x,terrain.start.z,terrain.finish.x-terrain.start.x,terrain.finish.z-terrain.start.z);
 $('visitTree').onclick=()=>visitOnFoot(-61.5,98.9,drewsPoint[0]+61.5,drewsPoint[1]-98.9);
 for(const name of ['soccer','golf'])$('visit-'+name).onclick=()=>{
  const p=fieldVisits[name],target=name==='soccer'?fieldActivity.game.soccerBall:fieldActivity.game.golfFocus;
  visitOnFoot(p.x,p.z,target.x-p.x,target.z-p.z);
 };
 $('hillProfile').value=tall?'tall':'survey';
 $('hillProfile').onchange=e=>{const url=new URL(location.href);if(e.target.value==='tall')url.searchParams.set('hill','tall');else url.searchParams.delete('hill');location.assign(url)};
 $('slalom').checked=flags;$('slalom').onchange=e=>{selectLevel(e.target.checked?stageMax():-1);pick(mode,true)};
 pace=makePace(scene,!!renderer);friends=createFriends(scene,!!renderer);excursion=createExcursionActors(T,scene,!!renderer);
 blocked=buildingCollision({buildings:schoolBuildings(landmarks.buildings)},terrain,hill.floor,region.buildings);tracks=makeTracks(scene,hill.floor,!!renderer);
 $('overlook').hidden=false;$('overlook').onclick=()=>{aerialView=!aerialView;look.pitch=0;$('overlook').setAttribute('aria-pressed',aerialView);$('overlook').textContent=aerialView?'Rider view':'Aerial view';if(phase==='paused'){positionRider(0,true);drawFrame()}};
 const stamp=document.createElement('canvas');stamp.width=stamp.height=64;let c=stamp.getContext('2d'),grad=c.createRadialGradient(32,32,1,32,32,31);grad.addColorStop(0,'rgba(24,29,20,.95)');grad.addColorStop(1,'rgba(24,29,20,0)');c.fillStyle=grad;c.fillRect(0,0,64,64);shadow=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(stamp),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));scene.add(shadow);
 dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(36*3),3));dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffe2ba,size:.10,transparent:true,opacity:.56,depthWrite:false}));dust.frustumCulled=false;scene.add(dust);
 fieldActivity=createFieldActivity(scene,hill.floor,!!renderer);fieldActivity.step(0,new T.Vector3(terrain.start.x,0,terrain.start.z));
 pickup=createPickup({game:fieldActivity.game,camera,floor:hill.floor,tone,
  walkPosition:()=>run.coords(run.s,run.l),
  place:(x,z,dx,dz)=>run.placeOnFoot(x,z,dx,dz),
  begin(){clearInput();hideResult();groupOut=false;run.showFlags=false;gateGroup.visible=false;
   $('signal').textContent='';shadow.visible=rider.group.visible=dust.visible=false;
   excursion.update({time:age});fieldInterface(true);
   if(windGain)windGain.gain.setTargetAtTime(0,audio.currentTime,.08);
  },
  end(){clearInput();look.yaw=look.pitch=0;aerialView=false;$('overlook').textContent='Aerial view';$('overlook').setAttribute('aria-pressed','false');$('overlook').hidden=false;
   setPhase('play');refreshControls();lastStreetCheck=-1;updateHUD();positionRider(0,true)}
 });
 paperMeet=createPaperMeet({scene,camera,floor:hill.floor,roofAt:blocked.roofAt,data:terrain,useGL:!!renderer,tall,chime:tone,leave:leavePaper,
  airSound(speed){if(windGain&&sound){windGain.gain.setTargetAtTime(speed*.10,audio.currentTime,.16);windFilter.frequency.value=540+speed*950}}});
 $('paperEntry').disabled=false;$('paperEntry').onclick=startPaper;
 makeIcons();function resize(){renderer?.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();if(phase==='paper')paperMeet.resizing();else if(pickup?.active)pickup.update(0);else if(run)positionRider(0,true);if(phase==='result'||phase==='paused')drawFrame()}resize();addEventListener('resize',resize);
 setPhase('menu');pick('cardboard');$('drop').disabled=false;$('drop').textContent='Drop in';if(new URL(location.href).searchParams.get('activity')==='paper')startPaper();requestAnimationFrame(animate)
}
start().catch(e=>{console.error(e);$('error').hidden=false;$('error').textContent='The hill could not load. Refresh to try again.'});
