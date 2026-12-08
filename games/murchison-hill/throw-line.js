import * as T from './three.module.min.js';

// The windsock is aligned with the same crosswind and tailwind as the planes.
export function createThrowLine(scene,floor,origin,yaw,useGL){
 const forward={x:Math.sin(yaw),z:Math.cos(yaw)},right={x:-forward.z,z:forward.x};
 const at=(side,ahead,up=0)=>{const x=origin.x+side*right.x+ahead*forward.x,z=origin.z+side*right.z+ahead*forward.z;return [x,floor(x,z)+up,z]};
 const mast=at(-2.2,3.8),tip=[mast[0],mast[1]+1.9,mast[2]];
 const chalk=[],cloth=[],tints=[],group=new T.Group();
 for(let i=0;i<19;i++){
  const a=-1.60+.17*i,b=a+.15;
  chalk.push([at(a,.28,.044),at(a,.33,.044),at(b,.33,.044),at(b,.28,.044)]);
 }
 const palette=['#c6653e','#eedbb2','#c6653e','#eedbb2','#ae5538'];
 const sides=8,stripes=5,n=sides*stripes;
 const positions=new Float32Array(n*6*3),colors=new Float32Array(positions.length);
 const geometry=new T.BufferGeometry(),buffer=new T.BufferAttribute(positions,3);
 for(let j=0;j<stripes;j++)for(let k=0;k<sides;k++){
  const tint=new T.Color(palette[j]).multiplyScalar(.78+.19*(1+Math.sin(k*Math.PI/4))*.5);
  tints.push('#'+tint.getHexString());for(let p=0;p<6;p++)tint.toArray(colors,(j*sides+k)*18+p*3);
 }
 geometry.setAttribute('position',buffer);geometry.setAttribute('color',new T.BufferAttribute(colors,3));buffer.setUsage(T.DynamicDrawUsage);
 if(useGL){
  const mastMesh=new T.Mesh(new T.CylinderGeometry(.017,.024,1.9,8),new T.MeshLambertMaterial({color:0x827c69}));
  mastMesh.position.set(mast[0],mast[1]+.95,mast[2]);group.add(mastMesh);
  const clothMesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));clothMesh.frustumCulled=false;group.add(clothMesh);
  const stripe=new T.BufferGeometry(),xyz=[];for(const quad of chalk)for(const q of [0,1,2,0,2,3])xyz.push(...quad[q]);
  stripe.setAttribute('position',new T.Float32BufferAttribute(xyz,3));group.add(new T.Mesh(stripe,new T.MeshBasicMaterial({color:0xe3d9b5,side:T.DoubleSide})));scene.add(group);
 }
 group.visible=false;
 return {hide(){group.visible=false},update(w,time){
  group.visible=true;const windX=right.x*w.cross+forward.x*w.tail,windZ=right.z*w.cross+forward.z*w.tail,len=Math.hypot(windX,windZ);
  const x=windX/len,z=windZ/len,ring=[];
  for(let j=0;j<=stripes;j++){
   const f=j/stripes,r=.124-.075*f,flutter=Math.sin(time*6-f*3+w.phase)*.04*f;
   for(let k=0;k<sides;k++){const a=k*Math.PI*2/sides,b=Math.cos(a)*r+flutter;
    ring.push([tip[0]+x*.72*f+z*b,tip[1]-.11*f+Math.sin(a)*r+flutter*.65,tip[2]+z*.72*f-x*b])}
  }
  cloth.length=0;
  for(let j=0;j<stripes;j++)for(let k=0;k<sides;k++){const i=j*sides,next=(k+1)%sides;
   const q=[ring[i+k],ring[i+next],ring[i+next+sides],ring[i+k+sides]];cloth.push(q);
   if(useGL)for(const [a,b] of [0,1,2,0,2,3].entries())positions.set(q[b],(i+k)*18+a*3);
  }buffer.needsUpdate=true;
 },draw(ctx,project,cam){
  if(useGL||!group.visible||Math.hypot(mast[0]-cam.position.x,mast[2]-cam.position.z)>75)return;
  function fill(quad,color){const p=quad.map(v=>project(...v));if(p.some(q=>!q.ok))return;ctx.fillStyle=color;ctx.beginPath();p.forEach((q,i)=>ctx[i?'lineTo':'moveTo'](q.x,q.y));ctx.closePath();ctx.fill()}
  for(const q of chalk)fill(q,'#d8d4ae');
  const pole=project(...mast),head=project(...tip);if(pole.ok&&head.ok){ctx.strokeStyle='#898576';ctx.lineWidth=Math.max(1,Math.hypot(head.x-pole.x,head.y-pole.y)*.019);ctx.beginPath();ctx.moveTo(pole.x,pole.y);ctx.lineTo(head.x,head.y);ctx.stroke()}
  const sorted=cloth.map((q,i)=>({q,i,dist:(q[0][0]-cam.position.x)**2+(q[0][1]-cam.position.y)**2+(q[0][2]-cam.position.z)**2})).sort((a,b)=>b.dist-a.dist);
  for(const {q,i} of sorted)fill(q,tints[i])
 }};
}
