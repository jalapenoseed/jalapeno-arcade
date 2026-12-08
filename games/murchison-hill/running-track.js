// The straightaways and semicircles share the oval fitted to the campus aerial.
import * as T from './three.module.min.js';
const inner=31.68,lane=1.36,half=49.99;
function perimeter(radius){
 const points=[];
 for(const sign of [1,-1]){
  for(let i=0;i<30;i++)points.push([sign*(-half+2*half*i/30),-sign*radius]);
  for(let i=0;i<44;i++){
   const theta=i*Math.PI/44-Math.PI/2;
   points.push([sign*(half+radius*Math.cos(theta)),sign*radius*Math.sin(theta)]);
  }
 }
 return points;
}
export function runningTrack(scene,floor){
 const segments=[],pos=[],colors=[];const rim=new T.Color(),chalk=new T.Color();
 const point=(s,l,h)=>{const x=-169.15-.46565*s+.88497*l,z=-51.37+.88497*s+.46565*l;return [x,floor(x,z)+h,z]};
 function band(radius,width,edge){
  const p=perimeter(radius-width/2),q=perimeter(radius+width/2);
  for(let i=0;i<p.length;i++){
   const j=(i+1)%p.length,y=edge?.047:.032;
   const verts=[point(...p[i],y),point(...q[i],y),point(...q[j],y),point(...p[j],y)];
   const center=[(verts[0][0]+verts[2][0])/2,(verts[0][2]+verts[2][2])/2];
   const tint=(edge?rim:chalk).set(edge?'#ab9e88':'#e9dbca').multiplyScalar(.88+.09*Math.sin(i*1.83));
   segments.push({verts,center,edge});
   for(const k of [0,1,2,0,2,3]){pos.push(...verts[k]);colors.push(tint.r,tint.g,tint.b)}
  }
 }
 band(inner-.095,.15,true);band(inner+lane*5+.078,.13,true);
 for(let i=0;i<=5;i++)band(inner+lane*i,i===0||i===5?.115:.085,false);
 let mesh;
 if(scene){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));scene.add(mesh);
 }
 return {season(snow){if(mesh)mesh.visible=!snow},draw(ctx,project,camera,snow){
  if(snow||Math.hypot(camera.position.x+169,camera.position.z+51)>175)return;
  ctx.save();
  for(const {verts,center,edge} of segments){
   const dist=Math.hypot(center[0]-camera.position.x,center[1]-camera.position.z);
   if(dist>72)continue;
   const points=verts.map(p=>project(...p));if(!points.every(p=>p.ok)||points.every(p=>p.x<0)||points.every(p=>p.x>ctx.canvas.width))continue;
   ctx.globalAlpha=.88*Math.min(1,(72-dist)/22);ctx.fillStyle=edge?'#aa9b82':'#ded4bf';
   ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();
  }
  ctx.restore();
 }};
}
