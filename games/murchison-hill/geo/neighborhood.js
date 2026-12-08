import * as T from '../three.module.min.js';
import {facadeImage} from '../facades.js';

function heightSampler(data) {
 const {width,depth,nx,nz,h}=data;
 return (x,z)=>{
  const u=Math.max(0,Math.min(nx-1,(x/width+.5)*(nx-1)));
  const v=Math.max(0,Math.min(nz-1,(z/depth+.5)*(nz-1)));
  const i=Math.min(nx-2,Math.floor(u)),j=Math.min(nz-2,Math.floor(v));
  const tx=u-i,tz=v-j,k=i+j*nx;
  return (h[k]+tx*(h[k+1]-h[k]))*(1-tz)+(h[k+nx]+tx*(h[k+nx+1]-h[k+nx]))*tz;
 };
}

export function prepareNeighborhood(data,footprints,core) {
 const coreFloor=heightSampler(core),regionFloor=heightSampler(data);
 const half=core.width*.5,datum=core.finishElevation;
 function floor(x,z) {
  const outside=Math.max(Math.abs(x),Math.abs(z))-half;
  if(outside<=0)return coreFloor(x,z)-datum;
  const y=regionFloor(x,z);
  if(outside>=20)return y-datum;
  const bx=Math.max(-half,Math.min(half,x)),bz=Math.max(-half,Math.min(half,z));
  return y-datum+(coreFloor(bx,bz)-regionFloor(bx,bz))*(1-outside/20);
 }
 const buildings=footprints.buildings.filter(({ring})=>{
  const xs=ring.map(([x])=>x),zs=ring.map(([,z])=>z);
  return Math.min(...xs)>half||Math.max(...xs)<-half||Math.min(...zs)>half||Math.max(...zs)<-half;
 });
 return {width:data.width,depth:data.depth,coreWidth:core.width,coreStep:core.width/(core.nx-1),floor,buildings};
}

