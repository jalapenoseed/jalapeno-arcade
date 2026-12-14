const canvas=$('lake'),ctx=canvas.getContext('2d'), backdrop=document.createElement('canvas');
const action=$('action'), bagContent=$('backpack-content'),shopContent=$('shop-content');
let phase='ready',aim=.44,power=0,held=false,elapsed=0,time=0,meters=0,castRange=0,loadPct=0,fish=null,biteAt=0,drag=.52,run=0,noticeTime=0,stamp=0,w=0,h=0,swim=0;
const names={lake:'Pine Lake',river:'River Bend',dock:'Old Landing',swamp:'Willow Slough',ice:'Frost Lake'};
// Summit, sky, sun, mountain shadow, pines, deep pines, water, deep water.
const light = {
 lake: ['#29547b','#ffbb86','#fff5b2','#605478','#334e62','#112f3a','#5798a1','#092e3a'],
 river:['#237f9b','#ffe9ae','#fffbdc','#566a85','#386760','#163e40','#55b1ad','#103b49'],
 dock: ['#4a3974','#ff956a','#ffe499','#644269','#49395c','#222e47','#80789a','#162640'],
 swamp:['#3e6563','#ffc271','#ffeb95','#786955','#495a43','#162f31','#859560','#182f33'],
 ice:  ['#26407a','#ffcfcd','#fff1d6','#7d85ae','#486283','#193856','#65a4bd','#184461']
};
const TAU = Math.PI * 2;
function terrain(){
 const g=backdrop.getContext('2d');
 backdrop.width=w;backdrop.height=h;
 const spot=state.selectedSpot, snow=spot==='ice', c=light[spot];
 const shore=Math.round(h*.405), unit=Math.min(w,h), sx=.682*w, sy=shore*.546, sun=unit*.059;
 let seed=Object.keys(names).indexOf(spot)+9153;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const gradient=(y,y2,...colors)=>{
  const a=g.createLinearGradient(0,y,0,y2);
  colors.forEach((color,i)=>a.addColorStop(i/(colors.length-1),color));return a
 };
 function poly(fill,...points){
  g.fillStyle=fill;g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fill()
 }
 function oval(x,y,rx,ry,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill()
 }
 function halo(x,y,r,color){
  const a=g.createRadialGradient(x,y,0,x,y,r);
  a.addColorStop(0,color+'de');a.addColorStop(.31,color+'66');a.addColorStop(1,color+'00');
  g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2)
 }
 g.fillStyle=gradient(0,shore,c[0],snow?'#819bd1':spot==='river'?'#83cbd5':'#d98885',c[1],c[2]);g.fillRect(0,0,w,shore+2);
 halo(sx,sy,sun*4.3,c[1]);halo(sx,sy,sun*1.95,c[2]);oval(sx,sy,sun,sun,c[2]);
 for(let i=0;i<32;i++){
  const x=w*rnd(),y=shore*(.05+.57*rnd()),r=(.04+.2*rnd())*w;
  for(let j=0;j<9;j++){
   const a=r*rnd(),b=shore*rnd()*.046;
   poly(j%3?'#ffe1ad28':'#ffdaa534',[x+a*.55,y-b],[x+a,y-b*1.26],[x+a*.4-r*rnd(),y-b*.85+1])
  }
 }
 // Build a fractured ridgeline and shade its leeward faces.
 for(let layer=0;layer<2;layer++){
  const near=layer===1, peaks=near?
   [[-.06,.42],[.09,.61],[.24,.37],[.31,.54],[.366,.43],[.51,.69],[.61,.76],[.74,.8],[.87,.59],[1.05,.42]]:
   [[-.04,.51],[.14,.41],[.24,.62],[.34,.44],[.43,.34],[.56,.61],[.64,.72],[.79,.52],[.88,.36],[1.01,.61]];
  const rock=near?c[3]:snow?'#c2b9da':'#ad7784';
  const ridge=peaks.map(([x,y])=>[x*w,shore*(1-(1-y)*(spot==='swamp'?.46:spot==='dock'?.76:1))]);
  for(let j=1;j<ridge.length;j++){
   const [a,b]=ridge[j-1],[x,y]=ridge[j],warm=(y-b)*(sx-a)>0;
   const edge=[];
   for(let t=0;t<1;t+=.032)edge.push([a+(x-a)*t,b+(y-b)*t+(rnd()-.5)*unit*.009+Math.sin(t*13)*unit*.006]);
   edge.push([x,y]);
   poly(gradient(Math.min(y,b),shore,rock,near?c[4]:c[1]),...edge,[x+1,shore+1],[a-1,shore+1]);
   const foot=[(b<y?a:x)+(warm?-.036:.055)*w,shore];
   if(warm)poly(snow?'#dae5ff85':'#ffae7175',...edge,foot);
   for(let k=0;k<edge.length-2;k+=2){
    const [xx,yy]=edge[k],depth=.17+rnd()*.72;
    poly(warm?'#ffd39531':'#2f385332',edge[k],edge[k+2],[xx+(foot[0]-xx)*depth*.74+(rnd()-.5)*unit*.04,yy+(shore-yy)*depth]);
    if(yy<shore*(snow?.71:.493)){
     const d=(snow?.73:.50)*shore-yy;
     poly(warm?'#fff1cf':snow?'#c9dbf9':'#c7b5c1',edge[k],edge[k+1],edge[k+2],
      [xx+(warm?-1:1)*d*.52,yy+d*(.35+rnd()*.94)],[xx,yy+d*.22])
    }
   }
  }
 }
 halo(sx,sy+sun*.83,sun*2.7,c[1]);
 function pine(x,y,s,color){
  g.fillStyle=color;g.fillRect(x-s*.019,y-s*.93,Math.max(1,s*.038),s*.94);
  for(let i=0;i<7;i++){
   const width=s*(.042+i*.023),top=y-s*(1-i*.102);
   for(const sign of [-1,1]){
    const end=x+sign*width*(.72+rnd()*.46);
    poly(color,[x-sign*.65,top],[end,top+s*.222],[x+(end-x)*.42,top+s*.182],[x-sign*.7,top+s*.19]);
    if(snow&&i%2===1)poly('#a8c8d8',[x,top],[end,top+s*.222],[x,top+s*.092])
   }
  }
 }
 for(let l=0;l<3;l++){
  const color=[c[4],c[5],snow?'#122b44':'#082733'][l];
  const ridge=x=>shore*(.98-Math.pow(Math.abs(x/w-.57)*1.6,1.7)*(.16-l*.028)-.022*Math.sin(x/w*20+l*2)+l*.023);
  g.globalAlpha=l===0?.72:1;
  for(let x=0;x<w;x+=1){
   let y=ridge(x);
   g.fillStyle=color;g.fillRect(x,y,1.2,shore-y+1.5);
   if(rnd()<.38 && (l<2||x/w<.32||x/w>.86))pine(x,y+2,(3+unit*(.015+rnd()**2*.065)*(l+1)*.51)*(.32+1.8*Math.abs(x/w-.61)),color)
  }
  g.globalAlpha=1
 }
 // A boathouse and its jetty give the shoreline a sense of scale.
 const bx=w*.184,by=shore-3,u=unit*(spot==='dock'?.013:.008);
 g.save();g.translate(bx,by);g.scale(u,u);
 g.fillStyle='#192531';g.fillRect(-4,-5,10,5);g.fillRect(-9,-.1,23,.4);g.fillRect(-1,-8,1,4);
 for(let i=5;i<15;i+=3)g.fillRect(i,-.9,.33,2);
 poly('#874632',[-5,-3],[-2,-6.5],[5,-6.5],[7,-3]);
 poly(snow?'#d4dfee':'#dc8353',[-2,-6.5],[5,-6.5],[7,-3],[-.2,-3]);
 poly('#29313a',[-4.8,-3],[-2,-6.3],[.4,-3]);
 for(const a of [-3,.6,3,12]){halo(a,a===12?-2:-1.86,2.3,'#f77b36');g.fillStyle='#ffe588';g.fillRect(a,-2.5,a===12?.43:1.17,1.39)}
 g.restore();
 g.fillStyle=gradient(shore,h,c[1],c[6],c[7],c[7]);g.fillRect(0,shore,w,h-shore);
 // Reflect short strips of the actual skyline; increase distortion towards shore.
 for(let y=0;y<shore*.89;y++){
  const t=y/shore,dx=(rnd()-.5)*(3+t*25);
  g.globalAlpha=.87*(1-t*1.19);
  g.drawImage(backdrop,0,Math.max(0,shore-y*1.08-1),w,1,dx-15,shore+y,w+30,1.2)
 }
 g.globalAlpha=1;
 for(let i=0;i<Math.min(12500,w*10);i++){
  const t=rnd()**1.45,x=rnd()*w,y=shore+t*(h-shore);
  const glint=Math.abs(x-sx)<(.034+.17*t)*unit*rnd()**1.6;
  g.fillStyle=glint?(i%2?'#fff3b8c9':'#ffc783ab'):i%2?'#d6efda25':'#0520342e';
  g.fillRect(x,y,1+rnd()*(4+t*unit*.047),.55+t*(1+rnd()))
 }
 for(let i=0;i<230;i++){
  const side=i%2?1:-1,x=side>0?w*(1-rnd()**2*.11):w*rnd()**2*.1,y=h*(.75+rnd()*.32);
  if(spot==='swamp'||spot==='lake'&&i%4===0){
   const r=(.01+rnd()*.03)*unit;
   oval(x,y,r,r*.3,'#173634');oval(x,y-2,r,r*.26,i%3?'#5f824a':'#a0a74e');
   if(i%10===0)for(let k=-2;k<=2;k++)poly('#ffceb3',[x-3,y-2],[x+k*3,y-11+Math.abs(k)*2],[x+3,y-2])
  }
  if(!snow && i%3 && y>h*.84){
   const s=unit*(.05+rnd()*.25),a=x+side*(rnd()-.41)*s*.64;
   poly(i%2?'#143937':'#315746',[x-4,y],[a,y-s],[x+4,y],[x,y+15]);
   if(i%7===0){oval(a,y-s,unit*.005,unit*.021,'#632f20');oval(a-1,y-s-4,unit*.002,unit*.013,'#c28041')}
  }
 }
 if(snow||spot==='river'){
  for(let i=0;i<53;i++){
   const x=w*rnd(),y=h*(.42+rnd()**2*.46);
   if(Math.abs(x/w-.5)<.42&&y>h*.46)continue;
   const r=unit*(.008+rnd()*.034);
   oval(x,y,r*1.5,r*.24,'#c0edf645');poly(snow?'#97c5dc':'#33454b',[x-r,y],[x-r*.56,y-r*.53],[x+r*.52,y-r*.47],[x+r,y]);
   poly(snow?'#e6f8ff':'#92867a',[x-r,y],[x-r*.56,y-r*.53],[x+r*.52,y-r*.47],[x-r*.3,y-r*.33])
  }
 }
 if(spot==='dock'){
  for(let i=0;i<26;i++){
   const t=i/25,y=h*(.69+t*t*.33),a=w*(.061-.32*t),b=w*(.14+.17*t);
   poly(i%3?'#9d694d':'#bf8a60',[a,y],[b,y],[b+5,y+h*.034*t+2],[a-5,y+h*.034*t+2]);
   g.fillStyle='#56352b';g.fillRect(a,y,b-a,1+2*t);
   for(let n=0;n<7;n++)g.fillRect(a+rnd()*(b-a)*.8,y+2+rnd()*h*.02*t,(b-a)*.19,.7)
  }
  for(let i=0;i<3;i++){
   const t=i/3,x=w*(.14+.17*t),y=h*(.69+t*t*.33),r=unit*(.009+t*.018);
   g.fillStyle='#422b24';g.fillRect(x-r,y-6*r,2*r,9*r);oval(x,y-6*r,r,r*.4,'#d7aa7e')
  }
 }
}
// Coordinates are in cast space. Preview, input scoring and splashdown share this projection.
let schoolTurn=0, quality=0, cleanHook=false, stamina=1, surging=false;
function rangeAt(p){return (8+37*p)*equipped('rods').power}
function waterY(distance){return h*(.773-.333*clamp(distance/rangeAt(1),0,1))}
function schools(){
 const k=schoolTurn+Object.keys(names).indexOf(state.selectedSpot);
 return [
  {x:[.24,.37,.18,.43][k%4],power:[.38,.26,.51,.33][k%4]},
  {x:[.776,.64,.82,.71][k%4],power:[.79,.69,.83,.72][k%4]}
 ].map(s=>({x:s.x*w,y:waterY(rangeAt(s.power))}))
}
function schoolSize(){return [clamp(.06*w,30,62),clamp(h*.032,10,24)]}
function precision(distance){
 const [rx,ry]=schoolSize();
 const d=Math.min(...schools().map(p=>Math.hypot((w*aim-p.x)/rx,(waterY(distance)-p.y)/ry)));
 return d<=.55?2:d<=1?1:0
}
function ovalRing(x,y,rx,ry,color,width){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function surface(){
 const t=time;
 ctx.save();
 for(let j=0;j<7;j++){
  const x=((t*.008+j*.019+.334)%1.2-.1)*w,y=h*(.193+Math.abs(j-3)*.016+Math.sin(t+j)*.006);
  const s=clamp(w*.004,3,7),r=Math.sin(t*5+j*2)*s*.42;
  path([[x-s,y+r],[x-s*.5,y-1],[x,y+1],[x+s*.5,y-1],[x+s,y+r]],'#2a2e3dcd',1.35)
 }
 for(let j=0;j<96;j++){
  const a=Math.sin(j*8.91+t*(.9+j%4)),z=((j*.618)%1);
  const x=w*.682+Math.sin(j*12.37)*(.026+z*.12)*Math.min(w,h),y=h*(.411+.34*z*z);
  if(a>0){ctx.globalAlpha=a*.86;ctx.fillStyle='#fffcca';ctx.fillRect(x,y,2+z*9,1.25);
   if(a>.91&&j%6===0)ctx.fillRect(x+3,y-3,1,6)}
 }
 ctx.globalAlpha=1;
 if(state.selectedSpot==='ice'){
  for(let j=0;j<95;j++){
   ctx.fillStyle='#ffffffbe';ctx.fillRect(w*((j*.573+t*.018)%1)+Math.sin(j+t)*7,h*((j*.631+t*.086)%1),2,2)
  }
 }
 if(phase==='ready'||phase==='charge'){
  const [rx,ry]=schoolSize();
  for(const [i,s] of schools().entries()){
   const x=s.x,y=s.y;
   const overlap=phase==='charge'&&Math.hypot((aim*w-x)/rx,(waterY(rangeAt(power))-y)/ry)<=1;
   for(let j=0;j<3;j++){
    const cycle=t*(.85+.1*j)+j*2.06+i;
    ctx.save();ctx.translate(x+Math.sin(cycle)*rx*.64,y+Math.cos(cycle)*ry*.51);
    ctx.scale((Math.cos(cycle)<0?-1:1)*rx/42,ry/20);ctx.rotate(Math.sin(cycle)*.25);
    ctx.fillStyle='#102d389c';ctx.beginPath();ctx.ellipse(0,0,11,3.8,0,0,TAU);ctx.fill();
    path([[-9,0],[-15,Math.sin(t*9+j)*3]],'#112f38a1',4);ctx.restore();
   }
   for(let j=0;j<3;j++){
    const a=(t*.46+i*.67+j/3)%1;
    ovalRing(x,y,rx*(.15+a*1.3),ry*(.15+a*1.3),'rgba(239,255,249,'+(.84*(1-a))+')',1.4)
   }
   ctx.setLineDash([4,5]);ovalRing(x,y,rx,ry,overlap?'#ffe275':'#fff8d5b5',overlap?3:1.2);ctx.setLineDash([]);
   const u=(t*.48+i*.55)%1;
   if(u<.31) spray(x,y,u/.31,18);
  }
  const d=rangeAt(phase==='charge'?power:.5),x=aim*w,y=waterY(d);
  if(phase==='charge'){
   const spots=schools(),[sx,sy]=schoolSize();
   for(const target of spots){
    if(Math.abs(x-target.x)<sx){
     path([[x,target.y-sy],[x,target.y+sy]],'#ffdd90a1',2);
     path([[x,target.y],[x,y]],'#ffffd74d',1)
    }
   }
  }
  const ink=phase==='charge'&&precision(d)?'#9fffd5':'#ffe18f';
  ovalRing(x,y,15,6,'#1826339b',4);ovalRing(x,y,15,6,ink,2);
  for(const sign of [-1,1]) path([[x+sign*10,y],[x+sign*22,y]],ink,2);
  path([[x,y-5],[x,y-18]],ink,2);ctx.fillStyle=ink;ctx.fillRect(x-2,y-2,4,4);
 }
 ctx.restore()
}
function spray(x,y,u,size){
 ctx.save();ctx.globalAlpha=1-u;
 for(let j=0;j<16;j++){
  const a=j*17.9,k=size*(1+(j%4)*.32);
  ctx.fillStyle=j%3?'#f9ffef':'#a1e2e5';
  ctx.fillRect(x+Math.sin(a)*k*u,y-k*(3.7*u*(1-u))+Math.cos(a)*size*.2*u,1.5+j%2,2+j%3)
 }
 ovalRing(x,y,2+size*u*1.6,1+size*u*.42,'#ffffff',2);ctx.restore()
}
function resize(){w=Math.round(canvas.clientWidth);h=Math.round(canvas.clientHeight);let d=Math.min(devicePixelRatio,2);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);terrain()}
function path(points,color,width){ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function draw(){
 ctx.drawImage(backdrop,0,0);surface();const wet=h*.405;
 for(let i=0;i<85;i++){let z=((i*.618)%1),y=wet+(h-wet)*z*z,x=((i*.371+time*.002*(.3+z))%1)*w;path([[x,y],[x+2+z*13,y+Math.sin(i+time)*.6]],'rgba(205,224,211,.28)',1)}
 let active=['flight','wait','strike','fight'].includes(phase),inFight=phase==='fight',fly=phase==='flight'?Math.min(1,elapsed/.7):1;
 let fx=w*(inFight?clamp(aim+Math.sin(swim)*.065,.08,.92):aim),fy=waterY(meters)+Math.sin(time*3)*1.5;
 if(phase==='flight'){fx=w*.77+(fx-w*.77)*fly;fy=h*.73+(fy-h*.73)*fly-Math.sin(fly*Math.PI)*h*.29}
 if(phase==='strike')fy+=Math.sin(elapsed*20)*4+5;
 if(active && phase!=='flight'){for(let j=0;j<3;j++){let t=(time*(inFight?.95:.48)+j/3)%1;ctx.beginPath();ctx.ellipse(fx,fy,3+t*(inFight?40:20),1+t*5,0,0,Math.PI*2);ctx.strokeStyle='rgba(225,235,212,'+(.55*(1-t))+')';ctx.lineWidth=1.3;ctx.stroke()}}
 if(phase==='wait'&&elapsed<.72)spray(fx,fy,elapsed/.72,31);
 if(phase==='strike'){spray(fx,fy,(elapsed*1.7)%1,18);ovalRing(fx,fy,24,8,'#ffdf78',2)}
 if(inFight){
 const arc=(swim*1.71)%TAU,up=clamp((arc-2.08)/1.94,0,1);
 const jump=fish.name!=='Ancient Boot'&&up>0&&up<1?Math.sin(Math.PI*up)*Math.min(1,stamina*3):0;
 const size=Math.min(w*.135,(22+fish.weightKg*2.4)*(1.72-Math.min(1,meters/45)))*(1+.33*jump);
 const splash=run>.49||jump>.06;
 if(splash) spray(fx,fy,(swim*1.6)%1,25+run*14);
 if(jump>0){
  ctx.fillStyle='#0e283c66';ctx.beginPath();ctx.ellipse(fx,fy+2,size,.19*size,0,0,TAU);ctx.fill();
  fy-=jump*Math.min(h*.12,90)
 }
 ctx.save();ctx.translate(fx,fy+4);ctx.scale(Math.cos(swim)>=0?1:-1,1);
 ctx.rotate(Math.sin(swim*4)*.09-(jump>.01?Math.cos(up*Math.PI)*.58:0));
 ctx.globalAlpha=.77+.23*jump;
 ctx.drawImage(specimenArt,-size*1.37,-size*.6,2.74*size,1.2*size);
 ctx.restore()
 }
 if(active){ctx.fillStyle='#ffe5bd';ctx.fillRect(fx-2,fy-7,4,8);ctx.fillStyle='#ec653c';ctx.fillRect(fx-2,fy-12,4,6)}
 let bend=inFight?loadPct/100:0,tipX=w*(.54+.12*bend+(aim-.5)*.19+(phase==='flight'?.075*Math.exp(-fly*4)*Math.cos(fly*6):0)),tipY=h*(.46+(phase==='flight'?.13*Math.sin(fly*Math.PI*2)*(1-fly):0)+.16*bend-(phase==='charge'?.14*power:0));
 if(active){ctx.beginPath();ctx.moveTo(tipX,tipY);ctx.quadraticCurveTo((tipX+fx)/2,(tipY+fy)/2+(inFight?2:12),fx,fy);ctx.strokeStyle='#f5f3d0bc';ctx.lineWidth=1;ctx.stroke()}
 let baseX=w*.89,baseY=h*1.05;
 for(let i=0;i<23;i++){const pos=t=>[baseX+(tipX-baseX)*t,baseY+(tipY-baseY)*t-Math.sin(t*Math.PI)*h*(.025+.12*bend)];path([pos(i/23),pos((i+1)/23)],i<5?(i%2?'#b28a54':'#cca36d'):i%5===0?'#ad6332':'#142530',Math.max(1.6,(1-i/23)*10))}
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
 const angle=spoolAngle,hx=14*Math.cos(angle),hy=9*Math.sin(angle);
 path([[0,0],[hx,hy]],'#d1bf91',3);ctx.beginPath();ctx.ellipse(hx,hy,4,3,0,0,Math.PI*2);ctx.fillStyle='#3a3026';ctx.fill();ctx.restore();

}
