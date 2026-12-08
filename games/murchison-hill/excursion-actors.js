// A small articulated cast. The software atlases depict these same poses.
const CELL=184, ROW=224, VIEWS=8, WALK_STEPS=8;
const paint=[
 {jacket:0x25827c,shade:0x205c59,cap:0xf47936,skin:0xba784f,hair:0x604132,pants:0x384e56,trim:0xffdfac},
 {jacket:0xce643e,shade:0x96402d,cap:0x396d61,skin:0x995f45,hair:0x392b28,pants:0x414555,trim:0xf8d094},
 {jacket:0x568c88,shade:0x306762,cap:null,skin:0xd29169,hair:0x593c2d,pants:0x434757,trim:0xffdb9d},
 {jacket:0xe9b64b,shade:0xab7736,cap:0x95493f,skin:0x905d42,hair:0x3c2f29,pants:0x44625e,trim:0xffdda0}
];
const FACES=[
  // Screen atlas is orthographic, cameras 14 degrees above the horizontal.
  {file:'walk',ppm:112,ground:212},
  {file:'tandem',width:288,ppm:90,ground:169},
  {file:'pal-teal',ppm:107,ground:165},
  {file:'pal-gold',ppm:107,ground:165},
  {file:'pal-rust',ppm:107,ground:165}
];
export function makeFigure(T,who,tandem=false,withoutDeck=false,profile=null){
 const p=paint[who],walking=profile?.standing||who===0&&!tandem,group=new T.Group(),torso=new T.Group(),hips=new T.Group(),neck=new T.Group();
 group.add(hips); hips.add(torso);torso.add(neck);
 const outlines=profile?.canvas?[]:null;
 const geo=outlines?{}:{orb:new T.SphereGeometry(1,12,9),box:new T.BoxGeometry(1,1,1),tube:new T.CylinderGeometry(.80,1,1,10)};
 const material=outlines?null:new T.MeshStandardMaterial({vertexColors:true,roughness:.89});
 const pending=new Map(),scratch=new T.Object3D(),v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
 function part(parent,type,col,point,size,rot=[0,0,0]){
  scratch.position.set(...point);scratch.scale.set(...size);scratch.rotation.set(...rot);scratch.updateMatrix();
  if(outlines){outlines.push({parent,type,col,matrix:scratch.matrix.clone()});return}
  nm.getNormalMatrix(scratch.matrix);
  const g=geo[type],color=new T.Color(col),src=g.attributes.position,nor=g.attributes.normal,ind=g.index.array;
  let buf=pending.get(parent);if(!buf){buf=[];pending.set(parent,buf)}
  for(let j of ind){v.fromBufferAttribute(src,j).applyMatrix4(scratch.matrix);n.fromBufferAttribute(nor,j).applyMatrix3(nm).normalize();buf.push(v.x,v.y,v.z,n.x,n.y,n.z,color.r,color.g,color.b)}
 }
 function joint(parent,point){let j=new T.Group();parent.add(j);j.position.set(...point);return j}
 const orb=(q,c,x,y,z,rx,ry,rz,rot)=>part(q,'orb',c,[x,y,z],[rx,ry,rz],rot);
 const box=(q,c,x,y,z,sx,sy,sz,rot)=>part(q,'box',c,[x,y,z],[sx,sy,sz],rot);
 // Coat hem, broad shoulders, contrasting yoke and a slim stitched sash.
 orb(hips,p.pants,0,.018,0,.167,.118,.129);
 const bodyHeight=walking?.277:.227;
 orb(torso,p.shade,0,.155,0,.175,bodyHeight,.142);
 orb(torso,p.jacket,0,.21,-.004,.183,bodyHeight*.91,.144);
 orb(torso,p.trim,0,.29,-.008,.191,.045,.145);
 orb(torso,p.jacket,0,.331,-.015,.197,.096,.144);
 const cuff=0xe7cf9a,shoe=walking?0xe3c599:who===3?0xdd9b70:0xe5d1a1;
 neck.position.set(0,.426,-.016);
 orb(neck,p.skin,0,.01,0,.063,.066,.06);
 orb(neck,p.skin,0,.136,-.012,.118,.148,.116);
 orb(neck,p.hair,0,.155,.052,.121,.118,.081);
 orb(neck,p.skin,0,.117,-.114,.034,.033,.036);
 for(const s of [-1,1]){
   orb(neck,p.skin,s*.109,.12,.01,.026,.043,.028);
   orb(neck,0x3a332f,s*.048,.157,-.116,.012,.014,.006);
   box(neck,p.hair,s*.05,.177,-.112,.032,.009,.007,[0,0,s*.075]);
 }
 box(neck,0x925134,0,.088,-.117,.040,.006,.005);
 if(who===0){
   orb(neck,p.cap,0,.221,0,.139,.107,.154);
   orb(neck,0xfbd8a0,0,.227,0,.039,.107,.155);
   orb(neck,0xc1572e,0,.199,-.124,.118,.017,.075);
   for(const s of [-1,1]){orb(neck,0x473d33,s*.072,.294,.036,.012,.012,.044);box(neck,0x3b4c46,s*.104,.115,-.007,.012,.115,.017,[.12,0,0])}
   orb(torso,0xad512f,0,.217,.131,.128,.163,.062);
   box(torso,0xe4aa61,0,.20,.192,.137,.021,.013);
   for(const s of [-1,1]) box(torso,0xdba86b,s*.104,.24,-.118,.034,.22,.026,[.08,0,s*.12]);
 } else if(p.cap){
   orb(neck,p.cap,0,.231,0,.134,.085,.137);
   orb(neck,p.cap,0,.208,-.116,.112,.014,.10,[-.05,0,0]);
   orb(neck,p.trim,0,.309,0,.02,.012,.02);
 } else {
   for(let i=0;i<9;i++){
     const a=i*Math.PI*2/9;
     orb(neck,p.hair,.075*Math.cos(a),.241+.012*Math.sin(a*2),.068*Math.sin(a),.060,.059,.055)
   }
   orb(neck,0x734c34,0,.272,0,.101,.057,.091);
   orb(neck,0x985153,0,-.004,0,.108,.055,.096);
 }
 const legs=[],arms=[];
 for(const s of [-1,1]){
  const hip=joint(hips,[s*.098,-.003,.012]),knee=joint(hip,[0,-.338,0]),ankle=joint(knee,[0,-.324,0]);
  legs.push({hip,knee,ankle});
  orb(hip,p.pants,0,-.143,0,.085,.217,.091);
  orb(knee,p.pants,0,-.128,0,.068,.205,.077);
  orb(ankle,shoe,0,-.025,-.053,.064,.053,.123);
  orb(ankle,0x2d3e3e,0,-.062,-.052,.065,.017,.123);
  const shoulder=joint(torso,[s*.158,.32,-.007]),elbow=joint(shoulder,[s*.019,-.208,0]);
  arms.push({shoulder,elbow});
  orb(shoulder,p.jacket,s*.012,-.085,0,.069,.157,.078);
  orb(elbow,p.jacket,0,-.081,0,.051,.123,.059);
  orb(elbow,cuff,0,-.169,0,.044,.031,.053);
  orb(elbow,p.skin,0,-.217,-.002,.042,.061,.046);
 }
 let deck;
 if(!walking&&!withoutDeck){
  deck=new T.Group();group.add(deck);
  const boxPaint=who===1?0xba8650:who===2?0xceaa73:0xc29260,edge=who===2?0xab8153:0x9e7446;
  const len=tandem?2.04:who===3?1.03:1.11;
  const center=tandem?.32:0;
  if(tandem){deck.position.x=.22;deck.scale.x=1.43}
  box(deck,boxPaint,0,.031,center,.74,.056,len);
  box(deck,boxPaint,0,.096,center-len*.5-.073,.74,.045,.20,[.67,0,0]);
  for(const s of [-1,1]){
   box(deck,edge,s*.356,.085,center,.036,.118,len,[0,0,-s*.18]);
   box(deck,0xd7b47b,s*.226,.063,center,.046,.007,len*.92);
  }
  // Each salvaged carton has its own packaging marks.
  const mark=who===1?0xb34c32:who===2?0x3d7770:0x865142;
  for(let n=0;n<3;n++) box(deck,mark,-.16+n*.054,.065,center+len*.40,.028,.007,.104,[0,0,0]);
  box(deck,mark,.15,.064,center+len*.4,.122,.008,.078);
 }
 if(!walking){
  hips.position.y=who===1?.182:.205; hips.position.z=.06;
  torso.rotation.x=who===3?.24:who===2?.17:.28;
 }
 for(const [parent,list] of pending){
  const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(new Float32Array(list),9);
  for(const [name,offset] of [['position',0],['normal',3],['color',6]])g.setAttribute(name,new T.InterleavedBufferAttribute(b,3,offset));
  const m=new T.Mesh(g,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);
 }
 for(const g of Object.values(geo))g.dispose();
 function pose(phase,move=1,time=0){
  if(walking){
   hips.position.y=.750+.027*(1-Math.cos(phase*2))*.5*move;
   hips.rotation.y=.09*Math.sin(phase)*move;
   torso.rotation.y=-.17*Math.sin(phase)*move;
   torso.rotation.x=-.056*move;
   neck.rotation.y=.047*Math.sin(phase*.5)*move;
   for(let i=0;i<2;i++){
    const wave=Math.sin(phase+i*Math.PI),lift=Math.max(0,-Math.cos(phase+i*Math.PI));
    legs[i].hip.rotation.x=.075+.48*wave*move;
    legs[i].knee.rotation.x=-.12-.53*lift*move;
    legs[i].ankle.rotation.x=-legs[i].hip.rotation.x-legs[i].knee.rotation.x+.055*wave*move;
    arms[i].shoulder.rotation.x=-.07-.4*wave*move;arms[i].shoulder.rotation.z=i?.09:-.09;
    arms[i].elbow.rotation.x=.20+.12*Math.max(0,-wave)*move;
   }
  }else{
   neck.rotation.y=(who===1?.32:who===2?-.18:.065)+Math.sin(time*1.3+who)*.074;
   torso.rotation.z=Math.sin(time*2.3+who)*.045*move;
   for(let i=0;i<2;i++){
    const s=i?1:-1;
    legs[i].hip.rotation.set(who===3?2.03:1.95,s*.14,-s*.053);
    legs[i].knee.rotation.x=-.98;
    legs[i].ankle.rotation.x=-.55;
    const wave=who===1&&i===1;
    arms[i].shoulder.rotation.set(wave?.42:.06,0,wave?1.65+Math.sin(time*3.4)*.10:s*(who===2?.61:.43));
    arms[i].elbow.rotation.x=wave?.82:.36;
   }
  }
 }
 pose(0,0);
 return {group,pose,joints:profile?{hips,torso,neck,legs,arms}:null,outlines};
}
// The two figures share one salvaged carton. Its origin is the driver's world position.
function makeTandem(T){
 const driver=makeFigure(T,0,true),friend=makeFigure(T,1,false,true),group=new T.Group();
 group.name='two riders on one carton';driver.group.name='driver and single deck';friend.group.name='waving passenger';
 driver.group.position.x=-.21;friend.group.position.set(.255,.035,.74);friend.group.rotation.y=.20;
 group.add(driver.group,friend.group);
 return {group,pose(phase,motion,time){driver.pose(phase,motion,time);friend.pose(phase,motion,time)}};
}
function drawShadow(ctx,x,y,scale,walk) {
 ctx.fillStyle='rgba(33,39,27,.22)';ctx.beginPath();ctx.ellipse(x,y,scale*(walk?.29:.53),scale*(walk?.094:.13),0,0,Math.PI*2);ctx.fill();
}
export function createExcursionActors(T,scene,webgl){
 const rigs=webgl?[makeFigure(T,0,false),makeTandem(T),makeFigure(T,2,false),makeFigure(T,3,false),makeFigure(T,1,false)]:[];
 for(const r of rigs){r.group.visible=false;scene.add(r.group)}
 const sprites=webgl?[]:FACES.map(d=>{let image=new Image();image.src=new URL('./sprites/excursion-'+d.file+'.png',import.meta.url).href;return image});
 let visible=[],lastTime=null,stride=0,lastWalk=null;
 function update({walk=false,player,peers=[],passenger=false,time=0}){
  visible=[];for(const r of rigs)r.group.visible=false;
  const dt=lastTime===null?0:Math.max(0,Math.min(.12,time-lastTime));lastTime=time;
  function put(index,p,phase,motion){
   if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z))return;
   const a={index,x:p.x,y:p.y,z:p.z,yaw:p.yaw||0,phase,motion,pitch:p.pitch||0};
   visible.push(a);
   if(webgl){
    const r=rigs[index];r.group.visible=true;r.group.position.set(a.x,a.y,a.z);
    r.group.rotation.set(a.pitch,a.yaw,0,'YXZ');r.pose(phase,motion,time);
   }
  }
  if(walk&&player){
   const dist=lastWalk?Math.hypot(player.x-lastWalk.x,player.z-lastWalk.z):0;
   const speed=Math.abs(player.speed||0);
   stride+=Math.min(.45,dist||dt*speed)*4.5;
   lastWalk={x:player.x,z:player.z};
   put(0,player,stride,Math.min(1,Math.max(speed,dt?dist/dt:0)/1.3));
  }else lastWalk=null;
  if(passenger&&player){
   put(1,player,0,1)
  }
  const order=peers.length>2?[2,3,4]:[2,3];
  for(let i=0;i<Math.min(order.length,peers.length);i++)put(order[i],peers[i],0,1)
 }
 function draw(ctx,project,camera){
  if(webgl||!camera||!visible.length)return;
  const cp=camera.position||camera, sorted=visible.map(a=>[a,(cp.x-a.x)**2+(cp.y-a.y)**2+(cp.z-a.z)**2]).sort((a,b)=>b[1]-a[1]);
  for(const [a] of sorted){
   const foot=project(a.x,a.y,a.z),top=project(a.x,a.y+1,a.z),im=sprites[a.index];
   if(!foot.ok||!top.ok||!im.complete||!im.naturalWidth)continue;
   const scale=Math.hypot(foot.x-top.x,foot.y-top.y);if(scale<1)continue;
   const abs=Math.atan2(cp.x-a.x,cp.z-a.z),idx=((Math.round((abs-a.yaw)*VIEWS/(Math.PI*2))%VIEWS)+VIEWS)%VIEWS;
   const pose=a.index===0?(a.motion<.1?0:1+((Math.round(a.phase*WALK_STEPS/(Math.PI*2))%WALK_STEPS)+WALK_STEPS)%WALK_STEPS):0;
   const layout=FACES[a.index],width=layout.width||CELL,k=scale/layout.ppm;
   drawShadow(ctx,foot.x,foot.y,scale,a.index===0);
   ctx.drawImage(im,idx*width,pose*ROW,width,ROW,foot.x-width*.5*k,foot.y-layout.ground*k,width*k,ROW*k);
  }
 }
 return {update,draw,getVisibleActors:()=>visible.map(a=>({...a}))};
}
