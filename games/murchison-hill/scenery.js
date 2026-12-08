// World coordinates align with the bundled 720 m orthophoto. The oval was
// fitted to its red surface. Furniture is an interpretation of the AISD
// facilities survey photographs (pp. 46–47) and the 2021 neighborhood photos.
const tc={x:-169.15,z:-51.37},axis={x:-.46565,z:.88497},right={x:.88497,z:.46565};
export function trackPoint(s,l) {return [tc.x+s*axis.x+l*right.x,tc.z+s*axis.z+l*right.z]}
export function distanceToOval(x,z){
 const dx=x-tc.x,dz=z-tc.z,s=dx*axis.x+dz*axis.z,l=dx*right.x+dz*right.z;
 return Math.hypot(Math.max(0,Math.abs(s)-49.99),l)-38.55;
}
function stadium(c,r){
 const half=49.99;c.beginPath();c.moveTo(-half,-r);c.lineTo(half,-r);
 c.arc(half,0,r,-Math.PI/2,Math.PI/2);c.lineTo(-half,r);
 c.arc(-half,0,r,Math.PI/2,Math.PI*1.5);c.closePath();
}
export function paintAthletics(c,size,pixels){
 c.save();const meter=pixels/size;
 c.setTransform(meter,0,0,meter,pixels/2,pixels/2);c.translate(tc.x,tc.z);
 c.transform(axis.x,axis.z,right.x,right.z,0,0);
 stadium(c,35.12);c.strokeStyle='rgba(152,70,57,.45)';c.lineWidth=6.55;c.stroke();
 for(let i=0;i<=5;i++){
  stadium(c,31.68+i*1.36);c.strokeStyle=i===0||i===5?'rgba(238,230,204,.76)':'rgba(242,226,213,.57)';
  c.lineWidth=i===0||i===5?.20:.14;c.stroke();
 }
 for(let lane=0;lane<5;lane++){
  const l=32.34+lane*1.36,s=39-lane*2.55;
  c.fillStyle='rgba(251,238,208,.80)';c.beginPath();c.moveTo(s+.57,l);c.lineTo(s-.52,l-.41);c.lineTo(s-.52,l+.41);c.closePath();c.fill();
 }
 c.strokeStyle='rgba(226,222,186,.57)';c.lineWidth=.18;
 // Playing rectangle center from the mapped pitch sits south of the oval's center.
 c.translate(8.8,.12);
 const length=54.9,width=24.8;c.strokeRect(-length,-width,length*2,width*2);
 c.beginPath();c.moveTo(0,-width);c.lineTo(0,width);c.stroke();c.beginPath();c.arc(0,0,8.1,0,Math.PI*2);c.stroke();
 for(let sign of [-1,1]){
  const s=sign*length;c.beginPath();c.moveTo(s,-13.7);c.lineTo(s-sign*11,-13.7);c.lineTo(s-sign*11,13.7);c.lineTo(s,13.7);c.stroke();
 }
 c.restore();
}
export function schoolBuildings(buildings) {
 const result=[];
 for(const b of buildings){
  if(b.area===74&&Math.abs(b.ring[0][0]+97.761333)<.000015){result.push({...b,facade:'cistern'});continue}
  if(b.area===5415&&Math.abs(b.ring[0][0]+97.7610774)<.000015){result.push({...b,facade:'doss'});continue}
  if(b.name!=='Murchison Middle School'||b.ring.length<174){result.push(b);continue}
  // The main low block and three-story west wing share the same survey outline.
  // Split the visible white roof from the aerial to retain its tiered silhouette.
  const wing=[...b.ring.slice(165,-1),...b.ring.slice(0,11),b.ring[165]];
  result.push({...b,height:7.25,facade:'school'},{...b,ring:wing,holes:[],facade:'upperSchool'});
 }
 return result;
}
// Facade panels in horizontal [0,1] and metres above the building foundation.
export function schoolPanels(kind,length,height) {
 if(!kind||kind==='cistern'||length<3)return [];
 const bands=[],add=(u,v,y,Y,color)=>bands.push({u,v,y,Y,color});
 add(0,1,height-.34,height,'#c7b39d');
 if(kind==='doss'){
  add(0,1,.1,height*.30,'#c2ac98');
  const bays=Math.max(1,Math.round(length/3.1));
  for(let i=0;i<bays;i++){
   for(let row=0;row<2;row++){const y=height*(row*.34+.16);
    add((i+.08)/bays,(i+.92)/bays,y,y+height*.19,'#3e5f66');add((i+.49)/bays,(i+.52)/bays,y,y+height*.19,'#a7b3b1');
   }
  }
  add(0,1,height-.29,height-.17,'#b76237');
 }else if(kind==='upperSchool'){
  const bays=Math.max(1,Math.round(length/3.9));
  for(let i=0;i<bays;i++){
   const a=i/bays,span=1/bays;
   if(i%5===1||i%5===2||i%5===4){
    const l=a+span*.10,r=a+span*(i%5===4?.47:.94),bot=i%5===1?1.7:i%5===2?4.7:2.8;
    add(l,r,bot,height-.56,'#315960');add(l+.012*span,r-.11*span,bot+.14,height-.75,'#52919c');
    for(let fl=4.6;fl<height-.8;fl+=3.95)if(fl>bot)add(l,r,fl,fl+.17,'#779b9d');
    add((l+r)*.5,(l+r)*.5+.025*span,bot,height-.56,'#385d61');
   }else if(i%5===3){add(a,a+span*.65,.5,height-.34,'#cb9674')}
  }
 }else{
  const bays=Math.max(1,Math.floor(length/3.25));
  for(let i=0;i<bays;i++)add((i+.11)/bays,(i+.89)/bays,2.0,4.05,'#42676b');
  add(0,1,4.14,4.35,'#ad856f');
 }
 return bands;
}
export function fieldProps(floor) {
 const output=[];
 function object(name,x,z,ht){const p={type:'landmark',name,x,z,y:floor(x,z),ht,lines:[],panels:[]};output.push(p);return p}
 const line=(p,a,b,r,color)=>p.lines.push({a,b,r,color});
 const panel=(p,points,color)=>p.panels.push({points,color});
 for(const sgn of [-1,1]){
  const [x,z]=trackPoint(8.8+sgn*54.9,.12),p=object('Field goal',x,z,8.1),y=p.y;
  const point=(s,l,h)=>{const [px,pz]=trackPoint(8.8+sgn*(54.9+s),l+.12);return [px,y+h,pz]};
  const frame='#e7e8d8',rear='#aab4ab';
  for(let side of [-1,1]){
   let l=side*3.66;line(p,point(0,l,0),point(0,l,7.8),.075,frame);
   line(p,point(0,l,2.42),point(1.45,l,2.12),.045,rear);
   line(p,point(1.45,l,2.12),point(2.05,l,0),.045,rear);
  }
  line(p,point(0,-3.66,2.42),point(0,3.66,2.42),.075,frame);
  line(p,point(1.45,-3.66,2.12),point(1.45,3.66,2.12),.04,rear);
  // The net is extremely fine; a sparse contrast-limited pattern reads at range.
  for(let l=-3.1;l<=3.4;l+=.8)line(p,point(1.45,l,2.12),point(2.05,l,.08),.013,'#aab8ab');
 }
 // Low aluminum portable bleachers on the track's eastern straight.
 for(const s of [-20,9]){
  const l=29.0,[x,z]=trackPoint(s,l),p=object('Bleachers',x,z,1.85),y=p.y;
  const pt=(a,b,h)=>{const [px,pz]=trackPoint(s+a,l+b);return [px,y+h,pz]};
  for(let row=0;row<4;row++){
   const d=row*.66,h=.43+row*.35;
   panel(p,[pt(-4.4,d,h),pt(4.4,d,h),pt(4.4,d+.41,h),pt(-4.4,d+.41,h)],'#c5c9bf');
   panel(p,[pt(-4.4,d,h),pt(4.4,d,h),pt(4.4,d,h-.1),pt(-4.4,d,h-.1)],'#899491');
  }
  for(let j=-3.6;j<4;j+=2.4){line(p,pt(j,0,.17),pt(j,2,1.46),.045,'#737f79');line(p,pt(j,2,.06),pt(j,2,1.46),.045,'#737f79')}
 }
 // Doss playground shade, registered to the four corners of its 2023 aerial outline.
 {
  const x=-290,z=-108,shade=object('Doss playground shade',x,z,6.7);
  const corners=[[-301,-116],[-278,-116],[-278,-100],[-301,-100]];
  const tips=corners.map(([x,z],i)=>[x,floor(x,z)+(i%2?4.25:4.55),z]);
  for(let i=0;i<4;i++){const [x,y,z]=tips[i];line(shade,[x,floor(x,z),z],[x,y,z],.11,'#646c71')}
  const ridge=[[-295,shade.y+6.25,-108],[-284,shade.y+6.28,-108]];
  panel(shade,[tips[0],tips[1],ridge[1],ridge[0]],'#33476f');panel(shade,[tips[2],tips[3],ridge[0],ridge[1]],'#546c8c');
  panel(shade,[tips[1],tips[2],ridge[1]],'#384e78');panel(shade,[tips[3],tips[0],ridge[0]],'#283e6c');
 }
 // The galvanized cistern on the circular pad east of Doss.
 {
  const x=-234.4,z=-125.7,r=4.77,p=object('Doss rainwater cistern',x,z,7.5),y=p.y;
  const pt=(i,h,radius=r)=>[x+Math.cos(i*Math.PI/20)*radius,y+h,z+Math.sin(i*Math.PI/20)*radius];
  for(let i=0;i<40;i++){
   const lit=Math.round(155+44*Math.cos(i*Math.PI/20+1.7));
   panel(p,[pt(i,-.12),pt(i+1,-.12),pt(i+1,6),pt(i,6)],'rgb('+[lit,lit+4,lit+5].join(',')+')');
   panel(p,[pt(i,6),pt(i+1,6),[x,y+6.8,z]],'rgb('+[lit+15,lit+17,lit+20].join(',')+')');
   if(i%2===0)line(p,pt(i,6),[x,y+6.83,z],.022,'#9ca6ab');
   for(let h=.45;h<6;h+=.53)line(p,pt(i,h,r+.01),pt(i+1,h,r+.01),.018,'#879092');
  }
 }
 // Parked vehicles on the track-side lot, digitized from the 2023 ortho.
 const parked=[
  [409,139,0,1],[505,192,0,0],[542,215,0,4],[565,225,0,1],[589,236,0,2],[604,246,0,0],
  [345,309,1,1],[426,349,1,4],[462,370,1,1],[482,374,1,0],[501,382,1,2],
  [523,400,1,0],[540,408,1,3],[561,423,1,1],[583,429,1,1],
  [485,332,0,1],[508,339,0,2],[539,361,0,1],[562,376,0,3],[582,386,0,1],[601,398,0,3],
  [268,357,0,0],[289,369,0,2],[311,381,0,3],[350,401,0,1],[375,416,0,0],[407,430,0,2],
  [449,452,0,0],[463,465,0,4],[485,479,0,2],[501,486,0,0],[517,498,0,0],
  [547,546,2,2],[536,566,2,3],[524,583,2,1],[512,604,2,0],[502,622,2,2]
 ];
 const paint=['#35393b','#d5d5cb','#727776','#9c3f34','#3b5071'];
 for(const [u,v,angle,tint] of parked){
  const x=u/7-165,z=v/7-19,p=object('Parked vehicle',x,z,1.65),y=p.y,heading=[-.48,1.52,1.08][angle],cs=Math.cos(heading),sn=Math.sin(heading);
  const pt=(s,l,h)=>[x+s*cs-l*sn,y+h,z+s*sn+l*cs],top=paint[tint];
  for(let side of [-1,1]){
   panel(p,[pt(-2.18,side*.88,.26),pt(2.15,side*.88,.26),pt(2.08,side*.88,.86),pt(-2.12,side*.88,.89)],top);
   panel(p,[pt(-1.36,side*.85,.88),pt(1.22,side*.85,.88),pt(.67,side*.68,1.46),pt(-.83,side*.68,1.46)],'#536468');
  }
  panel(p,[pt(-2.12,-.88,.89),pt(-1.35,-.85,.90),pt(-1.35,.85,.90),pt(-2.12,.88,.89)],top);
  panel(p,[pt(1.22,-.85,.89),pt(2.08,-.88,.86),pt(2.08,.88,.86),pt(1.22,.85,.89)],top);
  for(const sign of [-1,1]){
   const l=sign<0?-1.35:1.22,h=sign<0?-.83:.67;
   panel(p,[pt(l,-.85,.90),pt(l,.85,.90),pt(h,.68,1.46),pt(h,-.68,1.46)],'#657379');
   panel(p,[pt(sign*2.12,-.88,.32),pt(sign*2.12,.88,.32),pt(sign*2.12,.88,.84),pt(sign*2.12,-.88,.84)],top);
  }
  panel(p,[pt(-.83,-.68,1.46),pt(.67,-.68,1.46),pt(.67,.68,1.46),pt(-.83,.68,1.46)],top);
 }
 // On the west lip, the survey image shows a short line of utility poles.
 // The individual post and wire positions here are illustrative.
 const poles=[[-253,-151],[-260,-119],[-268,-85],[-276,-51]];
 for(let i=0;i<poles.length;i++){
  const [x,z]=poles[i],p=object('Utility pole',x,z,8.7),y=p.y,L=8.2;
  line(p,[x,y-.25,z],[x,y+L+.2,z],.135,'#655649');
  line(p,[x-.9,y+L-.4,z-.22],[x+.9,y+L-.4,z+.22],.062,'#7d7465');
  if(!i)continue;
  const [px,pz]=poles[i-1],py=floor(px,pz);
  for(let j=0;j<4;j++){
   let u1=j/4,u2=(j+1)/4;
   const wire=(u,l)=>[px+(x-px)*u+l,py+(y-py)*u+7.95-4*u*(1-u)*.95,pz+(z-pz)*u+l*.2];
   const a=wire(u1,0),b=wire(u2,0),q=object('Utility wire',(a[0]+b[0])/2,(a[2]+b[2])/2,9);
   for(const l of [-.74,.74])line(q,wire(u1,l),wire(u2,l),.02,'#585b51');
  }
 }
 return output;
}
// Shared per-object Canvas renderer. The caller handles terrain and distance culling.
export function drawFieldProp(ctx,project,prop,pixelsPerMeter) {
 const screen=p=>project(p[0],p[1],p[2]);
 const panels=prop.panels.map(panel=>({color:panel.color,pts:panel.points.map(screen)}));
 if(prop.name==='Parked vehicle'||prop.name==='Doss rainwater cistern')panels.sort((a,b)=>b.pts.reduce((v,p)=>v+p.depth,0)/b.pts.length-a.pts.reduce((v,p)=>v+p.depth,0)/a.pts.length);
 for(const panel of panels){
  const pts=panel.pts;if(pts.some(p=>!p.ok))continue;
  ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=panel.color;ctx.fill();
 }
 for(const l of prop.lines){
  const thick=2*l.r*pixelsPerMeter;if(thick<.35)continue;
  const a=screen(l.a),b=screen(l.b);if(!a.ok||!b.ok)continue;
  ctx.lineWidth=Math.max(.55,thick);ctx.strokeStyle=l.color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
 }
}
