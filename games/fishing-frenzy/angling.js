function transition(next){clearCrank();phase=next;elapsed=0;action.dataset.phase=phase;held=false;updateUI()}
function log(message){$('notice').hidden=false;$('notice').textContent=message;noticeTime=4}
function updateUI(){
 const fight=phase==='fight',running=fight&&run>.54;
 const danger=fight&&loadPct>=82;
 const heads={ready:names[state.selectedSpot],charge:'Loading the rod',flight:'Casting',wait:'Watch the float',strike:'Float down!',fight:danger?'Ease the drag':running?'Fish running':'Wind in line'};
 const tips={ready:'Flick up on the water to cast. A faster flick goes farther.',charge:Math.round(8+power*37)+' m cast',flight:'',wait:'Look for the red tip to dive.',strike:'Flick up or tap Set hook.',fight:Math.round(meters)+' m out  /  '+Math.round(loadPct)+'% tension / Turn the reel'};
 const headline=$('headline'), hint=$('hint');
 if(headline.textContent!==heads[phase])headline.textContent=heads[phase];
 if(hint.textContent!==tips[phase])hint.textContent=tips[phase];
 headline.classList.toggle('strain',danger);
 action.textContent=({ready:'Hold to cast',charge:'Release',flight:'Casting',wait:'Retrieve',strike:'Set hook',fight:'Hold to reel'})[phase];
 $('meter').hidden=phase!=='charge'&&!fight;$('meter').value=fight?loadPct:power*100;
 wheel.hidden=!fight;$('dragLabel').hidden=!fight;$('spot').disabled=phase!=='ready';
 $('wallet').textContent='Level '+state.level+'   /   '+money(state.credits);
}
function startAction(){
 if(document.querySelector('dialog[open]'))return;
 if(phase==='ready'){power=0;transition('charge');held=true}
 else if(phase==='strike'){loadPct=24;swim=0;run=0;transition('fight');log('Hook set. Ease off when the fish runs.');tone(530,.09)}
 else if(phase==='fight'){held=true}
 else if(phase==='wait'){transition('ready');log('Line retrieved.')}
}
function letGo(){
 if(phase==='charge'){castRange=meters=(8+37*power)*equipped('rods').power;fish=chooseFish();transition('flight');tone(170,.14)}
 held=false;
}
function tone(f,d){if(!sound)return;let o=sound.createOscillator(),g=sound.createGain();o.connect(g);g.connect(sound.destination);o.frequency.setValueAtTime(f,sound.currentTime);o.frequency.exponentialRampToValueAtTime(f*.55,sound.currentTime+d);g.gain.setValueAtTime(.045,sound.currentTime);g.gain.exponentialRampToValueAtTime(.001,sound.currentTime+d);o.start();o.stop(sound.currentTime+d)}
let sound,lastClick=0;
function wake(){try{sound??=new AudioContext();if(sound.state==='suspended')sound.resume().catch(()=>{})}catch{}}
function beep(){tone(480,.1)}
function land(){
 const f={name:fish.name,weight:fish.weightKg,color:fish.color,value:fish.value,rare:fish.rare,id:fish.id};
 state.caught.push(f);globalThis.CabinetRecords?.score();state.leaderboard.push(f);state.leaderboard.sort((a,b)=>b.weight-a.weight);state.leaderboard=state.leaderboard.slice(0,10);
 state.score+=Math.round(f.value+f.weight*10);state.xp+=Math.round(f.value/2+f.weight*4);
 while(state.xp>=state.level*80){state.xp-=state.level*80;state.level++}
 state.rodHealth=Math.max(5,state.rodHealth-.4);save();transition('ready');log('Landed '+f.name+'  /  '+f.weight+' kg  /  '+money(f.value)+' in your creel');noticeTime=8;tone(860,.22);showCatch(f)
}
function tick(dt){
 time+=dt;elapsed+=dt;if(noticeTime>0){noticeTime-=dt;if(noticeTime<=0)$('notice').hidden=true}
 if(phase==='charge')power=(1-Math.cos(Math.min(elapsed/1.3,1)*Math.PI))/2;
 if(phase==='flight'&&elapsed>.7){transition('wait');let habitat=aim<.31||aim>.69; biteAt=(habitat?2.1:3.5)+Math.random()*2.6; biteAt/=spots[state.selectedSpot].bite*(1+equipped('lures').bite);tone(105,.13)}
 if(phase==='wait'&&elapsed>biteAt){transition('strike');tone(360,.075)}
 if(phase==='strike'&&elapsed>2){transition('ready');log('Missed the bite. Cast again.')}
 if(phase==='fight'){
 swim+=dt*(.85+fish.fight*.16);run=(1+Math.sin(swim*1.83-.8))/2;
 const pull=run>.54?run*(.8+fish.fight*.32):.15;
 const wind=held?1:winding();
 const target=10+pull*(19+drag*44)+(Math.min(1.4,wind)*(18+drag*39));
 loadPct+=(target/equipped('lines').strength-loadPct)*(1-Math.exp(-dt*2));
 if(wind>.05&&time-lastClick>.22){tone(145+45*run,.035);lastClick=time}
 if(wind>0)meters-=dt*wind*equipped('reels').speed*(2.3+drag*3.5)*(1-.71*pull)*(.75+.25*state.rodHealth/100);
 meters+=dt*pull*(1-drag)*1.35;
 if(loadPct>99){transition('ready');log('Line snapped. Ease the drag or release the reel on a run.');tone(90,.18)}
 else if(meters<=0)land();
 }
 updateUI();draw()
}
function frame(t){if(!document.hidden&&!document.querySelector('dialog[open]'))tick(Math.min(.055,(t-stamp)/1000));stamp=t;requestAnimationFrame(frame)}
load();if(!names[state.selectedSpot])state.selectedSpot='lake';
$('spot').value=state.selectedSpot;$('spot').onchange=e=>{state.selectedSpot=e.target.value;terrain();save();updateUI()};
$('drag').oninput=e=>{drag=Number(e.target.value)/100};

action.onpointerdown=e=>{e.preventDefault();wake();action.setPointerCapture(e.pointerId);startAction()};
action.onpointerup=letGo;action.onpointercancel=()=>{if(phase==='charge')transition('ready');held=false};
action.onclick=e=>{if(e.detail===0&&e.pointerType===undefined){if(phase==='charge')letGo();else startAction()}};
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||(e.target.tagName==='SELECT'||(e.target.tagName==='INPUT'&&e.code!=='Space')))return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat){wake();startAction()}}
 if(phase==='ready'&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();aim=clamp(aim+(e.key==='ArrowRight'?.035:-.035),.08,.92)}
});
addEventListener('keyup',e=>{if(e.code==='Space'){e.preventDefault();letGo()}});
addEventListener('blur',()=>{held=false;if(phase==='charge')transition('ready')});
for(const [id,panel,render] of [['bag','backpack',renderBackpack],['store','shop',renderShop]]){
 $(id).onclick=()=>{held=false;render();$(panel).showModal()};$('close-'+panel).onclick=()=>$(panel).close()
}
resize();addEventListener('resize',resize);transition('ready');requestAnimationFrame(frame);
