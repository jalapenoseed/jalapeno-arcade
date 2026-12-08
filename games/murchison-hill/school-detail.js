// Running-bond masonry and inset glazing follow the same registered bays as the far facades.
import * as T from './three.module.min.js';
import {schoolPanels} from './scenery.js';

const school = kind => kind === 'school' || kind === 'upperSchool';
const tileWidth = 1.92, tileHeight = .64;
const tiles = new Map(), colors = new Map(), elevations = new Map();

function brickTile(kind) {
 if (tiles.has(kind)) return tiles.get(kind);
 const tile = document.createElement('canvas');
 tile.width = 384; tile.height = 128;
 const c = tile.getContext('2d');
 let seed = 17413;
 const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
 const warm = kind === 'upperSchool';
 c.fillStyle = warm ? '#af9381' : '#a18b79';
 c.fillRect(0,0,384,128);
 const tones = warm ? [177,124,96] : [150,103,84];
 for(let row=0; row<8; row++) for(let i=0;i<8;i++) {
  const x = (i*48 + row%2*24)%384, y = row*16, v=(random()-.5)*22;
  const col = tones.map(k=>Math.round(k+v));
  // Copies at the seam retain the same firing variation and surface grain.
  const flecks=Array.from({length:15},()=>[random()*44,random()*11,random()*3]);
  for(const left of x>336?[x,x-384]:[x]) {
   c.fillStyle='rgb('+col.join(',')+')';c.fillRect(left+1,y+1,46,14);
   c.fillStyle='rgba(255,221,183,.13)';c.fillRect(left+2,y+1,44,1);
   c.fillStyle='rgba(65,44,39,.19)';c.fillRect(left+2,y+14,44,1);
   c.fillStyle='rgba(60,43,39,.11)';
   for(const [fx,fy,w] of flecks)c.fillRect(left+2+fx,y+2+fy,w+1,1);
  }
 }
 tiles.set(kind,tile);return tile;
}

function elevation(kind,length,height) {
 const key=kind+'|'+length.toFixed(3)+'|'+height.toFixed(3);
 if(elevations.has(key))return elevations.get(key);
 const parts=[];
 const face=(u,v,y,Y,d,color)=>parts.push([[u,y,d],[u,Y,d],[v,Y,d],[v,y,d],color]);
 const shelf=(u,v,h,d,D,color)=>parts.push([[u,h,d],[u,h,D],[v,h,D],[v,h,d],color]);
 const jamb=(u,y,Y,d,D,color)=>parts.push([[u,y,d],[u,Y,d],[u,Y,D],[u,y,D],color]);
 for(const p of schoolPanels(kind,length,height)) {
  if(p.color!=='#42676b' && p.color!=='#315960') {
   if(p.u===0 && p.v===1 || p.color==='#cb9674')face(p.u,p.v,p.y,p.Y,.071,p.color);
   continue;
  }
  const {u,v,y,Y}=p, h=Y-y, edge=Math.min(.066/length,(v-u)*.08);
  if(h<.4)continue;
  face(u,v,y,Y,.081,'#393d3a');
  face(u+edge,v-edge,y+.065,Y-.065,.084,'#395b60');
  const divs = Math.max(1,Math.round(h/3.9));
  for(let s=0;s<divs;s++){
   const bottom=y+h*s/divs+.08,top=y+h*(s+1)/divs-.08;
   const split=top-Math.min(.53,(top-bottom)*.27);
   face(u+edge,v-edge,split,top,.088,kind==='upperSchool'?'#668b8e':'#526f72');
   face(u+edge,v-edge,split-.038,split,.11,'#434c49');
   if(s)face(u,v,bottom-.15,bottom,.135,'#6f7973');
  }
  const mid=(u+v)/2;
  if((v-u)*length>1.35)face(mid-edge*.37,mid+edge*.37,y+.055,Y-.055,.118,'#424a47');
  jamb(u,y,Y,.08,.16,'#735b4f');
  jamb(v,y,Y,.08,.16,'#927665');
  face(u-edge,v+edge,Y,Y+.065,.157,'#9b8171');
  shelf(u-edge,v+edge,Y,.082,.157,'#5d5049');
  face(u-edge,v+edge,y-.10,y,.208,'#a79380');
  shelf(u-edge,v+edge,y,.081,.208,'#c4b4a0');
 }
 elevations.set(key,parts);return parts;
}

