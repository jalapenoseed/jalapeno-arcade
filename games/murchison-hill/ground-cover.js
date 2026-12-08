import * as T from './three.module.min.js';
import {canopyPoints} from './geo/canopy-points.js';
import {districtCanopy} from './geo/canopy-district.js';
import {coreColorRuns,districtColorRuns} from './geo/ground-cover-mask.js';

const CELL=8, PATCH=720, TAU=2*Math.PI;
const MOWN=4, DRY=3;
function unpack(encoded){
 const runs=atob(encoded),result=new Uint8Array(PATCH*PATCH);let cursor=0;
 for(let i=0;i<runs.length;i++){
  const b=runs.charCodeAt(i),end=cursor+(b&31);
  result.fill(b>>5,cursor,end);cursor=end;
 }
 if(cursor!==result.length)throw new Error('Invalid ground cover raster');
 return result;
}
const core=unpack(coreColorRuns),district=unpack(districtColorRuns);

export function coverSurface(x,z){
 const near=Math.max(Math.abs(x),Math.abs(z));
 if(near>=1440)return 0;
 const campus=near<360,scale=campus?1:.25;
 return (campus?core:district)[Math.floor(z*scale+360)*PATCH+Math.floor(x*scale+360)];
}

const trees=new Map(),cellKey=(a,b)=>a+b*4096;
for(const [x,z,r,height] of canopyPoints.concat(districtCanopy)){
 const dx=x+169.15,dz=z+51.37;
 if(Math.hypot(Math.max(0,Math.abs(dx*(-.46565)+dz*.88497)-50),dx*.88497+dz*.46565)<40)continue;
 const key=cellKey(Math.floor(x/CELL),Math.floor(z/CELL));
 if(!trees.has(key))trees.set(key,[]);
 trees.get(key).push({x,z,r,height});
}
function randomizer(i,j){
 let n=(Math.imul(i+149,73856093)^Math.imul(j-37,19349663)^18337)>>>0;
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}

// Geometry dimensions are metres. Folded blades, chips and leaves keep distinct
// profiles when the player walks around them or looks back uphill.
function tuft(random,stemCount,straw=false){
 const faces=[];
 for(let i=0;i<stemCount;i++){
  const angle=random()*TAU,dist=Math.sqrt(random())*.09;
  const x=Math.cos(angle)*dist,z=Math.sin(angle)*dist;
  const h=(straw?.15:.09)+random()*(straw?.23:.14),bend=.02+random()*.10;
  const a=angle+(random()-.5)*1.7,dx=Math.cos(a),dz=Math.sin(a);
  const w=.008+random()*.011,mx=x+dx*bend*.24,mz=z+dz*bend*.24;
  const point=(x,y,z,s)=>[x,y,z,s];
  const l=point(x+dz*w,0,z-dx*w,.44),r=point(x-dz*w,0,z+dx*w,.65);
  const mid=point(mx+dx*.005,h*.52,mz+dz*.005,1),ml=point(mx+dz*w*.7,h*.5,mz-dx*w*.7,.78);
  const mr=point(mx-dz*w*.7,h*.5,mz+dx*w*.7,.99),tip=point(x+dx*bend,h,z+dz*bend,1.18);
  faces.push([l,r,mid],[l,mid,ml],[r,mr,mid],[ml,mid,tip],[mid,mr,tip]);
  if(straw&&i%5===0){
   let node=point(x+dx*bend*.94,h*.95,z+dz*bend*.94,.85);
   faces.push([node,point(node[0]+.012,h+.028,node[2]-.009,1.17),tip]);
  }
 }
 return faces;
}

function rosette(random){
 const faces=[];
 for(let i=0;i<7;i++){
  const a=i*2.399+random()*.48,dx=Math.cos(a),dz=Math.sin(a),len=.055+random()*.09,w=.012+random()*.025;
  const l=[dx*len*.52+dz*w,.035,dz*len*.52-dx*w,.79];
  const r=[dx*len*.52-dz*w,.029,dz*len*.52+dx*w,.95];
  const base=[0,.012,0,.50],rib=[dx*len*.55,.05,dz*len*.55,1.1],tip=[dx*len,.025+random()*.05,dz*len,1.02];
  faces.push([base,l,rib],[base,rib,r],[l,tip,rib],[rib,tip,r]);
 }
 return faces;
}

