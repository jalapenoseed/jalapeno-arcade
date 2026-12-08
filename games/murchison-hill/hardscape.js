// City of Austin, Planimetrics Survey, Sidewalk polygons. Driveway crossings use
// Austin's pedestrian facility centerlines. Panel spacing and curb heights are modeled.
// Coordinates in hardscape.bin are local east/south metres, quantized to 2 cm.
import * as T from './three.module.min.js';

const cellSize=12;
const cellKey=(x,z)=>x*1024+z;
function contains(panel,x,z){
 if(x<panel.minX||x>panel.maxX||z<panel.minZ||z>panel.maxZ)return false;
 const ring=panel.ring;let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;
 }
 return inside;
}

function decode(buffer,floor){
 const data=new DataView(buffer);
 if(data.getUint32(0)!==0x4d485331)throw Error('Unreadable sidewalk survey');
 const panels=[],cells=new Map();let at=8;
 for(let k=0;k<data.getUint32(4,true);k++){
  const n=data.getUint8(at++),tone=data.getUint8(at++),ring=[];
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(let i=0;i<n;i++){
   const x=data.getInt16(at,true)/50,z=data.getInt16(at+2,true)/50,v=data.getUint8(at+4),h=(v&15)*.01;
   at+=5;ring.push({x,z,h,y:floor(x,z)+h,outer:!!(v&16)});
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
  }
  const cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
  const panel={ring,tone,minX,maxX,minZ,maxZ,cx,cz,y:floor(cx,cz)+.08,seen:0};panels.push(panel);
  for(let i=Math.floor(minX/cellSize);i<=Math.floor(maxX/cellSize);i++)for(let j=Math.floor(minZ/cellSize);j<=Math.floor(maxZ/cellSize);j++){
   const key=cellKey(i,j);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(panel);
  }
 }
 return {panels,cells};
}

// A seamless fine broom finish and mineral grains at real-world scale. The
// transparent version adds the identical marks over the software renderer's slab color.
function concreteGrain(){
 const n=128,solid=new Uint8Array(n*n*4),overlay=new Uint8ClampedArray(solid.length);
 let seed=4872;
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 for(let z=0;z<n;z++){
  const groove=(random()-.5)*12;
  for(let x=0;x<n;x++){
   const r=random(),dust=(random()+random()-1)*19+groove+(r<.018?-35:r>.988?27:0);
   const i=(z*n+x)*4,g=Math.max(0,Math.min(255,Math.round(232+dust)));
   solid.set([g,g,g,255],i);
   const v=dust<0?36:255;overlay.set([v,v,v,Math.min(55,Math.abs(dust)*1.6)],i);
  }
 }
 return {n,solid,overlay};
}
function addMeshes(world,panels,grain){
 const tex=new T.DataTexture(grain.solid,grain.n,grain.n,T.RGBAFormat);
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 const material=new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide});
 const batches=new Map(),color=new T.Color();
 for(const p of panels){
  const key=cellKey(Math.floor(p.cx/80),Math.floor(p.cz/80));
  if(!batches.has(key))batches.set(key,{pos:[],uv:[],col:[],index:[]});
  const b=batches.get(key),r=p.ring,n=r.length,start=b.pos.length/3;
  function vertex(x,y,z,tone){
   const t=Math.min(246,tone*1.08);
   color.setRGB((t+4)/255,(t+2)/255,(t-3)/255,T.SRGBColorSpace);
   b.col.push(color.r,color.g,color.b);b.pos.push(x,y,z);b.uv.push(x/.87,z/.87);
  }
  for(const v of r)vertex(v.x,v.y,v.z,p.tone);
  const faces=T.ShapeUtils.triangulateShape(r.map(v=>new T.Vector2(v.x,v.z)),[]);
  for(const [i,j,k] of faces)b.index.push(start+k,start+j,start+i);
  for(let i=0;i<n;i++){
   const a=r[i],c=r[(i+1)%n],dx=c.x-a.x,dz=c.z-a.z,len=Math.hypot(dx,dz);if(len<.045)continue;
   const width=a.outer?.028:.013,ox=-dz/len*width,oz=dx/len*width;
   const base=b.pos.length/3,shade=a.outer?.80:.73;
   vertex(a.x,a.y+.004,a.z,p.tone*shade);vertex(c.x,c.y+.004,c.z,p.tone*shade);
   vertex(c.x+ox,c.y+.007,c.z+oz,p.tone*(a.outer?1.035:.90));vertex(a.x+ox,a.y+.007,a.z+oz,p.tone*(a.outer?1.035:.90));
   b.index.push(base,base+2,base+1,base,base+3,base+2);
   if(a.outer){
    vertex(a.x,a.y-a.h-.025,a.z,p.tone*.63);vertex(c.x,c.y-c.h-.025,c.z,p.tone*.63);
    b.index.push(base,base+1,base+5,base,base+5,base+4);
   }
  }
 }
 for(const b of batches.values()){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(b.col,3));g.setIndex(b.index);
  g.computeBoundingSphere();const mesh=new T.Mesh(g,material),lod=new T.LOD();
  // The same walks are already visible in the distant photograph.
  const center=g.boundingSphere.center;lod.position.copy(center);mesh.position.copy(center).multiplyScalar(-1);
  lod.name='Surveyed concrete walks';lod.addLevel(mesh,0);lod.addLevel(new T.Object3D(),115+g.boundingSphere.radius,.10);world.add(lod);
 }
 const snow={value:0};
 material.onBeforeCompile=shader=>{
  shader.uniforms.pavementSnow=snow;
  shader.fragmentShader='uniform float pavementSnow;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.69,.72) * (.66 + .32 * diffuseColor.g), pavementSnow * .75);');
 };
 return {season(winter){snow.value=+winter}};
}

