import * as T from './three.module.min.js';

const kits={
 coral:{top:0xde4933,trim:0xffe0b0,shorts:0x263746,sock:0xcf4432},
 blue:{top:0x3198ce,trim:0xeaf7f7,shorts:0x233c5c,sock:0xe4ece4},
 green:{top:0x529275,trim:0xf2e1b6,shorts:0xaba38a,sock:0xe6e2d3},
 gold:{top:0xe7b148,trim:0x2e554c,shorts:0x566b65,sock:0xe6decb}
};
const skins=[0x995e41,0xd99870,0x77513f,0xc88963,0xe4b18c];
const hair=[0x3e2c23,0x55382a,0x2d2523,0x764e32,0x584331];
const boot=[0xe4cdac,0x34393a,0x465a56,0x404051];
const shaft=0xb9c8c6, grip=0x394443;
const numeralStrokes=[
 [[-.027,.066],[.027,.066]],[[.027,.066],[.027,.016]],
 [[.027,.016],[.027,-.035]],[[.027,-.035],[-.027,-.035]],
 [[-.027,-.035],[-.027,.016]],[[-.027,.016],[-.027,.066]],
 [[-.027,.016],[.027,.016]]
];
const numerals=['012345','12','01643','01623','5612','05623','056423','012','0123456','015623'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mix=(a,b,f)=>a+(b-a)*f;
const point=(a,b,f)=>a.map((n,i)=>mix(n,b[i],f));
const colorCache=new Map();
function color(hex){
 if(!colorCache.has(hex)){
  const tint=(v,k)=>Math.min(255,Math.round(v*k)),components=[hex>>16,hex>>8&255,hex&255];
  colorCache.set(hex,{gl:new T.Color(hex),canvas:'#'+hex.toString(16).padStart(6,'0'),
   light:'rgb('+components.map(v=>tint(v,1.14)).join(',')+')',dark:'rgb('+components.map(v=>tint(v,.78)).join(',')+')'});
 }
 return colorCache.get(hex);
}

// Each renderer receives the same local joints. +Z is the target line.
function athlete(actor,time,orb,limb,detail){
 const id=Math.abs(actor.id)|0,kit=kits[actor.team]||kits.blue,golf=actor.sport==='golf';
 const skin=skins[id%skins.length],headHair=hair[id%hair.length],shoe=boot[id%boot.length];
 const speed=clamp((actor.speed||0)/4,0,1.25),stride=actor.stride||0;
 const kick=clamp(actor.kick||0,0,1),breathe=.01*Math.sin(time*2.2+id);
 const p=golf?clamp(actor.swing||0,0,1):0;
 // The chip is a shoulder-rock with quiet feet. The wedge returns precisely
 // to the ball on the contact frame, then finishes on the target side.
 let chipAngle=0;
 if(golf){
  const knots=[[0,0],[.35,-1.10],[.55,0],[.76,1.17],[1,0]];
  for(let i=1;i<knots.length;i++)if(p<=knots[i][0]){
   let f=(p-knots[i-1][0])/(knots[i][0]-knots[i-1][0]);
   if(i!==2)f=f*f*(3-2*f);
   chipAngle=mix(knots[i-1][1],knots[i][1],f);break;
  }
 }
 const keeper=!!actor.keeper&&!golf;
 const pelvisY=golf?.85:(keeper?.818:.86)+.039*Math.abs(Math.sin(stride))*speed;
 const lean=golf?.14:.025+.077*speed;
 const shoulderY=pelvisY+(golf?.46:.51)+breathe;
 const chest=golf?[.107,shoulderY-.128,.033*chipAngle]:[0,shoulderY-.13,lean*.83];
 const shoulders=golf?[.14,shoulderY,.053*chipAngle]:[0,shoulderY,lean];
 const top=keeper?(actor.team==='coral'?0xe3ad38:0x70ad7d):kit.top;
 const hip=[0,pelvisY,0];
 if(actor.player&&!golf)orb([-.157,shoulderY-.084,lean],.058,.047,.061,0xffda62);
 orb(hip,.152,.115,.105,kit.shorts);
 limb(hip,chest,.134,.16,top,.80);
 orb(chest,golf?.128:.178,.19,golf?.166:.117,top);
 const head=golf?[.197,shoulderY+.197,.062*chipAngle]:[0,shoulderY+.205,lean+.028];
 limb(shoulders,head,.065,.059,skin,1);
 orb(head,.102,.137,.108,skin);
 orb([head[0]-(golf?.018:0),head[1]+.053,head[2]-(golf?0:.019)],.105,.095,.104,headHair);
 if(detail){
  const nose=golf?[head[0]+.098,head[1]-.013,head[2]]:[head[0],head[1]-.013,head[2]+.098];
  orb(nose,.029,.031,.031,skin);
  if(!golf){
   orb([.073,chest[1]+.051,chest[2]+.104],.029,.033,.013,kit.trim);
   // A little squad number on the upper back remains legible on a walk-up.
   for(const digit of numerals[(id+1)%10]){
    const [a,b]=numeralStrokes[Number(digit)];
    limb([a[0],chest[1]+a[1],chest[2]-.116],[b[0],chest[1]+b[1],chest[2]-.116],.007,.007,kit.trim,1);
   }
  }
 }
 if(golf){
  orb([head[0]+.013,head[1]+.084,head[2]],.113,.066,.112,kit.trim);
  orb([head[0]+.110,head[1]+.054,head[2]],.103,.014,.091,kit.trim);
 }
 const hand=[.345,.725+.21*(1-Math.cos(chipAngle)),.045+.39*Math.sin(chipAngle)];
 for(const side of [-1,1]){
  let knee,ankle,thigh,shoulder,elbow,wrist;
  if(golf){
   thigh=[.005,pelvisY,side*.11];
   knee=[.088,.456,side*.174];ankle=[-.039,.090,side*.232];
   shoulder=[shoulders[0],shoulders[1]-side*.046*chipAngle,shoulders[2]+side*.162];
   wrist=[hand[0]+side*.008,hand[1]-side*.035,hand[2]+side*.022];
   elbow=[.225,shoulder[1]-.245,shoulder[2]*.7+wrist[2]*.3+side*.064];
  }else{
   const sin=Math.sin(stride+(side>0?Math.PI:0));
   const swinging=side===1?kick:0;
   const hipAngle=sin*.58*speed+swinging*1.19;
   const shinAngle=hipAngle-(.09+Math.max(0,-sin)*.99*speed)*(1-swinging);
   const lateral=side*(keeper?.15:.091);
   thigh=[lateral,pelvisY,0];
   knee=[lateral+side*.016,pelvisY-.39*Math.cos(hipAngle),.39*Math.sin(hipAngle)];
   ankle=[knee[0],Math.max(.075,knee[1]-.385*Math.cos(shinAngle)),knee[2]+.385*Math.sin(shinAngle)];
   shoulder=[side*.155,shoulderY,lean];
   elbow=[side*(keeper?.295:.212),shoulderY-(keeper?.132:.212),lean-.15*sin*speed+.02];
   wrist=[side*(keeper?.425:.231),elbow[1]-(keeper?.032:.165)+.042*speed,elbow[2]+.08+.078*speed];
  }
  const hem=point(thigh,knee,golf?.94:.56);
  limb(thigh,hem,.101,.083,kit.shorts,.85);
  if(golf){
   limb(hem,ankle,.076,.054,kit.shorts,.88);
  }else{
   limb(hem,knee,.071,.058,skin,.96);
   const cuff=point(knee,ankle,.13);
   limb(knee,cuff,.055,.058,skin,.95);limb(cuff,ankle,.061,.041,kit.sock,.92);
   if(detail)limb(cuff,point(knee,ankle,.22),.063,.061,kit.trim,.93);
  }
  orb([ankle[0]+(golf?.044:0),ankle[1]-.023,ankle[2]+(golf?0:.062)],golf?.122:.063,.054,golf?.062:.123,shoe);
  const sleeve=point(shoulder,elbow,.61);
  limb(shoulder,sleeve,.078,.069,top,.94);
  if(detail)limb(sleeve,point(shoulder,elbow,.70),.070,.068,kit.trim,.92);
  limb(point(shoulder,elbow,detail?.70:.60),elbow,.053,.045,skin,1);
  limb(elbow,wrist,.046,.036,skin,1);
  orb(wrist,keeper?.059:.040,.052,.047,keeper?0xe9e9cf:skin);
 }
 if(golf){
  const tip=[.55,.048+.77*(1-Math.cos(chipAngle)),.76*Math.sin(chipAngle)];
  limb(hand,point(hand,tip,.23),.014,.012,grip,1);limb(point(hand,tip,.23),tip,.010,.010,shaft,1);
  limb(tip,[tip[0]+.091,tip[1]-.018,tip[2]+.030],.029,.035,0x9faca9,.71);
 }
}

const up=new T.Vector3(0,1,0);
function shadowMap(){
 const n=32,rgba=new Uint8Array(n*n*4);
 for(let j=0;j<n*n;j++){
  const radius=Math.hypot((j%n+.5)*2/n-1,((j/n|0)+.5)*2/n-1),at=j*4;
  rgba[at]=rgba[at+1]=rgba[at+2]=255;rgba[at+3]=Math.round(230*Math.max(0,1-radius)**1.2);
 }
 const map=new T.DataTexture(rgba,n,n);map.magFilter=T.LinearFilter;map.needsUpdate=true;return map;
}

export function createAthleteArt(scene,useGL){
 const q=new T.Quaternion(),turn=new T.Quaternion(),matrix=new T.Matrix4(),position=new T.Vector3(),scale=new T.Vector3(),dir=new T.Vector3();
 let batches=null,capacity=0;
 function allocate(n){
  if(capacity>=n)return;
  if(batches){
   const mats=new Set();
   for(const b of Object.values(batches)){scene.remove(b);b.dispose();b.geometry.dispose();mats.add(b.material)}
   for(const m of mats){m.map?.dispose();m.dispose()}
  }
  capacity=Math.max(16,n);
  const sphere=new T.SphereGeometry(1,10,7),tube=new T.CylinderGeometry(.86,1,1,9),flat=new T.PlaneGeometry(1,1);flat.rotateX(-Math.PI/2);
  const matte=new T.MeshLambertMaterial({color:0xffffff});
  const shade=new T.MeshBasicMaterial({map:shadowMap(),color:0x26392e,transparent:true,opacity:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  batches={body:new T.InstancedMesh(sphere,matte,capacity*12),limb:new T.InstancedMesh(tube,matte,capacity*32),shadow:new T.InstancedMesh(flat,shade,capacity)};
  for(const [key,b] of Object.entries(batches)){b.name='Field athletes · '+key;b.frustumCulled=false;b.instanceMatrix.setUsage(T.DynamicDrawUsage);b.count=0;scene.add(b)}
 }
 let who,yaw,c,s,size;
 function setup(a){who=a;yaw=a.yaw||0;c=Math.cos(yaw);s=Math.sin(yaw);size=.975+((Math.abs(a.id)*3)%7)*.014}
 function at(p){return [who.x+(p[0]*c+p[2]*s)*size,who.y+p[1]*size,who.z+(p[2]*c-p[0]*s)*size]}
 function instance(b,hex){matrix.compose(position,q,scale);b.setMatrixAt(b.count,matrix);if(hex!==null)b.setColorAt(b.count,color(hex).gl);b.count++}
 function glOrb(p,rx,ry,rz,hex){const wp=at(p);position.set(...wp);scale.set(rx*size,ry*size,rz*size);q.copy(turn);instance(batches.body,hex)}
 function glLimb(a,b,r0,r1,hex,aspect){
  const A=at(a),B=at(b);dir.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]);const len=dir.length();if(len<.0001)return;
  position.set((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2);
  const r=(r0+r1)/1.86*size;scale.set(r,len,r*aspect);
  q.setFromUnitVectors(up,dir.multiplyScalar(1/len));instance(batches.limb,hex);
 }
 function update(actors,time){
  if(!useGL)return;
  allocate(actors.length||1);for(const b of Object.values(batches))b.count=0;
  for(const a of actors){setup(a);turn.setFromAxisAngle(up,yaw);
   position.set(a.x,a.y+.038,a.z);q.copy(turn);scale.set(.8*size,1,1.05*size);instance(batches.shadow,null);
   athlete(a,time,glOrb,glLimb,true);
  }
  for(const b of Object.values(batches)){b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true}
 }
 function draw(ctx,project,camera,a,time){
  if(useGL)return;setup(a);
  const foot=project(a.x,a.y,a.z),top=project(a.x,a.y+size,a.z);
  if(!foot.ok||!top.ok)return;
  const meter=Math.hypot(foot.x-top.x,foot.y-top.y)/size;
  if(meter<.70)return;
  const u=at([1,0,0]),v=at([0,0,1]),axisX=project(...u),axisZ=project(...v),height=project(a.x,a.y+1,a.z);
  const xx=(axisX.x-foot.x)/size,xy=(axisX.y-foot.y)/size,zx=(axisZ.x-foot.x)/size,zy=(axisZ.y-foot.y)/size;
  const yx=height.x-foot.x,yy=height.y-foot.y;
  const cells=[],cp=camera.position;
  const measure=p=>{const dx=p[0]-cp.x,dy=p[1]-cp.y,dz=p[2]-cp.z;return dx*dx+dy*dy+dz*dz};
  function canvasOrb(p,rx,ry,rz,col){const w=at(p),u=project(...w);if(!u.ok)return;
   const a=(xx*rx)**2+(yx*ry)**2+(zx*rz)**2,d=(xy*rx)**2+(yy*ry)**2+(zy*rz)**2,b=xx*xy*rx*rx+yx*yy*ry*ry+zx*zy*rz*rz;
   const root=Math.hypot(a-d,2*b);cells.push({kind:0,x:u.x,y:u.y,rx:Math.max(.32,size*Math.sqrt(Math.max(0,(a+d+root)*.5))),ry:Math.max(.30,size*Math.sqrt(Math.max(0,(a+d-root)*.5))),angle:Math.atan2(2*b,a-d)*.5,col,depth:measure(w)});
  }
  function canvasLimb(a,b,ra,rb,col){const A=at(a),B=at(b),u=project(...A),v=project(...B);if(!u.ok||!v.ok)return;
   cells.push({kind:1,u,v,ra:Math.max(.33,ra*size*meter),rb:Math.max(.30,rb*size*meter),col,depth:(measure(A)+measure(B))*.5});
  }
  athlete(a,time,canvasOrb,canvasLimb,meter>18);
  ctx.save();ctx.fillStyle='rgba(31,46,32,.24)';ctx.beginPath();ctx.ellipse(foot.x,foot.y,meter*.28,Math.max(.35,meter*.072),0,0,Math.PI*2);ctx.fill();
  for(const e of cells.sort((a,b)=>b.depth-a.depth)){
   const pigment=color(e.col);
   ctx.fillStyle=pigment.canvas;ctx.beginPath();
   if(!e.kind){
    if(e.ry>2){
     const grad=ctx.createRadialGradient(e.x-e.ry*.30,e.y-e.ry*.45,0,e.x,e.y,e.rx*1.12);
     grad.addColorStop(0,pigment.light);grad.addColorStop(.62,pigment.canvas);grad.addColorStop(1,pigment.dark);ctx.fillStyle=grad;
    }
    ctx.ellipse(e.x,e.y,e.rx,e.ry,e.angle,0,Math.PI*2)
   }
   else{const {u,v,ra,rb}=e,dx=v.x-u.x,dy=v.y-u.y,len=Math.hypot(dx,dy);
    if(len<.02){ctx.ellipse(u.x,u.y,ra,ra,0,0,Math.PI*2)}
    else{const ox=-dy/len,oy=dx/len;
     if(ra>2){
      const face=(ox+oy*.55)<0?1:-1,g=ctx.createLinearGradient(u.x+ox*ra*face,u.y+oy*ra*face,u.x-ox*ra*face,u.y-oy*ra*face);
      g.addColorStop(0,pigment.light);g.addColorStop(.5,pigment.canvas);g.addColorStop(1,pigment.dark);ctx.fillStyle=g;
     }
     ctx.moveTo(u.x+ox*ra,u.y+oy*ra);ctx.lineTo(v.x+ox*rb,v.y+oy*rb);
     ctx.lineTo(v.x-ox*rb,v.y-oy*rb);ctx.lineTo(u.x-ox*ra,u.y-oy*ra);ctx.closePath()}
   }ctx.fill();
  }ctx.restore();
 }
 return {update,draw};
}
