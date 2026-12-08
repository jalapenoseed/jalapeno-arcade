// The survey uses local metres east (+x) and south (+z). North stays up in both views.
const neighborhoodHalfSize = 1440;
const views = {
  campus: { x: -85, z: -27, span: 740 },
  neighborhood: { x: 0, z: 0, span: 2210 }
};
const mainRoads = [
  'Far West Blvd', 'Mesa Dr', 'North Hills Dr', 'Hart Ln', 'Greystone Dr',
  'Northledge Dr', 'Mountainclimb Dr', 'Wood Hollow Dr', 'Spicewood Springs Rd',
  'Balcones Dr', 'Village Center Dr', 'N Mopac Expy Sb'
];
const roadPriority = name => {
  const i = mainRoads.indexOf(name);
  return i < 0 ? mainRoads.length : i;
};
const clamp = (v,low,high) => Math.max(low,Math.min(v,high));

export function setupNeighborhoodMap(terrain, campusImage, getPosition = () => null, districtImage = null) {
  const byId = id => document.getElementById(id);
  const canvas = byId('coursemap'), panel = byId('mapview');
  const ctx = canvas.getContext('2d');
  const openButton = byId('mapbtn'), closeButton = byId('mapclose');
  const toolbar = document.createElement('div');
  toolbar.setAttribute('role','group');
  toolbar.setAttribute('aria-label','Map extent');
  toolbar.style.cssText = 'display:flex;gap:5px;align-items:center;margin:0 0 8px';
  canvas.before(toolbar);
  const card = canvas.closest('.mapcard');
  card.style.width = 'min(690px,100%)';
  canvas.style.cssText = 'width:100%;height:clamp(180px,41dvh,430px);max-height:none;display:block;touch-action:none;cursor:grab;border-radius:3px';
  canvas.setAttribute('aria-label','North-up aerial map of Murchison Hill, the track, school and Northwest Hills streets. Drag to pan.');
  canvas.tabIndex=0;
  const buttons = {};
  let mode='campus', view={...views.campus}, roadSegments=[], outerImage=districtImage, drag;
  let mapWidth=1, mapHeight=1, scale=1;
  const local = (lon,lat) => {
    const [w,s,e,n]=terrain.bounds;
    return { x: ((lon-w)/(e-w)-.5)*terrain.width, z:(.5-(lat-s)/(n-s))*terrain.depth };
  };
  const school=terrain.landmarks?.find(p=>p.name==='Murchison Middle School') || local(-97.75892,30.35445);
  const fields=terrain.landmarks?.find(p=>p.name==='Kickball fields');
  const doss=local(-97.7622117,30.3562401);
  const pts = [
    { p:terrain.start, name:'Crest',color:'#ffb65f' },
    { p:terrain.finish, name:'Soccer field',color:'#ffb65f' },
    { p:school, name:'Murchison Middle School',color:'#b5e4ed' },
    { p:doss, name:'Doss Elementary',color:'#b5e4ed' }
  ];
  pts.push({p:{x:21,z:-59},name:'Chipping field',color:'#f8d78c'});
  if(fields)pts.push({p:fields,name:'Kickball fields',color:'#d4e2b6'});
  let priorFocus;
  const makeButton=(name,text)=>{
    const button=document.createElement('button');
    button.textContent=text;button.type='button';
    button.style.cssText='font:600 14px system-ui;min-height:35px;padding:5px 11px';
    button.addEventListener('click',()=>{mode=name;view={...views[mode]};paint()});
    toolbar.append(button);buttons[name]=button;
  };
  makeButton('campus','Campus');
  makeButton('neighborhood','Neighborhood');
  function extent() {
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return false;
    mapWidth=rect.width;mapHeight=rect.height;
    const pixelRatio=Math.min(window.devicePixelRatio||1,2);
    const width=Math.round(mapWidth*pixelRatio),height=Math.round(mapHeight*pixelRatio);
    if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height}
    ctx.setTransform(width/mapWidth,0,0,height/mapHeight,0,0);
    // On tall phone windows show the same width of ground as on desktop.
    scale=Math.max(mapWidth,mapHeight)/view.span;
    const halfX=mapWidth/(2*scale),halfZ=mapHeight/(2*scale);
    const limit=outerImage?neighborhoodHalfSize:Math.max(terrain.width/2,view.span/2);
    view.x=clamp(view.x,Math.min(0,-limit+halfX),Math.max(0,limit-halfX));
    view.z=clamp(view.z,Math.min(0,-limit+halfZ),Math.max(0,limit-halfZ));
    return true;
  }
  const sx=x=>(x-view.x)*scale+mapWidth*.5;
  const sy=z=>(z-view.z)*scale+mapHeight*.5;
  function paint(){
    if(panel.hidden || !extent())return;
    for(const [key,button] of Object.entries(buttons)){
      button.setAttribute('aria-pressed',String(key===mode));
      button.style.background=key===mode?'#f4ca87':'#294d41';
      button.style.color=key===mode?'#21352b':'#e1ecdf';
    }
    ctx.fillStyle='#35463b';ctx.fillRect(0,0,mapWidth,mapHeight);
    if(outerImage)ctx.drawImage(outerImage,sx(-neighborhoodHalfSize),sy(-neighborhoodHalfSize),2*neighborhoodHalfSize*scale,2*neighborhoodHalfSize*scale);
    if(mode==='campus'||!outerImage)ctx.drawImage(campusImage,sx(-terrain.width/2),sy(-terrain.depth/2),terrain.width*scale,terrain.depth*scale);
    ctx.fillStyle='rgba(9,22,18,.11)';ctx.fillRect(0,0,mapWidth,mapHeight);
    ctx.lineCap='round';ctx.lineJoin='round';
    const candidateByName=new Map();
    for(const road of roadSegments) {
      const priority=roadPriority(road.name);
      const major=priority<mainRoads.length;
      let visible=false;
      ctx.beginPath();
      road.points.forEach(([x,z],i)=>{
        const px=sx(x),py=sy(z);
        if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);
        if(i===0)return;
        const [lastX,lastZ]=road.points[i-1];
        const ax=sx(lastX),ay=sy(lastZ);
        if(Math.max(px,ax)<0||Math.min(px,ax)>mapWidth||Math.max(py,ay)<0||Math.min(py,ay)>mapHeight)return;
        visible=true;
        const tx=(ax+px)/2,ty=(ay+py)/2;
        if(tx<24||tx>mapWidth-24||ty<14||ty>mapHeight-16)return;
        let angle=Math.atan2(py-ay,px-ax);
        if(angle>Math.PI/2)angle-=Math.PI;
        if(angle< -Math.PI/2)angle+=Math.PI;
        const cost=Math.hypot(tx-mapWidth*.5,ty-mapHeight*.5)+Math.abs(angle)*18;
        if(!candidateByName.has(road.name))candidateByName.set(road.name,[]);
        candidateByName.get(road.name).push({tx,ty,angle,cost});
      });
      if(!visible)continue;
      ctx.strokeStyle=major?'rgba(251,226,171,.65)':'rgba(236,238,217,.32)';
      ctx.lineWidth=major?(mode==='campus'?1.5:1.25):.72;
      ctx.stroke();
    }
    const line=(color,width)=>{
      ctx.beginPath();ctx.moveTo(sx(terrain.start.x),sy(terrain.start.z));ctx.lineTo(sx(terrain.finish.x),sy(terrain.finish.z));
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    };
    line('#3a2e20',5);line('#ffb65f',2.7);
    const occupied=[{x:mapWidth-42,y:2,w:40,h:44},{x:4,y:mapHeight-26,w:100,h:23}];
    const collision=r=>r.x<3||r.y<3||r.x+r.w>mapWidth-3||r.y+r.h>mapHeight-3||
      occupied.some(b=>r.x<b.x+b.w&&r.x+r.w>b.x&&r.y<b.y+b.h&&r.y+r.h>b.y);
    const player=getPosition();
    function place(p,name,color){
      const x=sx(p.x),y=sy(p.z);
      if(x<0||y<0||x>mapWidth||y>mapHeight)return;
      ctx.strokeStyle='#12231f';ctx.lineWidth=2;ctx.fillStyle=color;
      ctx.beginPath();ctx.arc(x,y,3.4,0,2*Math.PI);ctx.fill();ctx.stroke();
      ctx.font='650 12px system-ui,sans-serif';
      const w=ctx.measureText(name).width+12,h=19;
      const options=[[8,-h-4],[8,4],[-w-8,-h-4],[-w-8,4],[-w/2,-h-9],[-w/2,8]];
      for(const [dx,dy] of options){
        const box={x:x+dx,y:y+dy,w,h};
        if(collision(box))continue;
        occupied.push(box);
        ctx.fillStyle='rgba(12,31,28,.89)';
        ctx.fillRect(box.x,box.y,w,h);
        ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=color;
        ctx.fillText(name,box.x+6,box.y+h*.5);break;
      }
    }
    if(mode==='campus')place({x:-57.4,z:97.3},'Drew’s tree','#d4e2ad');
    for(const {p,name,color} of pts){
      if(mode==='neighborhood' && (name==='Soccer field'||name==='Chipping field'||name==='Kickball fields'))continue;
      place(p,name,color);
    }
    if(player && Math.hypot(player.x-terrain.start.x,player.z-terrain.start.z)>8)place(player,'You','#8ef1ff');
    const names=[...candidateByName.keys()].sort((a,b)=>roadPriority(a)-roadPriority(b));
    for(const name of names){
      const major=roadPriority(name)<mainRoads.length;
      if(!major&&mode==='neighborhood')continue;
      const text=name==='N Mopac Expy Sb'?'MoPac Expy':name;
      ctx.font=major?'600 11.5px system-ui':'500 10.5px system-ui';
      const w=ctx.measureText(text).width+8;
      for(const a of candidateByName.get(name).sort((a,b)=>a.cost-b.cost)){
        const c=Math.abs(Math.cos(a.angle)),s=Math.abs(Math.sin(a.angle));
        const bw=w*c+12*s,bh=w*s+12*c;
        const box={x:a.tx-bw/2,y:a.ty-bh/2,w:bw,h:bh};
        if(collision(box))continue;
        occupied.push(box);
        ctx.save();ctx.translate(a.tx,a.ty);ctx.rotate(a.angle);ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.strokeStyle='rgba(18,31,25,.97)';ctx.lineWidth=3.3;ctx.strokeText(text,0,0);
        ctx.fillStyle=major?'#ffedc8':'#edf0dd';ctx.fillText(text,0,0);ctx.restore();
        break;
      }
    }
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 12px system-ui';
    ctx.fillStyle='rgba(15,34,29,.85)';ctx.fillRect(mapWidth-33,8,25,37);
    ctx.fillStyle='#f2ead0';ctx.fillText('N',mapWidth-20,17);
    ctx.beginPath();ctx.moveTo(mapWidth-20,25);ctx.lineTo(mapWidth-15,38);ctx.lineTo(mapWidth-20,35);ctx.lineTo(mapWidth-25,38);ctx.closePath();ctx.fill();
    const feet=mode==='campus'?200:500,bar=feet*.3048*scale,x=12,y=mapHeight-10;
    ctx.fillStyle='rgba(15,34,29,.84)';ctx.fillRect(6,y-18,bar+14,23);
    ctx.strokeStyle='#fff7e7';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x,y);ctx.lineTo(x+bar,y);ctx.lineTo(x+bar,y-4);ctx.stroke();
    ctx.font='600 10px system-ui';ctx.textAlign='left';ctx.fillStyle='#fff7e7';ctx.fillText(feet+' ft',x,y-10);
  }
  const resetDrag=()=>{drag=null;canvas.style.cursor='grab'};
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);drag={px:e.clientX,py:e.clientY,x:view.x,z:view.z};
    canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag || !e.isPrimary)return;
    view.x=drag.x-(e.clientX-drag.px)/scale;view.z=drag.z-(e.clientY-drag.py)/scale;paint();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,resetDrag);
  canvas.addEventListener('keydown',e=>{
    const offsets={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    const v=offsets[e.key];if(!v)return;e.preventDefault();e.stopPropagation();
    view.x+=v[0]*view.span*.10;view.z+=v[1]*view.span*.10;paint();
  });
  window.addEventListener('resize',paint);
  const profile=byId('profile');
  if(profile)profile.textContent=Math.round(terrain.runLength*3.28084)+' ft across · '+Math.round(terrain.drop*3.28084)+' ft of descent';
  openButton.hidden=false;
  openButton.onclick=()=>{
    priorFocus=document.activeElement;const pos=getPosition();
    if(pos&&Math.max(Math.abs(pos.x),Math.abs(pos.z))>350){mode='neighborhood';view={x:pos.x,z:pos.z,span:views.neighborhood.span}}
    panel.hidden=false;paint();closeButton.focus();
  };
  closeButton.onclick=()=>{panel.hidden=true;(priorFocus||openButton).focus()};
  fetch(new URL('./geo/streets.json',import.meta.url)).then(r=>r.ok?r.json():null).then(d=>{if(d){roadSegments=d.segments;paint()}}).catch(()=>{});
  if(!outerImage){
    const photo=new Image();
    photo.onload=()=>{outerImage=photo;paint()};
    photo.src=new URL('./geo/neighborhood.jpg',import.meta.url);
  }
  return function streetAt(x,z){
    let best=28*28,name='';
    for(const road of roadSegments){
      for(let i=1;i<road.points.length;i++){
        const [x1,z1]=road.points[i-1],[x2,z2]=road.points[i],dx=x2-x1,dz=z2-z1;
        const t=clamp(((x-x1)*dx+(z-z1)*dz)/(dx*dx+dz*dz||1),0,1);
        const d=(x-x1-dx*t)**2+(z-z1-dz*t)**2;
        if(d<best){best=d;name=road.name}
      }
    }
    return name;
  };

}