export function addNeighborhood(scene,region,texture,districtRoofs) {
 const {width,coreWidth,coreStep,floor,buildings}=region,half=coreWidth/2;
 const winter={value:0};
 const groundMat=new T.MeshBasicMaterial({map:texture});
 groundMat.onBeforeCompile=shader=>{
  shader.uniforms.regionSnow=winter;
  shader.fragmentShader='uniform float regionSnow;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 c=diffuseColor.rgb;
   float vegetation=smoothstep(-.01,.055,c.g-max(c.r*.9,c.b));
   float shade=dot(c,vec3(.27,.63,.1));
   diffuseColor.rgb=mix(c,mix(vec3(.43,.52,.57),vec3(.91,.94,.95),smoothstep(.03,.55,shade)),regionSnow*(.65+.21*vegetation));`);
 };
 const masonry=new T.CanvasTexture(facadeImage(2));masonry.wrapS=masonry.wrapT=T.RepeatWrapping;masonry.colorSpace=T.SRGBColorSpace;
 const roofMat=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}),wallMat=new T.MeshLambertMaterial({map:masonry,vertexColors:true,side:T.DoubleSide});
 function mesh(pos,indices,uv,colors,mat) {
  if(!pos.length)return;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(uv)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(indices)geo.setIndex(indices);
  if(mat===wallMat)geo.computeVertexNormals();
  geo.computeBoundingSphere();
  scene.add(new T.Mesh(geo,mat));
 }
 const chunk=360,step=10;
 for(let z0=-width/2;z0<width/2;z0+=chunk)for(let x0=-width/2;x0<width/2;x0+=chunk){
  if(x0>=-half&&z0>=-half&&x0+chunk<=half&&z0+chunk<=half)continue;
  const pos=[],uv=[],index=[],refs=new Map();
  function vertex(x,z) {
   const key=x+','+z;
   if(refs.has(key))return refs.get(key);
   const id=pos.length/3;pos.push(x,floor(x,z),z);uv.push(x/width+.5,.5-z/width);refs.set(key,id);return id;
  }
  // Edge cells share the full 2 m row with the campus mesh. The next row
  // resumes the USGS 10 m spacing, avoiding tiny gaps along the seam.
  for(let z=z0;z<z0+chunk;z+=step)for(let x=x0;x<x0+chunk;x+=step){
   const corners=[[x,z],[x,z+step],[x+step,z+step],[x+step,z]],border=[];
   let fan=false;
   for(let j=0;j<4;j++){
    const [ax,az]=corners[j],[bx,bz]=corners[(j+1)%4];
    border.push(vertex(ax,az));
    if(Math.max(Math.abs(ax),Math.abs(az),Math.abs(bx),Math.abs(bz))===half &&
       (ax===bx&&Math.abs(ax)===half||az===bz&&Math.abs(az)===half)){
     fan=true;
     for(let s=coreStep;s<step;s+=coreStep)border.push(vertex(ax+(bx-ax)*s/step,az+(bz-az)*s/step));
    }
   }
   if(fan){const center=vertex(x+step/2,z+step/2);for(let j=0;j<border.length;j++)index.push(center,border[j],border[(j+1)%border.length]);}
   else index.push(border[0],border[1],border[2],border[0],border[2],border[3]);
  }
  mesh(pos,index,uv,null,groundMat);
 }
 const groups=new Map();
 for(const building of buildings){
  const [x,z]=building.ring[0],key=Math.floor(x/chunk)+','+Math.floor(z/chunk);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(building);
 }
 for(const group of groups.values()){
  const roofs=[],roofIndices=[],uv=[],walls=[],wallUV=[],colors=[];
  for(const building of group){
   const {ring,holes=[],id,height}=building;
   const base=Math.min(...ring.map(([x,z])=>floor(x,z))),rise=Math.max(1.5,height);
   const tint=new T.Color([0xe6deca,0xf5f2ea,0xf1e5d7,0xdac4ad,0xe5dfcb,0xece8d6][Math.abs(id)%6]);
   const offset=region.datumOffset||0, first=roofs.length/3;
   function roofVertex(x,y,z){roofs.push(x,y,z);uv.push(x/width+.5,.5-z/width)}
   function wall(x,z,X,Z,y,Y,stories){
    const bottom=Math.min(base-1,floor(x,z)-.25,floor(X,Z)-.25);
    const dx=X-x,dz=Z-z,length=Math.hypot(dx,dz);
    if(length<.01)return;
    walls.push(x,bottom,z,x,y,z,X,Y,Z,x,bottom,z,X,Y,Z,X,bottom,Z);
    const bay=length/13.2,u=(x*dx+z*dz)/(length*13.2)+(id%7)*.14;
    wallUV.push(u,-.12,u,stories,u+bay,stories,u,-.12,u+bay,stories,u+bay,-.12);
    for(const v of [.74,1,1,.74,1,.74])colors.push(tint.r*v,tint.g*v,tint.b*v);
   }
   const measured=districtRoofs?.roofFor(building,false);
   if(measured){
    const {vertices,triangles,edges,eave}=measured;
    for(const [x,y,z] of vertices)roofVertex(x,y+offset,z);
    for(const [a,b,c] of triangles)roofIndices.push(first+a,first+b,first+c);
    const stories=Math.max(1,Math.round((eave+offset-base)/3.75));
    for(const [a,b] of edges){
     const [x,y,z]=vertices[a],[X,Y,Z]=vertices[b];
     wall(x,z,X,Z,y+offset,Y+offset,stories);
    }
   }else{
    const rings=[ring,...holes],top=base+rise,asVectors=r=>r.map(p=>new T.Vector2(...p));
    for(const edge of rings)for(const [x,z] of edge)roofVertex(x,top,z);
    const triangles=T.ShapeUtils.triangulateShape(asVectors(ring),holes.map(asVectors));
    for(const [a,b,c] of triangles)roofIndices.push(first+a,first+b,first+c);
    const stories=Math.max(1,Math.round(rise/3.75));
    for(const edge of rings)for(let j=0;j<edge.length;j++){
     const [x,z]=edge[j],[X,Z]=edge[(j+1)%edge.length];
     wall(x,z,X,Z,top,top,stories);
    }
   }
  }
  mesh(roofs,roofIndices,uv,null,roofMat);mesh(walls,null,wallUV,colors,wallMat);
 }
 return {season(value){winter.value=+value;}};
}
