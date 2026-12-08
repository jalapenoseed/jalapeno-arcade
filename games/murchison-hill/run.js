export const rides={
 cardboard:{name:'Cardboard slide',short:'Cardboard',season:'Summer grass',action:'Tuck',brief:'Fold up the nose and skim the grass. Tuck for speed or sit up to turn tighter.',offset:[-2,6,-5],friction:.52,drag:.008,steer:2.6,initial:3.1},
 bike:{name:'Hill bike',short:'Bike',season:'Summer grass',action:'Hop',brief:'Carve the face, then bunny-hop the chalk lines for a quicker split.',offset:[3,-7,6],friction:.18,drag:.006,steer:4.5,initial:4.6},
 glider:{name:'Hang glider',short:'Hang glide',season:'Afternoon breeze',action:'Dive',brief:'Bank through the air gates. Hold to dive for speed, release to flatten your glide.',offset:[3,-8,7],initial:9.5,steer:2.3},
 lid:{name:'Trashcan lid',short:'Trashcan lid',season:'Austin snow day',action:'Heel drag',brief:'Ride a metal lid on the snow. Drag a heel as you steer to catch the sliding tail.',offset:[-3,6,-6],friction:.22,drag:.006,steer:1.8,initial:3.7}
};
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));

export function makeRun(mode,data,floor,blocked=()=>false,surfaceAt=()=>null){
 const conf=rides[mode], origin=data.start;
 const halfWidth=(data.roamWidth||data.width)/2,halfDepth=(data.roamDepth||data.depth)/2;
 const dx=data.finish.x-origin.x,dz=data.finish.z-origin.z,base=Math.hypot(dx,dz);
 const fx=dx/base,fz=dz/base,length=base*(mode==='glider'?1.16:1);
 const coords=(s,l)=>({x:origin.x+fx*s-fz*l,z:origin.z+fz*s+fx*l});
 const ground=(s,l)=>{const p=coords(s,l);return floor(p.x,p.z)};
 const gates=conf.offset.map((l,i)=>{
   const s=length*[.23,.49,.78][i];
   return {s,l,w:mode==='glider'?5.5:4.2,air:mode==='glider'?Math.max(2,1.6+ground(0,0)-ground(s,l)-s*.08):0,status:0}
 });
 const r={mode,coords,ground,fx,fz,length,gates,s:0,l:0,alt:0,vy:0,v:conf.initial,bearing:0,roll:0,side:0,
  elapsed:0,split:null,timing:true,hits:0,hops:0,peak:0,walk:false,landing:false,action:false,hopReady:true,takeoff:mode==='glider'?1:0,
  summitDistance:0,homeAngle:0,dirX:fx,dirZ:fz,yaw:Math.atan2(-fx,-fz)};
 function heading(){const co=Math.cos(r.bearing),si=Math.sin(r.bearing);r.dirX=fx*co-fz*si;r.dirZ=fz*co+fx*si;r.yaw=Math.atan2(-r.dirX,-r.dirZ);
   r.summitDistance=Math.hypot(r.s,r.l);r.homeAngle=wrap(Math.atan2(-r.l,-r.s)-r.bearing)}
 function onFoot(){
  r.walk=true;r.landing=false;r.timing=false;r.alt=0;r.v=0;r.vy=0;r.roll=0;r.takeoff=0;
  if(Math.hypot(r.s,r.l)>3)r.bearing=Math.atan2(-r.l,-r.s);
  heading()
 }
 r.placeOnFoot=(x,z,dirX,dirZ)=>{
  r.s=(x-origin.x)*fx+(z-origin.z)*fz;r.l=-(x-origin.x)*fz+(z-origin.z)*fx;
  onFoot();r.bearing=wrap(Math.atan2(dirZ,dirX)-Math.atan2(fz,fx));heading();
 };
 r.dismount=()=>{if(r.walk)return;if(mode==='glider'&&r.alt>.45){r.landing=true;return}onFoot()};
 r.mount=()=>{if(!r.walk)return;r.walk=false;r.landing=false;r.bearing=r.summitDistance<4?0:r.bearing;r.v=mode==='glider'?7:1.3;r.takeoff=mode==='glider'?1:0;r.alt=0;heading()};
 r.score=()=>Math.max(.1,r.elapsed+(r.gates.length-r.hits)*2-r.hops*.5);
 r.step=(dt,k,notify=()=>{})=>{
  const turn=Number(!!k.right)-Number(!!k.left),oldS=r.s,oldL=r.l,p=coords(r.s,r.l),groundY=floor(p.x,p.z),oldAlt=r.alt;
  r.action=!!k.action;r.braking=!!k.brake;if(r.timing)r.elapsed+=dt;
  const walk=r.walk,air=mode==='glider'&&!walk;
  const turnRate=walk?2.9:air?1.28:mode==='bike'?2.25:mode==='lid'?(r.action?2.55:1.42):r.action?1.35:1.9;
  r.roll+=(turn-r.roll)*(1-Math.exp(-dt*(walk?12:mode==='lid'&&!r.action?3.2:6.4)));
  r.bearing=wrap(r.bearing+dt*turnRate*r.roll);heading();
  const grade=(groundY-floor(p.x+r.dirX*.85,p.z+r.dirZ*.85))/.85;
  if(walk){let target=k.forward||r.action?(r.action?5.5:4.0):k.brake?-2.2:0;
    target/=Math.sqrt(1+grade*grade);r.v+=(target-r.v)*(1-Math.exp(-13*dt))}
  else if(air){const target=r.landing?6.3:r.action?16:k.brake?8:11.4;r.v+=(target-r.v)*dt*.9}
  else{
   const effort=k.forward?(mode==='bike'?5.5:4.3):0;
   const drag=conf.drag*(mode==='cardboard'&&r.action?.52:1);
   const resistance=surfaceAt(p.x,p.z)==='concrete'?(mode==='bike'?.64:mode==='cardboard'?1.48:1):1;
   let accel=9.81*grade+effort-conf.friction*resistance-drag*r.v*r.v-(k.brake?8:0)-(mode==='lid'&&r.action?.65:0);
   r.v=clamp(r.v+dt*accel,0,22);
   if(mode==='bike'&&r.action&&r.hopReady&&r.alt===0){r.vy=3.6;r.hopReady=false;notify('hop')}
   if(!r.action)r.hopReady=true;
  }
  let x=clamp(p.x+r.dirX*r.v*dt,-halfWidth+7,halfWidth-7),z=clamp(p.z+r.dirZ*r.v*dt,-halfDepth+7,halfDepth-7);
  const clearance=groundY+r.alt+.6;
  if(blocked(x,z,clearance)){
   if(!blocked(x,p.z,clearance))z=p.z;else if(!blocked(p.x,z,clearance))x=p.x;else{x=p.x;z=p.z}
   if(!air)r.v*=Math.exp(-4*dt)
  }
  r.s=(x-origin.x)*fx+(z-origin.z)*fz;r.l=-(x-origin.x)*fz+(z-origin.z)*fx;
  const newGround=floor(x,z),drop=groundY-newGround;
  if(air){
   const lifting=r.takeoff>0?3.8:k.forward&&!r.landing&&r.alt<88?3.1:0;
   r.takeoff=Math.max(0,r.takeoff-dt);
   r.alt=Math.max(0,r.alt+drop+dt*(lifting-(r.landing?5.7:r.action?2.8:k.brake?.72:.91)));
   const roof=blocked.roofAt?.(x,z);if(Number.isFinite(roof))r.alt=Math.max(r.alt,roof-newGround+.55);
   if(r.alt===0&&r.takeoff===0){onFoot();notify('land')}
  }else if(!walk&&(oldAlt>0||r.vy>0)){r.vy-=dt*9.81;r.alt=Math.max(0,r.alt+dt*r.vy+drop);if(!r.alt)r.vy=0}
  r.peak=Math.max(r.peak,r.v);r.side=r.roll*Math.min(2,r.v*.16);
  if(r.timing&&r.s>oldS){
   for(const g of gates)if(!g.status&&oldS<g.s&&r.s>=g.s){
    const fraction=(g.s-oldS)/(r.s-oldS),l=oldL+(r.l-oldL)*fraction;
    const hit=Math.abs(l-g.l)<=g.w&&(!air||Math.abs(r.alt-g.air)<=3.4);
    g.status=hit?1:-1;if(hit)r.hits++;
    if(hit&&air&&r.action)r.diveGate=true;
    if(hit&&mode==='bike'&&r.alt>.15){r.hops++;notify('airgate')}else notify(hit?'gate':'miss')
   }
   if(oldS<length&&r.s>=length&&Math.abs(r.l)<=14){r.split=r.score();r.timing=false;notify('split')}
  }
  heading()
 };
 return r;
}

