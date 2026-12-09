import {redNums} from './engine.js';
import {symbols} from './play.js';
const eu=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const us=[0,28,9,26,30,11,7,20,32,17,5,22,34,15,3,24,36,13,1,'00',27,10,25,29,12,8,19,31,18,6,21,33,16,4,23,35,14,2];
export function wheel(id,number,spinning=false){
 const nums=id==='euro'?eu:us,step=360/nums.length,index=Math.max(0,nums.indexOf(number));
 const bg=nums.map((n,i)=>(Number(n)===0?'#1b6a55':redNums.includes(n)?'#9d3846':'#25222b')+' '+(i*step)+'deg '+((i+1)*step)+'deg').join(',');
 const sectors=nums.map((n,i)=>'<i style="--a:'+i*step+'deg">'+n+'</i>').join('');
 return '<div class="rotor"><div class="pointer"></div><div class="disc" style="--turn:'+(-index*step)+'deg;background:conic-gradient(from '+(-step/2)+'deg,'+bg+')">'+sectors+'</div><div class="hub"><small>POCKET</small><strong>'+(spinning?'•':number??'—')+'</strong></div></div>';
}
export function reels(id,out=[0,0,0]){
 return '<div class="cabinet"><div class="marquee"><span>✦</span> '+({royal:'ROYAL SEVENS',fruit:'ORCHARD GOLD',neon:'NEON DIAMONDS'})[id]+' <span>✦</span></div><div class="windows">'+out.map((n,i)=>{
 const sy=symbols[id];const vals=Array.from({length:8},(_,j)=>sy[(n+j+i+1)%6]).concat(sy[n]);return '<div class="slotwindow"><div class="strip" style="--run:'+(.55+.18*i)+'s">'+vals.map(v=>'<span>'+v+'</span>').join('')+'</div></div>';
 }).join('')+'</div><div class="payline">◆ &nbsp; PAYLINE &nbsp; ◆</div></div>';
}
const pips=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
function die(n,i){return '<div class="ruby" style="--tilt:'+(i%2?9:-11)+'deg" aria-label="Die '+n+'">'+Array.from({length:9},(_,j)=>'<i class="'+(pips[n-1].includes(j)?'pip':'')+'"></i>').join('')+'</div>';}
export function dice(values){return '<div class="tray">'+values.map(die).join('')+'</div>';}