function litter(random){
 const faces=[];
 for(let i=0;i<5;i++){
  const x=(random()-.5)*.30,z=(random()-.5)*.29,a=random()*TAU,dx=Math.cos(a),dz=Math.sin(a);
  const len=.045+random()*.047,w=.010+random()*.014;
  const base=[x,.007,z,.63],rib=[x+dx*len*.56,.021,z+dz*len*.56,1.1];
  const l=[rib[0]+dz*w,.012,rib[2]-dx*w,.70],r=[rib[0]-dz*w,.015,rib[2]+dx*w,1.15];
  const tip=[x+dx*len,.011+random()*.015,z+dz*len,1.1];
  faces.push([base,rib,l],[base,r,rib],[l,rib,tip],[rib,r,tip]);
 }
 return faces;
}

function limestone(random){
 const faces=[];
 for(let j=0;j<3;j++){
  const cx=(random()-.5)*.19,cz=(random()-.5)*.17,r=.027+random()*.055,y=.018+random()*.033;
  const bottom=[],top=[];
  for(let i=0;i<6;i++){
   const a=(i+random()*.30)*TAU/6,dx=Math.cos(a)*(r+random()*.012),dz=Math.sin(a)*r*.72;
   bottom.push([cx+dx,0,cz+dz,.46]);top.push([cx+dx*.73+.001,y*(.64+random()*.31),cz+dz*.69,.84+random()*.08]);
  }
  const center=[cx-.006,y,cz+.002,1.06];
  for(let i=0;i<6;i++){const k=(i+1)%6;
   faces.push([center,top[i],top[k]],[top[i],bottom[i],bottom[k]],[top[i],bottom[k],top[k]]);
  }
 }
 return faces;
}

