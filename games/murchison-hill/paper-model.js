import * as T from './three.module.min.js';

// Local +Z is the nose. Looking over the tail, the right wing is on local −X.
// Each panel carries its own ink, so the notebook lines bend at real creases.
const ivory='#fff5dc', cream='#efdfbb', crease='#b5ac91', rule='#99b7bf';
const pencil='#868379', margin='#d9a39b';
const TAU=Math.PI*2;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

function clipped(vertices,field,threshold,above){
 const result=[];
 for(let i=0;i<vertices.length;i++){
  const a=vertices[i],b=vertices[(i+1)%vertices.length];
  const av=field(a)-threshold,bv=field(b)-threshold;
  const ina=above?av>=0:av<=0,inb=above?bv>=0:bv<=0;
  if(ina)result.push(a);
  if(ina!==inb)result.push(mix(a,b,av/(av-bv)));
 }
 return result;
}

function makeFold(name){
 const dart=name==='dart';
 const faces=[];
 const nose=dart?[0,.021,.330]:[0,.027,.292];
 const tail=dart?-.269:-.210;
 for(const side of [-1,1]){
  const p=(x,y,z)=>[x*side,y,z];
  const front=p(...nose),key=p(.001,-.044,tail+.012);
  const channel=p(dart?.035:.052,.002,tail+.018);
  const hem=p(dart?.089:.12,.015,tail+.056);
  const tip=p(dart?.225:.292,dart?.043:.065,dart?-.271:-.20);
  const mid=p(dart?.145:.255,dart?.037:.055,dart?-.046:.038);
  const leading=p(dart?.071:.144,dart?.021:.043,dart?.156:.175);
  const folded=p(dart?.024:.062,.014,dart?.175:.173);
  const ridge=p(0,.030,tail+.022);
  const noseUnder=p(.001,-.002,nose[2]-.008);
  function panel(vertices,color,ink=false){
   const face={vertices,color,marks:[]};
   faces.push(face);
   if(!ink)return;
   // Slightly skew the ruling across each wing, as it would lie on a folded sheet.
   const ruling=v=>v[2]+side*v[0]*(dart?.26:.39);
   function band(field,a,b,tint,lift){
    const poly=clipped(clipped(vertices,field,a,true),field,b,false);
    if(poly.length>=3)face.marks.push({vertices:poly.map(v=>[v[0],v[1]+lift,v[2]]),color:tint});
   }
   const min=Math.min(...vertices.map(ruling)),max=Math.max(...vertices.map(ruling));
   for(let n=Math.ceil(min/.039);n*.039<=max;n++)band(ruling,n*.039,n*.039+.00155,rule,.0006);
   const x=v=>side*v[0];
   band(x,dart?.097:.154,dart?.099:.156,margin,.0008);
   // Broad pencil flashes pass across the fold. The thin second stroke follows the first.
   const flash=v=>side*v[0]+(v[2]-tail)*(dart?.41:.21);
   const mark=dart?.191:.247;
   band(flash,mark,mark+.020,'accent',.0011);
   band(flash,mark+.026,mark+.030,'accent',.0011);
  }
  panel([key,noseUnder,front],side>0?'#aba68e':'#939789');
  panel([key,front,ridge],side>0?'#beb89e':'#d5c8aa');
  panel([ridge,front,channel],side>0?'#d8ceb0':'#f1e3c4');
  panel([channel,front,folded],side>0?cream:'#e3d8bf',true);
  panel([channel,folded,hem],side>0?'#e4d9bb':cream,true);
  panel([hem,folded,leading],side>0?'#f8eacb':ivory,true);
  panel([hem,leading,mid],side>0?ivory:'#fff8e5',true);
  panel([hem,mid,tip],side>0?'#f3e6c9':'#e8deca',true);
  panel([folded,front,leading],side>0?'#e5d8b9':'#f2e5c7',true);
  // Narrow return folds and blunt, double-thickness trailing paper edges.
  const low=v=>[v[0]*.99,v[1]-.004,v[2]+.003];
  for(const [a,b] of [[ridge,channel],[channel,hem],[hem,tip],[tip,mid]]){
   panel([a,b,low(b),low(a)],side>0?crease:pencil);
  }
 }
 return faces;
}

