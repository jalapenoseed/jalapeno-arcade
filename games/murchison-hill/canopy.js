import * as T from './three.module.min.js';
import {canopyPoints} from './geo/canopy-points.js';

import {districtCanopy} from './geo/canopy-district.js';
export const drewsPoint=canopyPoints.find(([x,z])=>x===-57.4&&z===97.3);
export const isDrewsTree=(x,z)=>x===drewsPoint[0]&&z===drewsPoint[1];
const allPoints=canopyPoints.filter(([x,z])=>{
 const dx=x+169.15,dz=z+51.37,along=dx*(-.46565)+dz*.88497,cross=dx*.88497+dz*.46565;
 return Math.hypot(Math.max(0,Math.abs(along)-50),cross)>40;
}).concat(districtCanopy);
const canopyIndices=new WeakMap();
const cellWidth=110;

const atlasURLs=['summer','winter'].map(season=>new URL('./geo/canopy-'+season+'.webp',import.meta.url).href);
const columns=4,rows=3;
let images;

export function loadCanopyImages(){
 if(!images)images=atlasURLs.map(url=>{const image=new Image();image.src=url;return image});
 return images;
}

function treeHeight(x,z,estimate,surface){
 if(!surface||Math.max(Math.abs(x),Math.abs(z))>360)return estimate;
 const height=surface.canopyHeight(x,z,2.5);
 return height>=2.2&&height<32?height:estimate;
}
export function canopyThings(floor,surface,points=allPoints){
 return points.map(([x,z,r,ht,variant])=>({
  type:'tree',x,z,y:floor(x,z),r,ht:treeHeight(x,z,ht,surface),var:variant
 }));
}

// Cull whole street blocks before the Canvas depth sort. Cache ground elevation once per renderer.
export function nearbyCanopy(floor,x,z,range,fx=0,fz=0,tanHalfFov=1,surface){
 let grid=canopyIndices.get(floor);
 if(!grid){
  grid=new Map();
  for(const tree of canopyThings(floor,surface)){
   const id=Math.floor(tree.x/cellWidth)+128*Math.floor(tree.z/cellWidth);
   if(!grid.has(id))grid.set(id,[]);
   grid.get(id).push(tree);
  }
  canopyIndices.set(floor,grid);
 }
 const result=[],limit=range*range,withHeading=fx!==0||fz!==0;
 for(let j=Math.floor((z-range)/cellWidth);j<=Math.floor((z+range)/cellWidth);j++)
  for(let i=Math.floor((x-range)/cellWidth);i<=Math.floor((x+range)/cellWidth);i++){
   const cell=grid.get(i+128*j);
   if(!cell)continue;
   for(const tree of cell){
    const dx=tree.x-x,dz=tree.z-z,depth=dx*fx+dz*fz;
    if(dx*dx+dz*dz>limit)continue;
    if(withHeading&&(depth<-tree.r||Math.abs(dx*fz-dz*fx)>depth*tanHalfFov+tree.r*2))continue;
    result.push(tree);
   }
  }
 return result;
}

export function drawCanopy(ctx,atlases,variant,frozen,x,y,width,height){
 const image=atlases[+!!frozen];
 if(!image.complete||!image.naturalWidth)return;
 const cellW=image.naturalWidth/columns,cellH=image.naturalHeight/rows;
 ctx.drawImage(image,(variant%columns)*cellW,Math.floor(variant/columns)*cellH,
  cellW,cellH,x-width*.5,y-height,width,height);
}

// Upright camera-facing tree crowns share one alpha-tested, depth-writing draw call.
export function addCanopy(scene,floor,surface,points=allPoints){
 points=points.filter(([x,z])=>!isDrewsTree(x,z));
 const count=points.length;
 const centers=new Float32Array(count*3),sizes=new Float32Array(count*2),variants=new Float32Array(count);
 for(let i=0;i<count;i++){
  const [x,z,r,h,v]=points[i];
  centers.set([x,floor(x,z),z],i*3);sizes.set([r*2,treeHeight(x,z,h,surface)],i*2);variants[i]=v;
 }
 const geometry=new T.InstancedBufferGeometry();
 const quad=new T.PlaneGeometry(1,1);quad.translate(0,.5,0);
 geometry.index=quad.index;geometry.setAttribute('position',quad.attributes.position);
 geometry.setAttribute('uv',quad.attributes.uv);
 geometry.setAttribute('treeCenter',new T.InstancedBufferAttribute(centers,3));
 geometry.setAttribute('treeSize',new T.InstancedBufferAttribute(sizes,2));
 geometry.setAttribute('treeVariant',new T.InstancedBufferAttribute(variants,1));
 geometry.instanceCount=count;
 const loader=new T.TextureLoader(),textures=atlasURLs.map(url=>{
  const texture=loader.load(url);texture.colorSpace=T.SRGBColorSpace;
  return texture;
 });
 const material=new T.MeshBasicMaterial({map:textures[0],alphaTest:.39,side:T.DoubleSide,fog:true});
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 treeCenter;\nattribute vec2 treeSize;\nattribute float treeVariant;\n'+shader.vertexShader
   .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(vMapUv+vec2(mod(treeVariant,4.),2.-floor(treeVariant/4.)))/vec2(4.,3.);')
   .replace('#include <begin_vertex>',`vec2 delta=cameraPosition.xz-treeCenter.xz;
    vec2 right=vec2(delta.y,-delta.x)/max(0.00001,length(delta));
    vec3 transformed=treeCenter+vec3(right.x*position.x*treeSize.x,position.y*treeSize.y,right.y*position.x*treeSize.x);`);
 };
 const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;scene.add(mesh);
 return {season(winter){material.map=textures[+!!winter]}};
}
