const canvas=$('lake'),ctx=canvas.getContext('2d'), backdrop=document.createElement('canvas');
const action=$('action'), bagContent=$('backpack-content'),shopContent=$('shop-content');
let phase='ready',aim=.44,power=0,held=false,elapsed=0,time=0,meters=0,castRange=0,loadPct=0,fish=null,biteAt=0,drag=.52,run=0,noticeTime=0,stamp=0,w=0,h=0,swim=0;
const names={lake:'Pine Lake',river:'River Bend',dock:'Old Landing',swamp:'Willow Slough',ice:'Frost Lake'};
const palette={lake:['#607b94','#f4bd8b','#77908a','#254744','#77969a','#183d43'],river:['#819ba2','#f8db9d','#839783','#2e514c','#90a49a','#285758'],dock:['#8c8196','#fbb789','#917c7b','#4f4e51','#a68d87','#354751'],swamp:['#929777','#e1c78b','#899176','#344b3a','#858a64','#283f36'],ice:['#7898aa','#f5e4c9','#aab9c1','#526a75','#aac9d0','#506f7b']};
function terrain(){
 const g=backdrop.getContext('2d');backdrop.width=w;backdrop.height=h;
 const c=palette[state.selectedSpot],shore=h*.39;
 let seed=Object.keys(names).indexOf(state.selectedSpot)+9153;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const gradient=(y,y2,a,b)=>{let v=g.createLinearGradient(0,y,0,y2);v.addColorStop(0,a);v.addColorStop(1,b);return v};
 g.fillStyle=gradient(0,shore,c[0],c[1]);g.fillRect(0,0,w,shore+2);
 const sunX=w*.68,sunY=shore*.58,glow=g.createRadialGradient(sunX,sunY,2,sunX,sunY,h*.22);
 glow.addColorStop(0,'#fff4be');glow.addColorStop(.13,'#ffe5a7dd');glow.addColorStop(1,'#ffcc8800');g.fillStyle=glow;g.fillRect(0,0,w,shore);
 for(let layer=0;layer<3;layer++){
 const ridge=x=>shore-h*(.037+.04*(2-layer)) + Math.sin(x/w*7+layer*2)*h*.028+Math.sin(x/w*19+layer)*h*.012;
 g.fillStyle=[c[2],c[2],c[3]][layer];g.globalAlpha=.55+layer*.22;g.beginPath();g.moveTo(0,shore+1);
 for(let x=0;x<=w+3;x+=3)g.lineTo(x,ridge(x));g.lineTo(w,shore+1);g.fill();g.globalAlpha=1;
 for(let x=0;x<w;x+=2+rnd()*4){const y=ridge(x)+2,s=(3+rnd()*12)*(1+layer*.4);g.beginPath();g.moveTo(x-s*.22,y);g.lineTo(x,y-s);g.lineTo(x+s*.25,y+1);g.fill()}
 }
 g.fillStyle=gradient(shore,h,c[4],c[5]);g.fillRect(0,shore,w,h-shore);
 g.save();g.globalAlpha=.16;g.translate(0,shore*1.65);g.scale(1,-.65);g.drawImage(backdrop,0,0,w,shore,0,0,w,shore);g.restore();
 for(let i=0;i<2500;i++){let z=rnd(),x=rnd()*w,y=shore+z*z*(h-shore);g.fillStyle=Math.abs(x-sunX)<w*(.024+.16*z)*rnd()?'rgba(255,218,157,.45)':i%2?'rgba(185,210,195,.17)':'rgba(10,46,53,.17)';g.fillRect(x,y,.8+rnd()*(1+z*22),.5+z*.9)}
 if(state.selectedSpot==='dock'){
 for(let i=0;i<17;i++){let t=i/16,y=h*(.62+t*t*.38),left=w*(.18-.27*t),right=w*(.27+.08*t);g.fillStyle=i%3?'#8f7759':'#9e8766';g.fillRect(left,y,right-left,2+h*.041*t);g.fillStyle='#483f32';g.fillRect(left,y,right-left,1+t)}
 for(let i=0;i<3;i++){let t=i/3;g.fillStyle='#524939';g.fillRect(w*(.27+.08*t),h*(.57+t*t*.38),4+t*9,h*(.085+t*.09))}
 }
 if(state.selectedSpot==='river'){for(let i=0;i<10;i++){let x=w*(.06+i*.065),y=h*(.49+.022*Math.sin(i)),r=4+rnd()*11;g.fillStyle='#a6b4a7';g.beginPath();g.ellipse(x,y+1,r*1.8,r*.3,0,0,Math.PI*2);g.fill();g.fillStyle='#596259';g.beginPath();g.ellipse(x,y-2,r,r*.46,-.09,Math.PI,Math.PI*2);g.fill()}}
 if(state.selectedSpot==='swamp'){for(let i=0;i<63;i++){let x=w*rnd()**2*.48,y=h*(.52+rnd()*.3),r=2+(y/h-.45)*29;g.fillStyle=i%2?'#728658':'#586e48';g.beginPath();g.moveTo(x,y);g.ellipse(x,y,r,r*.32,0,.3,Math.PI*1.95);g.fill()}}
 if(state.selectedSpot==='ice'){for(let i=0;i<27;i++){let x=rnd()*w,y=h*(.42+rnd()*.56),r=6+rnd()*26;g.fillStyle='#d4e0dcac';g.beginPath();g.moveTo(x,y);g.lineTo(x+r,y-r*.13);g.lineTo(x+r*1.5,y+2);g.lineTo(x+r*.4,y+r*.15);g.fill()}}
 for(let i=0;i<190;i++){let side=i%2?1:-1,x=side>0?w*(1-rnd()**2*.19):w*rnd()**2*.15,y=h*(.83+rnd()*.24),s=h*(.03+rnd()*.14);g.strokeStyle=i%3?'#3f503c':'#797850';g.lineWidth=1+rnd()*3;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+side*6,y-s*.6,x+side*14,y-s);g.stroke()}
}
function resize(){w=Math.round(canvas.clientWidth);h=Math.round(canvas.clientHeight);let d=Math.min(devicePixelRatio,2);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);terrain()}
function path(points,color,width){ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function draw(){
 ctx.drawImage(backdrop,0,0);const wet=h*.39;
 for(let i=0;i<85;i++){let z=((i*.618)%1),y=wet+(h-wet)*z*z,x=((i*.371+time*.002*(.3+z))%1)*w;path([[x,y],[x+2+z*13,y+Math.sin(i+time)*.6]],'rgba(205,224,211,.28)',1)}
 let active=['flight','wait','strike','fight'].includes(phase),inFight=phase==='fight',fly=phase==='flight'?Math.min(1,elapsed/.7):1;
 let fx=w*(aim+(inFight?Math.sin(swim)*.065:0)),fy=h*(.83-Math.min(1,meters/47)*.39)+Math.sin(time*3)*1.5;
 if(phase==='flight'){fx=w*.77+(fx-w*.77)*fly;fy=h*.73+(fy-h*.73)*fly-Math.sin(fly*Math.PI)*h*.29}
 if(phase==='strike')fy+=Math.sin(elapsed*20)*4+5;
 if(active && phase!=='flight'){for(let j=0;j<3;j++){let t=(time*(inFight?.95:.48)+j/3)%1;ctx.beginPath();ctx.ellipse(fx,fy,3+t*(inFight?40:20),1+t*5,0,0,Math.PI*2);ctx.strokeStyle='rgba(225,235,212,'+(.55*(1-t))+')';ctx.lineWidth=1.3;ctx.stroke()}}
 if(inFight){
 const size=Math.min(w*.12,(13+fish.weightKg*2.1)*(1.7-Math.min(1,meters/40)));
 ctx.save();ctx.translate(fx,fy+4);ctx.scale(Math.cos(swim)>=0?1:-1,1);ctx.rotate(Math.sin(swim*2)*.16);
 ctx.globalAlpha=.48+.3*run;
 const flank=ctx.createLinearGradient(0,-size*.23,0,size*.27);
 flank.addColorStop(0,'#172e30');flank.addColorStop(.42,fish.color);flank.addColorStop(1,'#dbd8b3');
 ctx.fillStyle=flank;ctx.beginPath();ctx.moveTo(size,0);ctx.bezierCurveTo(size*.52,-size*.48,-size*.4,-size*.36,-size*.79,0);ctx.bezierCurveTo(-size*.32,size*.35,size*.54,size*.28,size,0);ctx.fill();
 const flick=Math.sin(swim*8)*size*.13;ctx.fillStyle='#394e48';ctx.beginPath();ctx.moveTo(-size*.7,0);ctx.lineTo(-size*1.12,flick-size*.22);ctx.lineTo(-size*1.06,flick+size*.2);ctx.fill();ctx.fillStyle='#151f1d';ctx.beginPath();ctx.arc(size*.71,-size*.055,Math.max(1,size*.04),0,Math.PI*2);ctx.fill();ctx.restore()
 }
 if(active){ctx.fillStyle='#ffe5bd';ctx.fillRect(fx-2,fy-7,4,8);ctx.fillStyle='#ec653c';ctx.fillRect(fx-2,fy-12,4,6)}
 if(phase==='ready'||phase==='charge'){
 for(const side of [.21,.79]){const t=(time*.36+side)%1;ctx.strokeStyle='rgba(249,231,189,'+(.58*(1-t))+')';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(w*side,h*(side<.5?.6:.54),2+t*25,1+t*6,0,0,Math.PI*2);ctx.stroke()}
 let y=h*(.83-(phase==='charge'?(.18+power*.80):.52)*.39);ctx.beginPath();ctx.ellipse(w*aim,y,17,5,0,0,Math.PI*2);ctx.strokeStyle='#ffe4a9';ctx.lineWidth=2;ctx.stroke()}
 let bend=inFight?loadPct/100:0,tipX=w*(.54+.12*bend+(aim-.5)*.19+(phase==='flight'?.075*Math.exp(-fly*4)*Math.cos(fly*6):0)),tipY=h*(.46+(phase==='flight'?.13*Math.sin(fly*Math.PI*2)*(1-fly):0)+.16*bend-(phase==='charge'?.14*power:0));
 if(active){ctx.beginPath();ctx.moveTo(tipX,tipY);ctx.quadraticCurveTo((tipX+fx)/2,(tipY+fy)/2+(inFight?2:12),fx,fy);ctx.strokeStyle='#f5f3d0bc';ctx.lineWidth=1;ctx.stroke()}
 let baseX=w*.89,baseY=h*1.05;
 for(let i=0;i<23;i++){const pos=t=>[baseX+(tipX-baseX)*t,baseY+(tipY-baseY)*t-Math.sin(t*Math.PI)*h*(.025+.12*bend)];path([pos(i/23),pos((i+1)/23)],i<5?(i%2?'#b28a54':'#cca36d'):i%5===0?'#c6a67c':'#26393b',Math.max(1.6,(1-i/23)*10))}
 // Guides follow the loaded blank. The line and the rod share the same tip.
 for(const t of [.36,.56,.73,.88]){
 const x=baseX+(tipX-baseX)*t,y=baseY+(tipY-baseY)*t-Math.sin(t*Math.PI)*h*(.025+.12*bend);
 ctx.beginPath();ctx.ellipse(x-3,y+2,1.6+3*(1-t),2.2+3*(1-t),-.5,0,Math.PI*2);
 ctx.strokeStyle='#b7b7a2';ctx.lineWidth=1.3;ctx.stroke()
 }
 const seatX=baseX+(tipX-baseX)*.27,seatY=baseY+(tipY-baseY)*.27-Math.sin(.27*Math.PI)*h*(.025+.12*bend);
 ctx.save();ctx.translate(seatX-12,seatY+8);ctx.rotate(-.42);path([[0,0],[12,-7]],'#9b9a89',4);
 const metal=ctx.createLinearGradient(-13,-8,13,8);metal.addColorStop(0,'#c9bda3');metal.addColorStop(.44,'#596563');metal.addColorStop(1,'#293938');
 ctx.fillStyle=metal;ctx.beginPath();ctx.ellipse(0,0,15,11,0,0,Math.PI*2);ctx.fill();
 const angle=spoolAngle+(held&&inFight?time*6:0),hx=14*Math.cos(angle),hy=9*Math.sin(angle);
 path([[0,0],[hx,hy]],'#d1bf91',3);ctx.beginPath();ctx.ellipse(hx,hy,4,3,0,0,Math.PI*2);ctx.fillStyle='#3a3026';ctx.fill();ctx.restore();

}