function root(){
 const faces=[],layers=[];
 for(const [x,y,w,h] of [[0,0,.17,.25],[.22,0,.115,.12],[.57,0,.085,.065],[.96,0,.036,.028],[1.18,0,.01,.007]]){
  const z=Math.sin(x*5)*.047;
  layers.push([[x,y,z+w,.51],[x,y+h*.69,z+w*.50,.83],[x,y+h,z,.98],[x,y+h*.62,z-w*.58,.65],[x,y,z-w,.44]]);
 }
 for(let i=1;i<layers.length;i++)for(let j=1;j<5;j++){
  const a=layers[i-1][j-1],b=layers[i-1][j],c=layers[i][j],d=layers[i][j-1];
  faces.push([a,b,c],[a,c,d]);
 }
 return faces;
}
const generate=randomizer(18,55);
const shapes=[
 {key:'grass',faces:tuft(generate,13),colors:['#717b47','#7c8450','#8b8957'],winter:'#b5b4a1',wind:true},
 {key:'seed heads',faces:tuft(generate,9,true),colors:['#8d8759','#9a8c5d','#aa9767'],winter:'#b9ae91',wind:true},
 {key:'broadleaf weeds',faces:rosette(generate),colors:['#606d45','#707a4c','#778056'],winter:'#979c89'},
 {key:'oak leaves',faces:litter(generate),colors:['#8a765a','#927d5c','#a58b63'],winter:'#a4947f'},
 {key:'limestone',faces:limestone(generate),colors:['#b5a78f','#b2a48c','#c3b8a1'],winter:'#c4c4b9'},
 {key:'root flare',faces:root(),colors:['#695f4d','#655844','#746650'],winter:'#827969'}
];
const cornerColor=new T.Color(),matrixObj=new T.Object3D(),up=new T.Vector3(0,1,0),normal=new T.Vector3(),rotation=new T.Quaternion();
function shapeGeometry(shape){
 const pos=[],color=[];
 for(const face of shape.faces)for(const [x,y,z,shade] of face){
  pos.push(x,y,z);color.push(shade*.97,shade,shade*(.87+.09*shade));
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 return g;
}

const windTime={value:0};
function makeBatch(scene,shape,capacity){
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:true});
 if(shape.wind){
  mat.onBeforeCompile=shader=>{
   shader.uniforms.uMeadowTime=windTime;
   shader.vertexShader='uniform float uMeadowTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec3 origin=instanceMatrix[3].xyz;
     float sway=sin(dot(origin.xz,vec2(.49,.31))+uMeadowTime*1.7);
     transformed.x+=sway*position.y*position.y*.19;
     transformed.z+=sway*position.y*position.y*.11;`);
  };
 }
 const mesh=new T.InstancedMesh(shapeGeometry(shape),mat,capacity);
 mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
 scene.add(mesh);return mesh;
}
const palettes=shapes.map(s=>[...s.colors,s.winter].map(hex=>new T.Color(hex)));
function buildChunk(i,j,floor,blocks){
 const random=randomizer(i,j),objects=[],startX=i*CELL,startZ=j*CELL,localTrees=[];
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
  const bucket=trees.get(cellKey(a,b));if(bucket)localTrees.push(...bucket);
 }
 function add(type,x,z,yaw,scale,height=scale){
  const sx=type===0||type===1?0:(floor(x+.26,z)-floor(x-.26,z))/.52;
  const sz=type===0||type===1?0:(floor(x,z+.26)-floor(x,z-.26))/.52;
  objects.push({type,x,z,y:floor(x,z)+.013,scale,height,yaw,sx,sz,color:Math.floor(random()*3),keep:random()});
 }
 // Stratified cells prevent empty holes and don't pop as the camera moves.
 for(let b=0;b<12;b++)for(let a=0;a<12;a++){
  const x=startX+(a+random())*CELL/12,z=startZ+(b+random())*CELL/12;
  const kind=coverSurface(x,z);if(!kind||blocks?.(x,z))continue;
  let shade=0;
  for(const tr of localTrees){
   const dx=x-tr.x,dz=z-tr.z,r=tr.r*.94,d=dx*dx+dz*dz;
   if(d<r*r)shade=Math.max(shade,1-d/(r*r));
  }
  const chance=random(),yaw=random()*TAU,scale=.67+random()*.75;
  if(shade>.12&&chance<.36+shade*.46){
   add(3,x,z,yaw,scale*(1.1+shade*.60));continue;
  }
  if(kind===MOWN){if(chance<.32)add(0,x,z,yaw,scale*.77,scale*.35);continue}
  if(kind===DRY){
   if(chance<.25)add(4,x,z,yaw,scale);
   else if(chance<.42)add(1,x,z,yaw,scale*.70,scale*.53);
   else if(chance<.56)add(0,x,z,yaw,scale*.66);continue;
  }
  if(chance<.06)add(2,x,z,yaw,scale);
  else if(chance<.13&&shade<.32)add(1,x,z,yaw,scale);
  else if(chance<.81)add(0,x,z,yaw,scale,scale*(kind===1?.65:.88));
 }
 const stems=trees.get(cellKey(i,j))||[];
 for(const tr of stems){
  if(!coverSurface(tr.x,tr.z)||blocks?.(tr.x,tr.z))continue;
  const extent=Math.min(1.7,Math.max(.5,tr.r*.20));
  for(let k=0;k<5;k++){
   const a=k*TAU/5+random()*.55,off=extent*.075;
   add(5,tr.x+Math.cos(a)*off,tr.z+Math.sin(a)*off,-a,extent*(.75+random()*.30),extent*.72);
  }
 }
 return objects;
}

// Bake the same geometry into tiny orthographic sprites for the software renderer.
const sprites=new Map();
function sprite(type,color,direction,winter){
 const key=type+','+color+','+direction+','+winter;if(sprites.has(key))return sprites.get(key);
 const s=shapes[type],faces=s.faces,a=direction*TAU/8,co=Math.cos(a),si=Math.sin(a);
 const ppm=type===5?75:200,base=type===5?98:42;
 const cv=document.createElement('canvas');cv.width=base*2;cv.height=type===5?108:120;
 const ctx=cv.getContext('2d'),anchorY=type===5?71:95,baseColor=palettes[type][winter?3:color];
 const parts=faces.map(f=>{
  const points=f.map(([x,y,z,light])=>{const d=x*si+z*co;return [base+ppm*(x*co-z*si),anchorY-ppm*(y*.96-d*.28),d,light]});
  return {points,depth:points.reduce((sum,v)=>sum+v[2],0)};
 }).sort((a,b)=>a.depth-b.depth);
 for(const {points} of parts){
  const shade=(points[0][3]+points[1][3]+points[2][3])/3;
  cornerColor.copy(baseColor).multiplyScalar(shade);
  ctx.fillStyle='#'+cornerColor.getHexString();ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);ctx.lineTo(points[1][0],points[1][1]);ctx.lineTo(points[2][0],points[2][1]);ctx.closePath();ctx.fill();
 }
 const entry={cv,ppm,anchorX:base,anchorY};sprites.set(key,entry);return entry;
}

export function createGroundCover({scene=null,floor,blocks}){
 const chunks=new Map(),batches=scene?shapes.map((s,i)=>makeBatch(scene,s,[7500,2000,1100,3600,1600,1400][i])):null;
 let lastI=null,lastJ=null,lastWinter=null,active=[];
 const load=(x,z,winter)=>{
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL);
  if(i===lastI&&j===lastJ&&winter===lastWinter)return false;
  lastI=i;lastJ=j;lastWinter=winter;active=[];
  const keep=new Set(),radius=scene?3:2;
  for(let iz=j-radius;iz<=j+radius;iz++)for(let ix=i-radius;ix<=i+radius;ix++){
   const key=cellKey(ix,iz);keep.add(key);
   if(!chunks.has(key))chunks.set(key,buildChunk(ix,iz,floor,blocks));
   for(const obj of chunks.get(key)){
    if(winter&&obj.type!==5&&obj.keep>(obj.type===1?.54:.19))continue;
    if(scene&&obj.type!==5){
     // Retain full clump density at foot level. Farther plants have a
     // smaller screen footprint and can be sampled more sparsely.
     const d=Math.hypot(obj.x-(i+.5)*CELL,obj.z-(j+.5)*CELL);
     const density=d<10?1:d<17?.60:d<24?.26:.095;
     if(obj.keep>density)continue;
    }
    active.push(obj);
   }
  }
  for(const key of chunks.keys())if(!keep.has(key))chunks.delete(key);
  return true;
 };
 return {
  update(x,z,winter=false,cameraY){
   if(!batches)return;
   const airborne=Number.isFinite(cameraY)&&cameraY-floor(x,z)>42;
   for(const mesh of batches)mesh.visible=!airborne;
   if(airborne)return;
   windTime.value=performance.now()*.001;
   if(!load(x,z,winter))return;
   for(const mesh of batches)mesh.count=0;
   for(const obj of active){
    const mesh=batches[obj.type];if(mesh.count>=mesh.instanceMatrix.count)continue;
    matrixObj.position.set(obj.x,obj.y,obj.z);
    matrixObj.quaternion.setFromUnitVectors(up,normal.set(-obj.sx,1,-obj.sz).normalize());
    matrixObj.quaternion.multiply(rotation.setFromAxisAngle(up,obj.yaw));
    matrixObj.scale.set(obj.scale,obj.height*(winter?.74:1),obj.scale);matrixObj.updateMatrix();
    mesh.setMatrixAt(mesh.count,matrixObj.matrix);mesh.setColorAt(mesh.count,palettes[obj.type][winter?3:obj.color]);mesh.count++;
   }
   for(const mesh of batches){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  },
  draw(ctx,project,camera,winter=false){
   const {x,z,y}=camera.position;if(y-floor(x,z)>30)return;load(x,z,winter);
   const v=camera.getWorldDirection(normal),h=Math.hypot(v.x,v.z)||1,fx=v.x/h,fz=v.z/h,rightX=-fz,rightZ=fx;
   const half=Math.tan(camera.fov*Math.PI/360)*camera.aspect,visible=[];
   for(const obj of active){
    const dx=obj.x-x,dz=obj.z-z,depth=dx*fx+dz*fz;
    if(depth<.45||depth>19||Math.abs(dx*rightX+dz*rightZ)>depth*half+1.5)continue;
    if(depth>7&&obj.keep>(obj.type===5?1:Math.max(.13,1-(depth-7)*.068)))continue;
    visible.push([depth,obj]);
   }
   visible.sort((a,b)=>b[0]-a[0]);
   const angle=Math.atan2(-fx,-fz);
   for(const [depth,obj] of visible){
    const p=project(obj.x,obj.y,obj.z),top=project(obj.x,obj.y+1,obj.z);
    if(!p.ok||!top.ok)continue;const pixels=Math.abs(p.y-top.y);if(pixels*obj.scale<2.4)continue;
    const dir=((Math.round((angle-obj.yaw)*8/TAU)%8)+8)%8;
    const spr=sprite(obj.type,obj.color,dir,winter),sx=obj.scale*pixels/spr.ppm,sy=obj.height*(winter?.74:1)*pixels/spr.ppm;
    ctx.drawImage(spr.cv,p.x-spr.anchorX*sx,p.y-spr.anchorY*sy,spr.cv.width*sx,spr.cv.height*sy);
   }
  }
 };
}