export async function loadHardscape(floor){
 const response=await fetch(new URL('./geo/hardscape.bin',import.meta.url));if(!response.ok)throw Error('Sidewalk survey could not load');
 const {panels,cells}=decode(await response.arrayBuffer(),floor),grain=concreteGrain();
 function panelAt(x,z){return cells.get(cellKey(Math.floor(x/cellSize),Math.floor(z/cellSize)))?.find(p=>contains(p,x,z))}
 let stamp=0,pattern;const dir=new T.Vector3();
 function draw(ctx,project,camera,frozen,obscured){
  if(!pattern){
   const tile=document.createElement('canvas');tile.width=tile.height=grain.n;
   tile.getContext('2d').putImageData(new ImageData(grain.overlay,grain.n,grain.n),0,0);pattern=ctx.createPattern(tile,'repeat');
  }
  const {x,z}=camera.position,range=46,list=[],tan=Math.tan(camera.fov*Math.PI/360)*camera.aspect;
  camera.getWorldDirection(dir);const inv=1/(Math.hypot(dir.x,dir.z)||1),fx=dir.x*inv,fz=dir.z*inv;stamp++;
  for(let i=Math.floor((x-range)/cellSize);i<=Math.floor((x+range)/cellSize);i++)for(let j=Math.floor((z-range)/cellSize);j<=Math.floor((z+range)/cellSize);j++){
   const inCell=cells.get(cellKey(i,j));if(!inCell)continue;
   for(const p of inCell){
    if(p.seen===stamp)continue;p.seen=stamp;const dx=p.cx-x,dz=p.cz-z,depth=dx*fx+dz*fz;
    if(depth< -3||depth>range||Math.abs(dx*fz-dz*fx)>Math.max(depth,1)*tan+6)continue;
    if(depth>10&&obscured&&obscured(p.cx,p.y+.10,p.cz))continue;
    list.push([depth,p]);
   }
  }
  list.sort((a,b)=>b[0]-a[0]);ctx.save();ctx.lineJoin='round';
  for(const [depth,p] of list){
   const r=p.ring,pts=r.map(v=>project(v.x,v.y,v.z));if(pts.some(v=>!v.ok))continue;
   if(pts.every(v=>v.x<0)||pts.every(v=>v.x>ctx.canvas.width)||pts.every(v=>v.y>ctx.canvas.height)||pts.every(v=>v.y<0))continue;
   const l=p.tone,t=frozen?Math.round(l*.42+110):l;ctx.globalAlpha=Math.min(1,(range-depth)/13);
   for(let i=0;i<r.length;i++){
    const a=r[i],j=(i+1)%r.length,b=r[j];if(!a.outer)continue;
    const lo=project(a.x,a.y-a.h-.02,a.z),end=project(b.x,b.y-b.h-.02,b.z);
    ctx.fillStyle='rgb('+Math.round(t*.72)+','+Math.round(t*.71)+','+Math.round(t*.68)+')';
    ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);ctx.lineTo(end.x,end.y);ctx.lineTo(lo.x,lo.y);ctx.closePath();ctx.fill();
   }
   ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();
   ctx.fillStyle='rgb('+(t+(frozen?-2:4))+','+(t+2)+','+(t+(frozen?6:-3))+')';ctx.fill();
   if(depth<18&&pattern){
    const a=r[0],scr=pts[0],step=.87;
    const sx=project(a.x+step,floor(a.x+step,a.z)+a.h,a.z),sz=project(a.x,floor(a.x,a.z+step)+a.h,a.z+step);
    if(sx.ok&&sz.ok){
     ctx.save();ctx.clip();ctx.transform((sx.x-scr.x)/grain.n,(sx.y-scr.y)/grain.n,(sz.x-scr.x)/grain.n,(sz.y-scr.y)/grain.n,scr.x,scr.y);
     ctx.fillStyle=pattern;ctx.fillRect(-grain.n*8,-grain.n*8,grain.n*16,grain.n*16);ctx.restore();
    }
   }
   ctx.lineWidth=Math.min(2.5,Math.max(.34,8/Math.max(depth,1)));ctx.strokeStyle=frozen?'rgba(99,114,118,.35)':'rgba(75,71,61,.43)';
   ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();ctx.stroke();
  }
  ctx.restore();
 }
 return {
  addTo:world=>addMeshes(world,panels,grain), draw,
  surfaceAt:(x,z)=>panelAt(x,z)?'concrete':null,
  heightAt(x,z){
   const panel=panelAt(x,z);if(!panel)return 0;let total=0,height=0;
   for(const a of panel.ring){const w=1/Math.max(.0001,(a.x-x)**2+(a.z-z)**2);total+=w;height+=w*a.h}
   return height/total;
  }
 };
}
