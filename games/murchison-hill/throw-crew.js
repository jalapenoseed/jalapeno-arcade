import * as T from './three.module.min.js';
import {makeFigure} from './excursion-actors.js';

const sizes=[1.075,1.045,1.10,1.005];
const slots=[[-1.72,.91],[2.14,.72],[-3.04,1.56]];
const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
const forward=new T.Vector3(),local=new T.Vector3(),invert=new T.Quaternion();
const wrist=new T.Vector3(),matrix=new T.Matrix4(),center=new T.Vector3();
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);

function pointArm(arm,s,upper,lower){
 // Resolve the forearm in the turned shoulder's coordinate system.
 arm.shoulder.quaternion.setFromUnitVectors(down,local.set(s*upper[0],upper[1],upper[2]).normalize());
 invert.copy(arm.shoulder.quaternion).invert();
 arm.elbow.quaternion.setFromUnitVectors(down,local.set(s*lower[0],lower[1],lower[2]).normalize().applyQuaternion(invert));
}
function stand(rig,index,active,charge,release,time){
 const {torso,hips,legs,arms,neck}=rig.joints;
 const side=index===0||index===3?-1:1,handIndex=side<0?0:1;
 const swing=ease(clamp(release/.62,0,1)),settle=ease(clamp((release-.62)/.38,0,1));
 const breathe=Math.sin(time*2.1+index*1.3);
 const lean=active?mix(-charge*.12,.16,swing):.008*breathe;
 hips.position.set(0,.739-.012*charge*(1-swing)*Number(active),0);
 hips.rotation.set(0,active?side*mix(-charge*.19,.16,swing):0,0);
 torso.rotation.set(-lean,active?side*mix(-.11-.48*charge,.49,swing):.075*breathe,active?side*(.036-.10*charge+.09*swing):.018*breathe);
 neck.rotation.set(active?-.07-.07*swing:-.05,active?-torso.rotation.y*.93:Math.sin(time*.46+index)*.13,0);
 for(let i=0;i<2;i++){
  const s=i?1:-1,leg=legs[i];
  leg.hip.rotation.set(active?(s===side?-.27:.31):s*.09,0,s*.082);
  leg.knee.rotation.x=active?(s===side?-.12:-.36):-.15;
  leg.ankle.rotation.x=-leg.hip.rotation.x-leg.knee.rotation.x;
  const arm=arms[i];
  if(active&&i===handIndex){
   const warm=clamp(charge,0,1);
   pointArm(arm,s,
    [mix(.15,.028,swing),mix(.09,.13-.15*settle,swing),mix(-.07+.27*warm,-.20,swing)],
    [mix(-.045,-.035,swing),mix(.195,.093-.14*settle,swing),mix(-.14,-.21,swing)]);
  }else if(active){
   pointArm(arm,s,[.12,-.13,-.068+.07*swing],[.034,-.16,-.12+.13*swing]);
  }else{
   // Each friend has their own sideline pose. One shades their eyes.
   if(index===2&&i===1){
    pointArm(arm,s,[.17,.085,-.078],[-.095,.19,-.065]);
   }else if(index===1&&i===0){
    pointArm(arm,s,[.11,-.13,.045],[-.07,-.12,-.12]);
   }else{
    pointArm(arm,s,[.08,-.19,.018],[.015,-.19,-.052+breathe*.012]);
   }
  }
 }
}
function ink(col,shade){
 const component=n=>Math.round(Math.min(255,((col>>n)&255)*shade));
 return 'rgb('+component(16)+','+component(8)+','+component(0)+')';
}

function makeShadowTexture(){
 const n=40,data=new Uint8Array(n*n*4);
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){
  const r=Math.hypot((x+.5-n/2)/(n/2),(z+.5-n/2)/(n/2)),k=4*(x+n*z);
  data[k]=data[k+1]=data[k+2]=255;data[k+3]=Math.round(255*Math.max(0,1-r)**1.45);
 }
 const texture=new T.DataTexture(data,n,n,T.RGBAFormat);texture.magFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
}

