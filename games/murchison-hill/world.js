import {runningTrack} from './running-track.js';
import {createCloseTree} from './close-tree.js';
import {canopyThings,drewsPoint} from './canopy.js';
import {createGroundCover} from './ground-cover.js';
import {addSchoolDetails} from './school-detail.js';
import * as T from './three.module.min.js';
import {fieldProps,schoolBuildings,schoolPanels} from './scenery.js';
import {addCanopy} from './canopy.js';
import {addPhotoSky,groundShader} from './ground-detail.js';
import {facadeImage,facadeVariant} from './facades.js';
const clamp=T.MathUtils.clamp;
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const rand=rng(391);
export function createHill(world,data,photo,places,assets){
 const {nx,nz,width,depth,h,bounds}=data,floor=assets.region.floor;
 function mapPt([lon,lat]){return [((lon-bounds[0])/(bounds[2]-bounds[0])-.5)*width,(.5-(lat-bounds[1])/(bounds[3]-bounds[1]))*depth]}
 const snow={value:0},clock={value:0},pos=[],uv=[],idx=[];
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   pos.push((i/(nx-1)-.5)*width,h[i+j*nx]-data.finishElevation,(j/(nz-1)-.5)*depth);uv.push(i/(nx-1),1-j/(nz-1));
   if(i<nx-1&&j<nz-1){let k=i+j*nx;idx.push(k,k+nx,k+1,k+1,k+nx,k+nx+1)}
 }
 function geometry(p,uvs,indices,colors){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(uvs)g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));if(indices)g.setIndex(indices);g.computeVertexNormals();return g}
 const groundMat=new T.MeshBasicMaterial({map:photo});
 groundMat.onBeforeCompile=shader=>groundShader(shader,assets.turf,snow);
 world.add(new T.Mesh(geometry(pos,uv,idx),groundMat));
 // Buildings retain their surveyed footprint; aerial texture supplies roof colors.
 let walls=[],wc=[],roof=[],ruv=[];const sides=Array.from({length:4},()=>({positions:[],uv:[]}));
 const wallPalette=['#ad9680','#bdab92','#9a8876','#b6ad9c','#b79678'];
 for(const b of schoolBuildings(places.buildings||[])){
   if(b.facade==='cistern')continue;
   let ring=b.ring.map(mapPt);if(ring.length<3)continue;if(Math.hypot(ring[0][0]-ring.at(-1)[0],ring[0][1]-ring.at(-1)[1])<.1)ring.pop();
   if(!ring.length||Math.abs(ring[0][0])>width*.52||Math.abs(ring[0][1])>depth*.52)continue;
   let base=Math.min(...ring.map(p=>floor(...p))),high=base+clamp(b.height||5,2.4,35);
   const holes=(b.holes||[]).map(h=>h.map(mapPt)).filter(h=>h.length>=3);
   for(let h of holes)if(h.length>3&&Math.hypot(h[0][0]-h.at(-1)[0],h[0][1]-h.at(-1)[1])<.1)h.pop();
   let all=[...ring,...holes.flat()],faces=T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),holes.map(r=>r.map(p=>new T.Vector2(...p))));
   const measured=assets.surface.roofFor(b);
   if(measured){
    for(const tri of measured.triangles)for(const i of tri){
     let [x,y,z]=measured.vertices[i];roof.push(x,y+assets.datumOffset,z);ruv.push(x/width+.5,.5-z/depth);
    }
    high=measured.eave+assets.datumOffset;
   }else for(let f of faces)for(let i of f){let [x,z]=all[i];roof.push(x,high,z);ruv.push(x/width+.5,.5-z/depth)}
   addSchoolDetails(world,b.facade,ring,base,high);
   let color=new T.Color(b.facade==='upperSchool'?'#bc8468':b.facade?'#ac7d65':wallPalette[Math.floor(rand()*wallPalette.length)]);
   const side=sides[facadeVariant(...ring[0])];
   function wall(x,z,X,Z,y1,y2){
    const lo=base-1,len=Math.hypot(X-x,Z-z);
    for(const [xx,y,zz,u] of [[x,lo,z,0],[x,y1,z,0],[X,y2,Z,len],[x,lo,z,0],[X,y2,Z,len],[X,lo,Z,len]]){
     if(b.facade){walls.push(xx,y,zz);let shade=y===lo?.76:1;wc.push(color.r*shade,color.g*shade,color.b*shade)}
     else {side.positions.push(xx,y,zz);side.uv.push(u/13.2,(y-base)/Math.max(3.4,(high-base)/Math.max(1,Math.round((high-base)/3.9))))}
    }
   }
   if(measured){
    for(const [a,j] of measured.edges){const [x,y,z]=measured.vertices[a],[X,Y,Z]=measured.vertices[j];wall(x,z,X,Z,y+assets.datumOffset,Y+assets.datumOffset)}
   }
   for(let j=0;j<ring.length;j++){let [x,z]=ring[j],[X,Z]=ring[(j+1)%ring.length],len=Math.hypot(X-x,Z-z);
    if(!measured)wall(x,z,X,Z,high,high);
    if(b.facade&&b.facade!=='school'&&b.facade!=='upperSchool'&&len>3){
     // Offset panels towards the exterior of this survey ring to avoid z fighting.
     const area=ring.reduce((a,p,i)=>{let q=ring[(i+1)%ring.length];return a+p[0]*q[1]-q[0]*p[1]},0);
     const sign=area>0?1:-1,ox=(Z-z)/len*.035*sign,oz=(x-X)/len*.035*sign;
     for(const pane of schoolPanels(b.facade,len,high-base)){
      const point=(u,h)=>[x+(X-x)*u+ox,base+h,z+(Z-z)*u+oz];
      const clr=new T.Color(pane.color);
      for(let [u,h] of [[pane.u,pane.y],[pane.u,pane.Y],[pane.v,pane.Y],[pane.u,pane.y],[pane.v,pane.Y],[pane.v,pane.y]]){walls.push(...point(u,h));wc.push(clr.r,clr.g,clr.b)}
     }
    }
   }
 }
 world.add(new T.Mesh(geometry(walls,null,null,wc),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 sides.forEach((side,i)=>{
  if(!side.positions.length)return;
  const tex=new T.CanvasTexture(facadeImage(i));tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;
  world.add(new T.Mesh(geometry(side.positions,side.uv,null),new T.MeshLambertMaterial({map:tex,side:T.DoubleSide})));
 });
 let roofMat=new T.MeshBasicMaterial({map:photo,side:T.DoubleSide});world.add(new T.Mesh(geometry(roof,ruv),roofMat));
 // Field hardware shares one geometry draw call. Small round posts get
 // six-sided tubes while the aluminum benches use flat, folded sheet faces.
 const hardware=[],hardwareColors=[];
 function addTri(a,b,c,tint){hardware.push(...a,...b,...c);for(let j=0;j<3;j++)hardwareColors.push(tint.r,tint.g,tint.b)}
 for(const obj of fieldProps(floor)){
  for(const panel of obj.panels){
   const tint=new T.Color(panel.color),p=panel.points;
   for(let j=1;j<p.length-1;j++)addTri(p[0],p[j],p[j+1],tint);
  }
  for(const line of obj.lines){
   const a=new T.Vector3(...line.a),b=new T.Vector3(...line.b),axis=b.clone().sub(a).normalize();
   const ortho=new T.Vector3().crossVectors(axis,Math.abs(axis.y)<.85?new T.Vector3(0,1,0):new T.Vector3(0,0,1)).normalize().multiplyScalar(line.r);
   const v=new T.Vector3().crossVectors(axis,ortho),tint=new T.Color(line.color);
   const ring=(p,u)=>p.clone().addScaledVector(ortho,Math.cos(u)).addScaledVector(v,Math.sin(u)).toArray();
   for(let j=0;j<6;j++){const u=j*Math.PI/3,w=(j+1)*Math.PI/3;const a1=ring(a,u),b1=ring(b,u),a2=ring(a,w),b2=ring(b,w);addTri(a1,b1,b2,tint);addTri(a1,b2,a2,tint)}
  }
 }
 world.add(new T.Mesh(geometry(hardware,null,null,hardwareColors),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 const oval=runningTrack(world,floor);
 const foliage=addCanopy(world,floor,assets.surface);
 const paving=assets.hardscape.addTo(world);
 const cover=createGroundCover({scene:world,floor,blocks:assets.hardscape.surfaceAt});
 const tree=createCloseTree({scene:world,floor,tree:canopyThings(floor,assets.surface,[drewsPoint])[0]});
 const sky=addPhotoSky(T,world,assets.sky,snow);
 let snowPts=new T.BufferGeometry(),sp=new Float32Array(400*3);for(let i=0;i<sp.length;i+=3){sp[i]=(rand()-.5)*42;sp[i+1]=rand()*24-6;sp[i+2]=(rand()-.5)*42}snowPts.setAttribute('position',new T.BufferAttribute(sp,3));
 let flakes=new T.Points(snowPts,new T.PointsMaterial({color:0xf9fcff,size:.065,sizeAttenuation:true,transparent:true,opacity:.9}));flakes.frustumCulled=false;world.add(flakes);
 return {floor,season(winter){snow.value=+winter;oval.season(winter);paving.season(winter);tree.season(winter);foliage.season(winter);assets.district.season(winter);flakes.visible=winter;world.fog.color.set(winter?0xcad8dc:0xb7c9d9)},step(dt,cam){clock.value+=dt;cover.update(cam.x,cam.z,!!snow.value,cam.y);sky.position.copy(cam);if(flakes.visible){flakes.position.copy(cam);for(let i=0;i<sp.length;i+=3){sp[i+1]-=dt*(1.1+(i%8)*.19);sp[i]+=dt*.28;if(sp[i+1]<-6)sp[i+1]=18;if(sp[i]>21)sp[i]=-21}snowPts.attributes.position.needsUpdate=true}}}
}
