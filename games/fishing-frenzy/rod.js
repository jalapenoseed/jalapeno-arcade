const wheel=$('reel-wheel');
let spoolAngle=0, crankSpeed=0, crankId=null, lastAngle=null, lastTurn=0, swipe=null;
function clearCrank(){crankId=null;lastAngle=null;crankSpeed=0}
function winding(){
 if(crankId===null || performance.now()-lastTurn>180)return 0;
 return crankSpeed;
}
function onWheel(e){
 const rect=wheel.getBoundingClientRect();
 const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
 if(Math.hypot(x,y)<rect.width*.15){lastAngle=null;return}
 const angle=Math.atan2(y,x),now=performance.now();
 if(lastAngle!==null){
 const change=Math.atan2(Math.sin(angle-lastAngle),Math.cos(angle-lastAngle));
 const dt=Math.max(.014,(now-lastTurn)/1000);
 spoolAngle+=change;
 crankSpeed=Math.min(2,Math.abs(change)/dt/5);
 wheel.style.setProperty('--angle',spoolAngle+'rad');
 }
 lastAngle=angle;lastTurn=now
}
wheel.onpointerdown=e=>{if(crankId!==null)return;wake();crankId=e.pointerId;wheel.setPointerCapture(e.pointerId);onWheel(e)};
wheel.onpointermove=e=>{if(crankId===e.pointerId)onWheel(e)};
wheel.onlostpointercapture=clearCrank;
canvas.onpointerdown=e=>{
 if(swipe||phase!=='ready'&&phase!=='strike')return;
 wake();swipe={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};
 canvas.setPointerCapture(e.pointerId);
 if(phase==='ready')aim=clamp(e.clientX/w,.08,.92);
};
canvas.onpointermove=e=>{
 if(!swipe||swipe.id!==e.pointerId||phase!=='ready')return;
 aim=clamp(e.clientX/w,.08,.92)
};
canvas.onpointerup=e=>{
 if(!swipe||swipe.id!==e.pointerId)return;
 const rise=swipe.y-e.clientY,dt=Math.max(45,performance.now()-swipe.t);
 swipe=null;
 if(rise<24)return;
 if(phase==='strike'){startAction();return}
 if(phase==='ready'&&rise/dt>.12)flickCast(clamp(rise/h*1.15+rise/dt*.29,.06,1));
};
canvas.onlostpointercapture=()=>{swipe=null};
function flickCast(strength){transition('charge');power=strength;letGo();navigator.vibrate?.(18)}
let motionEnabled=false;
const motionButton=$('motion');
motionButton.hidden=!('DeviceMotionEvent' in window)||!matchMedia('(pointer: coarse)').matches;
motionButton.onclick=async()=>{
 if(motionEnabled){motionEnabled=false;motionButton.textContent='Motion off';return}
 try{
 if(typeof DeviceMotionEvent.requestPermission==='function'&&await DeviceMotionEvent.requestPermission()!=='granted'){log('Motion permission declined. Swipe up to cast.');return}
 motionEnabled=true;motionButton.textContent='Motion on';log('Aim, then give your phone a short forward flick.')
 }catch{log('Motion unavailable. Swipe up to cast.')}
};
let previousKick=0;
addEventListener('devicemotion',e=>{
 if(!motionEnabled||document.hidden||document.querySelector('dialog[open]')||phase!=='ready'){previousKick=0;return}
 const a=e.acceleration,turn=e.rotationRate;
 if(!a)return;
 const kick=Math.hypot(a.y||0,a.z||0),rotation=Math.max(Math.abs(turn?.alpha||0),Math.abs(turn?.beta||0));
 if(kick>8&&previousKick<=8&&(rotation>35||kick>14))flickCast(clamp(kick/26,.2,1));
 previousKick=kick
});
addEventListener('blur',()=>{swipe=null;clearCrank()});
