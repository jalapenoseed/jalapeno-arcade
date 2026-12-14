const fishPaint={
 Bluegill:['#394f41','#64836d','#f2ac5e',1.35],Perch:['#4c5534','#9caa4e','#e9cd85',1],
 Trout:['#46584b','#b28585','#ede1bc',.85],Bass:['#394936','#8b9967','#eee2b6',1.07],
 Catfish:['#343d41','#717269','#cfc5a7',.85],Salmon:['#335556','#889c98','#e3d2b8',.87],
 'Golden Carp':['#665334','#c2a047','#f5da8e',1.18]
};
const specimenArt=$('specimen');
function paintFish(f){
 const g=specimenArt.getContext('2d');
 g.clearRect(0,0,640,280);g.save();g.translate(320,138);
 if(f.name==='Ancient Boot'){
 g.fillStyle='#71543c';g.beginPath();g.moveTo(-75,-74);g.lineTo(8,-68);g.lineTo(15,0);g.quadraticCurveTo(137,8,116,48);g.lineTo(-86,49);g.closePath();g.fill();
 g.fillStyle='#352d24';g.fillRect(-88,43,205,11);
 for(let i=0;i<4;i++){g.fillStyle='#c19d6b';g.fillRect(-18,-51+13*i,33,4)}
 }else{
 const [back,mid,belly,depth]=fishPaint[f.name]||fishPaint.Bass;
 g.scale(1,depth);
 function fin(points){g.beginPath();for(const [i,p] of points.entries())i?g.lineTo(...p):g.moveTo(...p);g.closePath();g.fillStyle=mid;g.fill();g.strokeStyle=back;g.lineWidth=2;g.stroke()}
 fin([[-154,-6],[-235,-52],[-220,0],[-235,46],[-151,10]]);
 fin([[-92,-34],[-40,-84],[-36,-68],[-22,-81],[-18,-62],[0,-75],[9,-55],[53,-41]]);
 fin([[-55,30],[-83,73],[-15,43]]);
 g.beginPath();g.moveTo(-165,0);g.bezierCurveTo(-115,-43,18,-80,112,-42);g.bezierCurveTo(152,-38,193,-9,197,1);g.lineTo(172,5);g.lineTo(189,10);g.bezierCurveTo(108,65,5,63,-99,25);g.closePath();
 const coat=g.createLinearGradient(0,-60,0,51);coat.addColorStop(0,back);coat.addColorStop(.49,mid);coat.addColorStop(1,belly);g.fillStyle=coat;g.fill();g.save();g.clip();
 for(let i=0;i<195;i++){let x=-149+(i*97%298),y=-54+(i*41%100);g.fillStyle=f.name==='Trout'||f.name==='Salmon'?'#342e2f88':'#fff5c332';g.beginPath();g.ellipse(x,y,2.5,1.5,0,0,Math.PI*2);g.fill()}
 if(f.name==='Perch'||f.name==='Bluegill'){for(let i=0;i<7;i++){g.fillStyle='#283e3490';g.beginPath();g.moveTo(-117+i*32,-54);g.lineTo(-103+i*32,-52);g.lineTo(-97+i*32,11+i%3*5);g.fill()}}
 if(f.name==='Bass'){g.fillStyle='#31443199';g.fillRect(-150,-2,242,8)}
 g.restore();fin([[64,8],[10,41],[43,12]]);
 g.beginPath();g.moveTo(104,-32);g.quadraticCurveTo(73,3,100,32);g.strokeStyle=back;g.stroke();
 for(const [r,c] of [[10,'#ccb877'],[6,'#14272a'],[2,'#fff']]){g.fillStyle=c;g.beginPath();g.arc(149,-16,r,0,Math.PI*2);g.fill()}
 if(f.name==='Catfish'){for(let i=0;i<3;i++){g.beginPath();g.moveTo(178,6);g.quadraticCurveTo(210,9+i*6,226,35+i*8);g.stroke()}}
 }
 g.restore();
}
function showCatch(f){
 paintFish(f);
 $('species').textContent=f.name;$('weight').textContent=f.weight.toFixed(2)+' kg';$('catch-details').textContent=names[state.selectedSpot]+'  /  '+equipped('lures').name+'  /  '+money(f.value);
 $('merit').textContent=[quality===2?'Bullseye':quality?'School cast':'',cleanHook?'Quick set':'',f.rare?'Rare catch':'',state.leaderboard[0]?.id===f.id?'Best weight':''].filter(Boolean).join('  ·  ');
 $('landing').showModal();navigator.vibrate?.([25,40,45])
}
$('cast-again').onclick=()=>$('landing').close();