export function createThrowCrew(scene,floor,useGL){
 const rigs=sizes.map((scale,i)=>{
  const rig=makeFigure(T,i,false,true,{standing:true,canvas:!useGL});
  rig.group.scale.setScalar(scale);rig.group.visible=false;
  if(useGL)scene.add(rig.group);
  return rig;
 });
 let shadows=[];
 if(useGL){
  const disk=new T.PlaneGeometry(1.05,.57).rotateX(-Math.PI/2);
  const shade=new T.MeshBasicMaterial({map:makeShadowTexture(),color:0x353627,transparent:true,opacity:.43,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
  shadows=rigs.map(()=>{const mesh=new T.Mesh(disk,shade);mesh.visible=false;scene.add(mesh);return mesh});
 }
 let state=null,owner=0,savedCharge=0;
 const throwHand={x:0,y:0,z:0};
 function set(next){
  if(!next){
   state=null;
   rigs.forEach(r=>r.group.visible=false);shadows.forEach(s=>s.visible=false);
   return;
  }
  const {origin,yaw,time=0}=next,turn=((next.turn%4)+4)%4;
  const release=clamp(next.release||0,0,1);
  if(!state||owner!==turn||release===0)savedCharge=clamp(next.charge||0,0,1);
  state=next;owner=turn;
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  let bench=0;
  rigs.forEach((r,i)=>{
   const active=i===turn,[side,along]=active?[0,0]:slots[bench++];
   const x=origin.x+side*cos+along*sin,z=origin.z-side*sin+along*cos,y=floor(x,z);
   r.group.visible=true;r.group.position.set(x,y+.012,z);
   r.group.rotation.y=yaw+Math.PI+(active?0:-side*.30);
   stand(r,i,active,savedCharge,release,time);r.group.updateMatrixWorld(true);
   if(useGL){
    const shadow=shadows[i];shadow.visible=true;shadow.position.set(x,y+.024,z);
    local.set((floor(x-.18,z)-floor(x+.18,z))/.36,1,(floor(x,z-.18)-floor(x,z+.18))/.36).normalize();
    shadow.quaternion.setFromUnitVectors(up,local);shadow.rotateY(yaw+Math.PI);
   }
   if(active){
    const index=i===0||i===3?0:1;
    wrist.set(0,-.245,-.035).applyMatrix4(r.joints.arms[index].elbow.matrixWorld);
    Object.assign(throwHand,{x:wrist.x,y:wrist.y,z:wrist.z});
   }
  });
 }

 // Render the same posed ellipsoids as the 3D rig. Their projected covariance
 // preserves the tilt and thickness of a forearm even with an oblique camera.
 function draw(ctx,project,camera){
  if(useGL||!state)return;
  const cam=camera.position;camera.getWorldDirection(forward);
  const parts=[];
  ctx.save();
  for(const r of rigs){
   const foot=r.group.position;
   const px=project(foot.x,foot.y,foot.z),head=project(foot.x,foot.y+1.5,foot.z);
   if(!px.ok||!head.ok||Math.hypot(foot.x-cam.x,foot.z-cam.z)>95)continue;
   const scale=Math.hypot(px.x-head.x,px.y-head.y)/1.5;
   ctx.beginPath();ctx.ellipse(px.x,px.y,scale*.29,scale*.071,0,0,Math.PI*2);
   ctx.fillStyle='rgba(35,37,27,.24)';ctx.fill();
   for(const part of r.outlines){
    matrix.multiplyMatrices(part.parent.matrixWorld,part.matrix);
    const e=matrix.elements,x=e[12],y=e[13],z=e[14],q=project(x,y,z);if(!q.ok)continue;
    let xx=0,xy=0,yy=0;
    for(const k of [0,4,8]){
     const a=project(x+e[k],y+e[k+1],z+e[k+2]);if(!a.ok)continue;
     const u=(a.x-q.x)*(part.type==='box'?.56:1),v=(a.y-q.y)*(part.type==='box'?.56:1);
     xx+=u*u;xy+=u*v;yy+=v*v;
    }
    const sum=xx+yy,spread=Math.hypot(xx-yy,2*xy),rx=Math.sqrt((sum+spread)*.5),ry=Math.sqrt(Math.max(0,(sum-spread)*.5));
    if(ry<.24||rx<.45)continue;
    const depth=center.set(x-cam.x,y-cam.y,z-cam.z).dot(forward);
    parts.push({depth,x:q.x,y:q.y,rx,ry,angle:Math.atan2(2*xy,xx-yy)*.5,col:part.col});
   }
  }
  parts.sort((a,b)=>b.depth-a.depth);
  for(const p of parts){
   ctx.beginPath();ctx.ellipse(p.x,p.y,p.rx,p.ry,p.angle,0,Math.PI*2);
   if(p.ry>2){
    const radius=Math.max(2,p.rx*1.35),gx=p.x-p.ry*.38,gy=p.y-p.ry*.53;
    const grad=ctx.createRadialGradient(gx,gy,0,gx,gy,radius);
    grad.addColorStop(0,ink(p.col,1.15));grad.addColorStop(.66,ink(p.col,.95));grad.addColorStop(1,ink(p.col,.72));ctx.fillStyle=grad;
   }else ctx.fillStyle=ink(p.col,1);
   ctx.fill();
  }
  ctx.restore();
 }
 return {set,hand:()=>state?throwHand:null,draw};
}