// Cache spatial cells so roaming riders can follow building edges and fly above rooftops.
export function buildingCollision(places,t,floor,district=[]){
 const cells=new Map(),key=(x,z)=>Math.floor(x/24)+','+Math.floor(z/24);
 const project=([lon,lat])=>[((lon-t.bounds[0])/(t.bounds[2]-t.bounds[0])-.5)*t.width,(.5-(lat-t.bounds[1])/(t.bounds[3]-t.bounds[1]))*t.depth];
 const buildings=[...(places.buildings||[]).map(b=>({...b,ring:b.ring.map(project),holes:(b.holes||[]).map(h=>h.map(project))})),...district];
 for(const b of buildings){const ring=b.ring,holes=b.holes||[];if(ring.length<3)continue;
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);const shape={ring,holes,roof:Math.min(...ring.map(p=>floor(...p)))+b.height};
  for(let i=Math.floor(Math.min(...xs)/24);i<=Math.floor(Math.max(...xs)/24);i++)for(let j=Math.floor(Math.min(...zs)/24);j<=Math.floor(Math.max(...zs)/24);j++){let k=i+','+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(shape)}
 }
 function inside(x,z,r){let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
 const collides=(x,z,y)=>cells.get(key(x,z))?.some(b=>y<b.roof+.3&&inside(x,z,b.ring)&&!b.holes.some(h=>inside(x,z,h)))||false;
 collides.roofAt=(x,z)=>{let roof=-Infinity;for(const b of cells.get(key(x,z))||[])if(b.roof>roof&&inside(x,z,b.ring)&&!b.holes.some(h=>inside(x,z,h)))roof=b.roof;return roof};
 return collides
}

