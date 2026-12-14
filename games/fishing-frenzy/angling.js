function transition(next){clearCrank();phase=next;elapsed=0;action.dataset.phase=phase;held=false;updateUI()}
function log(message){$('notice').hidden=false;$('notice').textContent=message;noticeTime=4}
function updateUI(){
 const fight=phase==='fight',danger=fight&&loadPct>=80;
 const aiming=phase==='charge', hit=aiming&&precision(rangeAt(power));
 const heads={ready:names[state.selectedSpot],charge:hit?'Release now!':'Loading the rod',flight:quality===2?'Bullseye!':quality?'On the school':'Casting',wait:'Watch the float',strike:'Float down!',fight:danger?(held||winding()?'Stop reeling!':'Ease the drag'):stamina<=0?'Fish tired · reel in':surging?'Run! Let it pull':'Reel now'};
 const tips={ready:matchMedia('(pointer: coarse)').matches?'Flick up at a school or tap to aim, then hold Cast.':'Aim with a click or ← →. Hold Space and release over a school.',charge:Math.round(rangeAt(power))+' m  ·  '+(hit?'Fish in range':'Match the ripples'),flight:quality?'Faster bite · bigger fish':'',wait:'Set the hook as the red tip dives.',strike:'Flick up or set the hook now.',fight:Math.ceil(meters)+' m out  ·  '+Math.round(loadPct)+'% tension  ·  '+Math.ceil(stamina*100)+'% energy'};
 const headline=$('headline'), hint=$('hint');
 if(headline.textContent!==heads[phase])headline.textContent=heads[phase];
 if(hint.textContent!==tips[phase])hint.textContent=tips[phase];
 headline.classList.toggle('strain',danger);
 $('readout').dataset.mood=danger?'hot':hit||fight&&!surging?'go':'idle';
 $('power').style.width=clamp(fight?loadPct:power*100,0,100)+'%';
 $('gauge').hidden=!fight&&!aiming;
 $('energy').hidden=!fight;
 $('energyFill').style.width=stamina*100+'%';
 const caption=({ready:'Hold to cast',charge:'Release',flight:'Casting',wait:'Retrieve',strike:'Set hook',fight:'Hold to reel'})[phase];
 if(action.textContent!==caption)action.textContent=caption;
 $('meter').value=fight?loadPct:power*100;
 wheel.hidden=!fight;$('dragLabel').hidden=!fight;$('spot').disabled=phase!=='ready';
 const wallet='Level '+state.level+'   /   '+money(state.credits);
 if($('wallet').textContent!==wallet)$('wallet').textContent=wallet;
}
function startAction(){
 if(document.querySelector('dialog[open]'))return;
 if(phase==='ready'){power=0;transition('charge');held=true}
 else if(phase==='strike'){cleanHook=elapsed<.62;stamina=cleanHook?.76:1;loadPct=24;swim=0;run=0;surging=false;
 transition('fight');log(cleanHook?'Quick set!  −24% fish energy':'Hook set · wind between runs');tone(530,.09);navigator.vibrate?.(32)}
 else if(phase==='fight'){held=true}
 else if(phase==='wait'){transition('ready');log('Line retrieved.')}
}
function letGo(){
 if(phase==='charge'){castRange=meters=rangeAt(power);quality=precision(castRange);fish=chooseFish(quality);paintFish(fish);schoolTurn++;cleanHook=false;transition('flight');tone(170,.14)}
 held=false;
}
function tone(f,d){if(!sound)return;let o=sound.createOscillator(),g=sound.createGain();o.connect(g);g.connect(sound.destination);o.frequency.setValueAtTime(f,sound.currentTime);o.frequency.exponentialRampToValueAtTime(f*.55,sound.currentTime+d);g.gain.setValueAtTime(.045,sound.currentTime);g.gain.exponentialRampToValueAtTime(.001,sound.currentTime+d);o.start();o.stop(sound.currentTime+d)}
let sound,lastClick=0;
function wake(){try{sound??=new AudioContext();if(sound.state==='suspended')sound.resume().catch(()=>{})}catch{}}
function beep(){tone(480,.1)}
function land(){
 const f={name:fish.name,weight:fish.weightKg,color:fish.color,value:fish.value,rare:fish.rare,id:fish.id};
 state.caught.push(f);state.leaderboard.push(f);state.leaderboard.sort((a,b)=>b.weight-a.weight);state.leaderboard=state.leaderboard.slice(0,10);
 state.score+=Math.round(f.value+f.weight*10);state.xp+=Math.round(f.value/2+f.weight*4);
 while(state.xp>=state.level*80){state.xp-=state.level*80;state.level++}
 state.rodHealth=Math.max(5,state.rodHealth-.4/equipped('rods').durability);save();transition('ready');$('notice').hidden=true;noticeTime=0;tone(860,.22);showCatch(f);globalThis.CabinetRecords?.score()
}
function tick(dt){
 time+=dt;elapsed+=dt;if(noticeTime>0){noticeTime-=dt;if(noticeTime<=0)$('notice').hidden=true}
 if(phase==='charge')power=(1-Math.cos(Math.min(elapsed/1.65,1)*Math.PI))/2;
 if(phase==='flight'&&elapsed>.7){transition('wait');let habitat=aim<.31||aim>.69; biteAt=(habitat?2.1:3.5)+Math.random()*2.6; if(quality)biteAt=quality===2?1.3:1.9; biteAt/=spots[state.selectedSpot].bite*(1+equipped('lures').bite);tone(105,.13)}
 if(phase==='wait'&&elapsed>biteAt){transition('strike');tone(360,.075);navigator.vibrate?.([40,40,55])}
 if(phase==='strike'&&elapsed>2){transition('ready');log('Missed the bite. Cast again.')}
 if(phase==='fight'){
 // The run starts with a warning crest, then falls off as steady pressure tires the fish.
 swim+=dt*(.86+fish.fight*.113);
 const wave=(1-Math.cos(swim*1.71))*.5;
 run=wave*(.18+.82*Math.sqrt(stamina));
 const rising=run>.42;
 if(rising&&!surging){tone(264,.14);navigator.vibrate?.(23)}
 surging=rising;
 const pull=.1+Math.pow(run,1.45)*(.95+fish.fight*.47);
 const wind=held?1:winding();
 const strength=equipped('lines').strength;
 const target=(7+pull*(17+drag*44)+Math.min(1.4,wind)*(19+drag*43))/strength;
 loadPct+=(target-loadPct)*(1-Math.exp(-dt*3.7));
 if(held){spoolAngle+=dt*6;wheel.style.setProperty('--angle',spoolAngle+'rad')}
 if(wind>.05&&time-lastClick>.17){tone(145+45*run,.035);lastClick=time}
 const pressure=clamp((loadPct-12)/32,0,1)*(.53+drag);
 stamina=Math.max(0,stamina-dt*pressure/(3.4+fish.fight*1.85));
 const speed=wind*equipped('reels').speed*(2.6+drag*4.3)*(.75+.25*state.rodHealth/100);
 meters=clamp(meters+dt*(pull*(1-drag)*1.42-speed*Math.max(.03,1-.74*pull)),0,rangeAt(1)+14);
 if(loadPct>=100){transition('ready');log('Line snapped. Stop winding on runs or lower drag.');tone(90,.18)}
 else if(meters>=rangeAt(1)+14){transition('ready');log('Out of line! Wind between runs.');tone(90,.18)}
 else if(meters<=0)land();
 }
 updateUI();draw()
}
function frame(t){if(!document.hidden&&!document.querySelector('dialog[open]'))tick(Math.min(.055,(t-stamp)/1000));stamp=t;requestAnimationFrame(frame)}
load();if(!names[state.selectedSpot])state.selectedSpot='lake';
$('spot').value=state.selectedSpot;$('spot').onchange=e=>{state.selectedSpot=e.target.value;terrain();save();updateUI();canvas.focus({preventScroll:true})};
$('drag').oninput=e=>{drag=Number(e.target.value)/100};

