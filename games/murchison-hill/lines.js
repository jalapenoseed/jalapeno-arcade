// Each route crosses the surveyed west bank. The offsets are metres to the
// rider's right. Gates, objectives and best times belong to a single route.
export const lines={
 cardboard:[
  {name:'First tracks',tip:'Thread two of the three gates, then cross the field finish.',lanes:[-2,7,-8],width:5.5,need:2},
  {name:'Fold & tuck',tip:'Hit three gates and hold Tuck for two seconds above 8 mph.',lanes:[-5,3,8,-1],width:4.8,need:3,skill:'tuck'},
  {name:'The cardboard derby',tip:'Sweep both sides of the bank. Clear all four gates in 16 seconds.',lanes:[5,-5,6,-3],width:4.6,need:4,limit:16}
 ],
 bike:[
  {name:'After-school lap',tip:'Ride through two gates and across the field finish.',lanes:[3,-4,3],width:5.4,need:2},
  {name:'Chalk hop',tip:'Hop through any gate and hit three on the way down.',lanes:[-5,4,-3,6],width:4.7,need:3,skill:'hop'},
  {name:'Thread the needle',tip:'Pedal out of the turns. Clear four gates in 14 seconds.',lanes:[-7,8,-7,4],width:3.9,need:4,limit:14}
 ],
 glider:[
  {name:'Over the oval',tip:'Fly through two air rings, then cross the finish line.',lanes:[2,-4,4],width:6.8,need:2},
  {name:'Low pass',tip:'Dive through one air ring and hit three before the finish.',lanes:[-3,4,-4,4],width:6,need:3,skill:'dive'},
  {name:'Wing tips',tip:'Bank through four air rings and cross the line in 20 seconds.',lanes:[-6,6,-5,3],width:5.5,need:4,limit:20}
 ],
 lid:[
  {name:'Snow day',tip:'Steer the lid through two flag gates and onto the field.',lanes:[-3,4,-2],width:5.7,need:2},
  {name:'Heel turn',tip:'Drag a heel while steering for half a second. Hit three gates.',lanes:[4,-5,6,-3],width:5.2,need:3,skill:'heel'},
  {name:'Last bell slide',tip:'Catch each turn on the ice. Clear four gates in 17 seconds.',lanes:[-5,7,-6,3],width:4.5,need:4,limit:17}
 ]
};
export function setLine(run,line){
 const fractions=line.lanes.length===3?[.23,.49,.78]:[.19,.41,.64,.84];
 run.gates.splice(0,run.gates.length,...line.lanes.map((l,i)=>{
  const s=run.length*fractions[i];
  const air=run.mode==='glider'?Math.max(2,1.6+run.ground(0,0)-run.ground(s,l)-s*.08):0;
  return {s,l,w:line.width,air,status:0};
 }));
 run.line=line;run.skillTime=0;run.diveGate=false;
}
export function measureSkill(run,dt){
 if(!run.timing||!run.line||!run.action||run.walk)return;
 if(run.line.skill==='tuck'&&run.v>=3.58)run.skillTime+=dt;
 if(run.line.skill==='heel'&&Math.abs(run.roll)>.25&&run.v>2.5)run.skillTime+=dt;
}
export function skillDone(r){
 switch(r.line?.skill){
 case 'hop':return r.hops>0;
 case 'dive':return r.diveGate;
 case 'heel':return r.skillTime>=.5;
 case 'tuck':return r.skillTime>=2;
 default:return true;
 }
}
export function resultFor(r){
 const goals=[];
 if(r.hits<r.line.need)goals.push((r.line.need-r.hits)+' more '+(r.line.need-r.hits===1?'gate':'gates'));
 if(!skillDone(r))goals.push({tuck:'2 seconds tucked',hop:'a hop through a gate',dive:'a dive through a ring',heel:'a half-second heel turn'}[r.line.skill]);
 if(r.line.limit&&r.elapsed>r.line.limit)goals.push('a finish under '+r.line.limit+'s');
 return {cleared:!goals.length,goals};
}
export function readBook(store,key){
 let raw={};try{raw=JSON.parse(store.getItem(key))||{}}catch{}
 const book={};
 for(const [mode,routes] of Object.entries(lines))for(const party of (mode==='cardboard'?['','-crew']:[''])){
  for(let i=0;i<routes.length;i++){
   const k=mode+party+'.'+i,entry=raw[k];
   if(entry&&Number.isFinite(entry.time)&&entry.time>0){
    const path=Array.isArray(entry.path)&&entry.path.length<=360&&entry.path.every(p=>Array.isArray(p)&&p.length===4&&p.every(Number.isFinite))?entry.path:[];
    book[k]={time:entry.time,path};
   }
  }
 }
 return book;
}
export function unlocked(book,mode,party){
 let i=0;while(i<lines[mode].length-1&&(book[mode+party+'.'+i]||(mode==='cardboard'&&(book['cardboard.'+i]||book['cardboard-crew.'+i]))))i++;return i;
}