export function makeCrew(run){
 const lanes=[{s:.7,l:-2.8,side:-1},{s:1.55,l:3.1,side:1}];
 const racing=run.mode==='cardboard'&&run.line?.name==='The cardboard derby';
 const rivalTimes=[];
 return {actors:[],place(time){return 1+rivalTimes.filter(t=>t<=time).length},step(dt,riding){
   this.actors=lanes.map((f,i)=>{
    // Follow beside the player on separate sheets until the infield, then coast to rest.
    if(riding&&racing&&f.s<run.length+15+i*3){
     const next=run.gates.find(g=>g.s>f.s)||{l:0,s:run.length+16};
     const old=f.s,oldL=f.l;
     const slope=run.ground(f.s,f.l)-run.ground(f.s+1,f.l);
     const speed=f.speed??(3.3+i*.3);
     const accel=f.s>=run.length?-4.7:(2.8+i*.12)+slope*8.7-.4-.014*speed*speed;
     f.speed=clamp(speed+accel*dt,0,19.2);f.v=f.speed;f.s+=dt*f.speed;
     const targetL=next.l+f.side*(2.05+i*.32);
     f.l+=clamp((targetL-f.l)/Math.max(5,next.s-f.s),-.65,.65)*f.speed*dt;
     f.yaw=Math.atan2(-run.fx,-run.fz)-Math.atan2(f.l-oldL,Math.max(.01,f.s-old));
     if(old<run.length&&f.s>=run.length)rivalTimes[i]=run.elapsed;
    }else if(riding&&!racing&&f.s<run.length+13+i*4){const target=Math.min(run.length+14+i*4,Math.max(1,run.s+1.7+i*1.1));
     const v=clamp((target-f.s)*2.2,0,23);f.s+=v*dt;f.v=v;
     const targetL=clamp(run.l+f.side*(3.1+.75*Math.sin(f.s*.085+i)), -18,18);
     const prev=f.l;f.l+=(targetL-f.l)*(1-Math.exp(-dt*2.4));f.yaw=Math.atan2(-run.fx,-run.fz)-Math.atan2(f.l-prev,Math.max(.02,v*dt));
    }else f.v=0;
    const p=run.coords(f.s,f.l);return {...p,y:run.ground(f.s,f.l),yaw:f.yaw??Math.atan2(-run.fx,-run.fz),speed:f.v}
   })
 }}
}