action.onpointerdown=e=>{e.preventDefault();wake();action.setPointerCapture(e.pointerId);startAction()};
action.onpointerup=letGo;action.onpointercancel=()=>{if(phase==='charge')transition('ready');held=false};
action.onclick=e=>{if(e.detail===0&&!e.pointerType){if(phase==='charge'||held)letGo();else startAction()}};
addEventListener('keydown',e=>{if(e.code==='Space'&&e.target.matches?.('button:not(#action):focus-visible'))return;
 if(document.querySelector('dialog[open]')||(e.target.tagName==='SELECT'||(e.target.tagName==='INPUT'&&e.code!=='Space')))return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat){wake();startAction()}}
 if(phase==='ready'&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();aim=clamp(aim+(e.key==='ArrowRight'?.035:-.035),.08,.92)}
});
addEventListener('keyup',e=>{if(e.code==='Space'&&(phase==='charge'||held)){e.preventDefault();letGo()}});
addEventListener('blur',()=>{held=false;if(phase==='charge')transition('ready')});
for(const [id,panel,render] of [['bag','backpack',renderBackpack],['store','shop',renderShop]]){
 $(id).onclick=()=>{held=false;if(phase==='charge')transition('ready');render();$(panel).showModal()};$('close-'+panel).onclick=()=>$(panel).close()
}
resize();addEventListener('resize',resize);transition('ready');requestAnimationFrame(frame);