function buildMesh(faces){
 const positions=[],colors=[],accents=[];
 for(const face of faces)for(const patch of [face,...face.marks]){
  const tint=new T.Color(patch.color==='accent'?'#b95a3a':patch.color),poly=patch.vertices;
  for(let i=1;i<poly.length-1;i++)for(const j of [0,i,i+1]){
   if(patch.color==='accent')accents.push(colors.length);
   positions.push(...poly[j]);colors.push(tint.r,tint.g,tint.b);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const attr=new T.Float32BufferAttribute(colors,3);
 g.setAttribute('color',attr);g.computeBoundingSphere();
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.rotation.order='YXZ';
 return {mesh,paint(tint){
  const c=new T.Color(tint);for(const i of accents)attr.setXYZ(i/3,c.r,c.g,c.b);
  attr.needsUpdate=true;
 }};
}

function softShadow(){
 const n=48,rgba=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const d=((x+.5)/n*2-1)**2+((y+.5)/n*2-1)**2,at=4*(y*n+x);
  rgba[at]=rgba[at+1]=rgba[at+2]=255;
  rgba[at+3]=Math.round(255*Math.max(0,1-d)**1.55);
 }
 const texture=new T.DataTexture(rgba,n,n);texture.magFilter=T.LinearFilter;
 texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
 const geometry=new T.BufferGeometry();geometry.setIndex([0,1,2,0,2,3]);
 const vertices=new T.Float32BufferAttribute(new Float32Array(12),3);
 geometry.setAttribute('position',vertices);geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
 const material=new T.MeshBasicMaterial({map:texture,color:0x2f3328,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
 const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;
 return {mesh,material,vertices};
}

export function createPaperModel(scene,floor,useGL){
 const folds={dart:makeFold('dart'),glider:makeFold('glider')};
 const meshes=useGL?{dart:buildMesh(folds.dart),glider:buildMesh(folds.glider)}:null;
 const shadow=useGL?softShadow():null;
 if(useGL){for(const rig of Object.values(meshes)){rig.mesh.visible=false;scene.add(rig.mesh)}shadow.mesh.visible=false;scene.add(shadow.mesh)}
 let pose=null,fold='dart',accent,spreadX=0,spreadZ=0,alpha=0,centerX=0,centerZ=0;
 let sy=0,cy=1,sp=0,cp=1,sb=0,cb=1;
 const shadowAt=(u,v)=>{
  const x=centerX+cy*u*spreadX+sy*v*spreadZ,z=centerZ-sy*u*spreadX+cy*v*spreadZ;
  return [x,floor(x,z)+.034,z];
 };
 function world(v){
  const x=cb*v[0]-sb*v[1],y=sb*v[0]+cb*v[1];
  const r=cp*v[2]-sp*y;
  return [pose.x+cy*x+sy*r,pose.y+cp*y+sp*v[2],pose.z-sy*x+cy*r];
 }
 function set(next){
  pose=next;if(!next){if(useGL){shadow.mesh.visible=false;for(const rig of Object.values(meshes))rig.mesh.visible=false}return}
  fold=next.fold==='glider'?'glider':'dart';
  const nextColor=next.color??'#cc643e';
  const color=typeof nextColor==='number'?'#'+(nextColor>>>0).toString(16).padStart(6,'0').slice(-6):nextColor;
  if(color!==accent){accent=color;if(useGL)for(const rig of Object.values(meshes))rig.paint(accent)}
  const yaw=next.yaw||0,pitch=next.pitch||0,bank=next.bank||0;
  sy=Math.sin(yaw);cy=Math.cos(yaw);sp=Math.sin(pitch);cp=Math.cos(pitch);sb=Math.sin(bank);cb=Math.cos(bank);
  const height=Math.max(0,next.y-floor(next.x,next.z));
  spreadX=(fold==='glider'?.33:.28)+Math.min(height,6)*.055;
  spreadZ=.35+Math.min(height,6)*.03;alpha=.38*Math.exp(-height*.33);
  centerX=next.x+Math.min(height*.16,2);centerZ=next.z+Math.min(height*.13,1.8);
  if(!useGL)return;
  for(const [k,rig] of Object.entries(meshes))rig.mesh.visible=k===fold;
  const mesh=meshes[fold].mesh;mesh.position.set(next.x,next.y,next.z);
  mesh.rotation.set(-pitch,yaw,bank,'YXZ');
  shadow.mesh.visible=alpha>.025;
  if(shadow.mesh.visible){
   shadow.material.opacity=alpha;
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
   corners.forEach(([u,v],i)=>shadow.vertices.setXYZ(i,...shadowAt(u,v)));
   shadow.vertices.needsUpdate=true;
  }
 }
 function draw(ctx,project,camera){
  if(!pose||useGL)return;
  const origin=project(pose.x,pose.y,pose.z);
  if(!origin.ok)return;
  ctx.save();
  function polygon(ps,color){
   if(ps.length<3||!ps.every(p=>p.ok))return;
   ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(ps[0].x,ps[0].y);
   for(let j=1;j<ps.length;j++)ctx.lineTo(ps[j].x,ps[j].y);
   ctx.closePath();ctx.fill();
  }
  if(alpha>.025){
   for(let i=0;i<4;i++){const radius=1-.17*i,pts=[];
    for(let j=0;j<16;j++)pts.push(project(...shadowAt(Math.cos(j*TAU/16)*radius,Math.sin(j*TAU/16)*radius)));
    polygon(pts,'rgba(40,44,32,'+(alpha*.25)+')');
   }
  }
  const sorted=folds[fold].map(face=>{
   const ps=face.vertices.map(world);
   const d=ps.reduce((sum,v)=>sum+(v[0]-camera.position.x)**2+(v[1]-camera.position.y)**2+(v[2]-camera.position.z)**2,0)/ps.length;
   return {face,ps,d};
  }).sort((a,b)=>b.d-a.d);
  for(const {face,ps} of sorted){
   polygon(ps.map(p=>project(...p)),face.color);
   for(const mark of face.marks)polygon(mark.vertices.map(v=>project(...world(v))),mark.color==='accent'?accent:mark.color);
  }
  ctx.restore();
 }
 return {set,draw};
}
