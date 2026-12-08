import * as T from './three.module.min.js';
import {createFieldPlay,golfPin} from './field-play.js';
import {createAthleteArt} from './field-athletes.js';

function football(){
 // Truncate an icosahedron to sew twelve dark pentagons between the pale panels.
 const raw=new T.IcosahedronGeometry(1,0),src=raw.attributes.position;
 const seams=new Map(),verts=[],colors=[];
 const white=new T.Color('#f5efd9'),dark=new T.Color('#293e43');
 function face(ring,tint){
  const c=ring.reduce((a,v)=>a.add(v),new T.Vector3()).multiplyScalar(1/ring.length).normalize();
  for(let i=0;i<ring.length;i++)for(const v of [c,ring[i],ring[(i+1)%ring.length]]){
   verts.push(v.x,v.y,v.z);colors.push(tint.r,tint.g,tint.b);
  }
 }
 for(let i=0;i<src.count;i+=3){
  const tri=[0,1,2].map(n=>new T.Vector3().fromBufferAttribute(src,i+n)),hex=[];
  for(let j=0;j<3;j++){
   const a=tri[j],b=tri[(j+1)%3],v=a.clone().lerp(b,1/3).normalize(),w=a.clone().lerp(b,2/3).normalize();hex.push(v,w);
   const key=a.toArray().map(n=>n.toFixed(4)).join(':').replaceAll('-0.0000','0.0000');
   if(!seams.has(key))seams.set(key,{axis:a,points:[]});seams.get(key).points.push(v);
  }
  face(hex,white);
 }
 for(const {axis,points} of seams.values()){
  const basis=points[0].clone().addScaledVector(axis,-points[0].dot(axis)).normalize(),across=new T.Vector3().crossVectors(axis,basis);
  points.sort((a,b)=>Math.atan2(a.dot(across),a.dot(basis))-Math.atan2(b.dot(across),b.dot(basis)));face(points,dark);
 }
 raw.dispose();const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
}
export function createFieldActivity(scene,floor,useGL){
 const game=createFieldPlay(floor),art=createAthleteArt(scene,useGL),soccer=game.soccerBall;
 const pin={...golfPin,y:floor(golfPin.x,golfPin.z),ht:1.24,type:'chipPin'};
 let balls=game.golfBalls,bag=null,matchBall,smallBalls,matrix=new T.Matrix4();
 if(useGL){
  bag=new T.Group();scene.add(bag);matchBall=football();matchBall.scale.setScalar(soccer.r);bag.add(matchBall);
  smallBalls=new T.InstancedMesh(new T.SphereGeometry(.043,8,6),new T.MeshLambertMaterial({color:0xfff5d3}),20);
  smallBalls.frustumCulled=false;smallBalls.instanceMatrix.setUsage(T.DynamicDrawUsage);bag.add(smallBalls);
  const pole=new T.Mesh(new T.CylinderGeometry(.013,.018,pin.ht,6),new T.MeshLambertMaterial({color:0xf2e3c3}));
  pole.position.set(pin.x,pin.y+pin.ht/2,pin.z);bag.add(pole);
  const flag=new T.BufferGeometry();flag.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.40,-.12,.06,0,-.26,0],3));
  const cloth=new T.Mesh(flag,new T.MeshBasicMaterial({color:0xed8750,side:T.DoubleSide}));cloth.position.set(pin.x,pin.y+pin.ht,pin.z);bag.add(cloth);
 }
 let actors=game.actors;
 function step(dt,cam){
  game.step(dt);balls=game.golfBalls;
  actors=game.actors.filter(a=>Math.hypot(cam.x-a.x,cam.z-a.z)<510);
  if(!useGL)return;
  art.update(actors,game.time);
  bag.visible=actors.length>0;if(!bag.visible)return;
  matchBall.position.set(soccer.x,soccer.y,soccer.z);matchBall.rotation.set(soccer.spin*.82,soccer.spin*.31,soccer.spin*.48);
  smallBalls.count=balls.length;balls.forEach((b,i)=>{matrix.makeTranslation(b.x,b.y,b.z);smallBalls.setMatrixAt(i,matrix)});smallBalls.instanceMatrix.needsUpdate=true;
 }
 function draw(ctx,project,camera,o){
  if(o.type==='athlete'){art.draw(ctx,project,camera,o,game.time);return}
  if(o===pin){
   const p=project(o.x,o.y,o.z),q=project(o.x,o.y+o.ht,o.z),a=project(o.x+.40,o.y+1.12,o.z+.06),b=project(o.x,o.y+.98,o.z);
   if(!p.ok||!q.ok||!a.ok||!b.ok)return;
   ctx.strokeStyle='#dfd5b7';ctx.lineWidth=Math.max(.5,Math.abs(p.y-q.y)*.018);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
   ctx.fillStyle='#e98752';ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.fill();return;
  }
  const p=project(o.x,o.y,o.z),up=project(o.x,o.y+1,o.z);
  if(!p.ok||!up.ok)return;
  const r=o.r*Math.hypot(up.x-p.x,up.y-p.y);if(r<.30)return;
  const g=project(o.x,floor(o.x,o.z)+.018,o.z);
  if(g.ok){ctx.fillStyle='rgba(45,43,31,.28)';ctx.beginPath();ctx.ellipse(g.x,g.y,r*1.12,Math.max(.4,r*.32),0,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle='#fff4d7';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.48,r),0,Math.PI*2);ctx.fill();
  if(o===soccer&&r>1.45){
   ctx.fillStyle='#344343';for(let k=0;k<3;k++){
    const a=o.spin*.42+k*2.094+.3,x=p.x+Math.cos(a)*r*.54,y=p.y+Math.sin(a)*r*.47;
    ctx.beginPath();for(let j=0;j<5;j++){const t=a+j*1.257;ctx[j?'lineTo':'moveTo'](x+r*.30*Math.cos(t),y+r*.30*Math.sin(t))}ctx.fill()
   }
  }
 }
 return {game,step,draw,get objects(){return [...actors,soccer,pin,...balls]}};
}