function mapper(a,b,sign,kind){
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
 const nx=sign*dz/length,nz=-sign*dx/length;
 // The high wing shares several survey edges with the low block. Its
 // veneer clears the lower sills along those shared edges.
 const veneer=kind==='upperSchool'?.19:0;
 return {length,point:(u,y,d)=>[a[0]+dx*u+nx*(d+veneer),y,a[1]+dz*u+nz*(d+veneer)]};
}
function colorOf(hex) {
 if(!colors.has(hex))colors.set(hex,new T.Color(hex));
 return colors.get(hex);
}
export function addSchoolDetails(world,kind,ring,base,top) {
 if(!school(kind)||ring.length<3||top<=base)return;
 const height=top-base;
 const sign=Math.sign(ring.reduce((s,a,i)=>{const b=ring[(i+1)%ring.length];return s+a[0]*b[1]-b[0]*a[1]},0))||1;
 const brick=[],uv=[],detail=[],rgb=[],indices=[0,1,2,0,2,3];
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length];
  if(Math.hypot(b[0]-a[0],b[1]-a[1])<.45)continue;
  const {length,point}=mapper(a,b,sign,kind), corners=[[0,-.6],[0,height],[1,height],[1,-.6]];
  for(const k of indices){
   const [u,y]=corners[k];brick.push(...point(u,base+y,.055));uv.push(u*length/tileWidth,y/tileHeight);
  }
  for(const quad of elevation(kind,length,height)){
   const c=colorOf(quad[4]);
   for(const k of indices){const [u,y,d]=quad[k];detail.push(...point(u,base+y,d));rgb.push(c.r,c.g,c.b)}
  }
 }
 function add(positions,extra,name,material){
  if(!positions.length)return;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute(name,new T.Float32BufferAttribute(extra,name==='uv'?2:3));
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,material);mesh.name=kind+' '+(name==='uv'?'masonry':'window surrounds');
  world.add(mesh);
 }
 const map=new T.CanvasTexture(brickTile(kind));map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
 add(brick,uv,'uv',new T.MeshLambertMaterial({map,side:T.DoubleSide}));
 add(detail,rgb,'color',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
}

const patterns=new WeakMap();
function brickPattern(ctx,kind){
 let cache=patterns.get(ctx);
 if(!cache){cache=new Map();patterns.set(ctx,cache)}
 if(!cache.has(kind))cache.set(kind,ctx.createPattern(brickTile(kind),'repeat'));
 return cache.get(kind);
}
function path(ctx,corners) {
 ctx.beginPath();ctx.moveTo(corners[0].x,corners[0].y);
 for(let i=1;i<4;i++)ctx.lineTo(corners[i].x,corners[i].y);
 ctx.closePath();
}
export function drawSchoolWall(ctx,project,kind,a,b,base,top,winding,cx,cz) {
 if(!school(kind)||top<=base)return false;
 const dx=b[0]-a[0],dz=b[1]-a[1],square=dx*dx+dz*dz;
 if(square<.21)return false;
 const cameraU=Math.min(1,Math.max(0,((cx-a[0])*dx+(cz-a[1])*dz)/square));
 const range=Math.hypot(cx-a[0]-cameraU*dx,cz-a[1]-cameraU*dz);
 if(range>85||((cx-a[0])*dz-(cz-a[1])*dx)*winding<=0)return false;
 const {length,point}=mapper(a,b,winding||1,kind),height=top-base;
 const screen=(u,y,d)=>project(...point(u,base+y,d));
 const visible=ps=>ps.every(p=>p.ok)&&
  !ps.every(p=>p.x<0)&&!ps.every(p=>p.x>ctx.canvas.width)&&
  !ps.every(p=>p.y<0)&&!ps.every(p=>p.y>ctx.canvas.height);
 const bounds=[screen(0,height,.22),screen(1,height,.22),screen(1,-.6,.22),screen(0,-.6,.22)];
 if(bounds.every(p=>p.ok)&&!visible(bounds))return true;
 const strips=Math.ceil(length/(range<18?2.6:5.8));
 const pattern=brickPattern(ctx,kind);
 for(let i=0;i<strips;i++){
  const u=i/strips,v=(i+1)/strips;
  const q=[screen(u,height,.055),screen(v,height,.055),screen(v,-.6,.055),screen(u,-.6,.055)];
  if(!visible(q))continue;
  const [p,r,,s]=q, px=(v-u)*length/tileWidth*384, py=(height+.6)/tileHeight*128;
  ctx.save();path(ctx,q);ctx.clip();
  ctx.transform((r.x-p.x)/px,(r.y-p.y)/px,(s.x-p.x)/py,(s.y-p.y)/py,p.x,p.y);
  const offset=(u*length/tileWidth*384)%384;
  ctx.translate(-offset,0);ctx.fillStyle=pattern;
  // The clip supplies the perspective silhouette at this narrow span.
  ctx.fillRect(offset-2,-py*.65,px+4,py*2.6);ctx.restore();
 }
 for(const quad of elevation(kind,length,height)){
  const q=quad.slice(0,4).map(([u,y,d])=>screen(u,y,d));
  if(!visible(q))continue;
  path(ctx,q);ctx.fillStyle=quad[4];ctx.fill();
 }
 return true;
}
