import {runningTrack} from './running-track.js';
import {createCloseTree} from './close-tree.js';
import {canopyThings,drewsPoint,isDrewsTree} from './canopy.js';
import {createGroundCover} from './ground-cover.js';
import {drawSchoolWall} from './school-detail.js';
import * as T from './three.module.min.js';
import {drawFieldProp,fieldProps,schoolBuildings,schoolPanels} from './scenery.js';
import {nearbyCanopy,loadCanopyImages,drawCanopy} from './canopy.js';
import {roofFaceColors} from './geo/surface.js';
import {facadeImage,facadeVariant} from './facades.js';
const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
const rgb=(r,g,b)=>0xff000000|((b&255)<<16)|((g&255)<<8)|(r&255);
export function makeAtlasImage(mode){const img=new Image();img.src='sprites/'+mode+'.png';return img}
export function createCanvasHill(view,t,img,places,assets){
 const ctx=view.getContext('2d',{alpha:false}), screen=document.createElement('canvas'), paint=screen.getContext('2d',{alpha:false});
 const src=document.createElement('canvas'),N=1024,size=t.width;src.width=src.height=N;let c=src.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0,N,N);
 let rgba=c.getImageData(0,0,N,N).data;
 const worldI=(n)=>(n/size+.5)*(N-1), worldP=n=>(n/(N-1)-.5)*size;
 const heights=new Float32Array(N*N),summer=new Uint32Array(N*N),winter=new Uint32Array(N*N);
 const pts=(lon,lat)=>[((lon-t.bounds[0])/(t.bounds[2]-t.bounds[0])-.5)*size,(.5-(lat-t.bounds[1])/(t.bounds[3]-t.bounds[1]))*size];
 const floor=assets.region.floor,outerSize=assets.region.width,outerN=1250;
 function samplePixels(source,w,h){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(source,0,0,w,h);return c.getImageData(0,0,w,h).data}
 const outerRGBA=samplePixels(assets.regionImage,outerN,outerN);
 const outerH=new Float32Array(outerN*outerN);
 for(let z=0;z<outerN;z++)for(let x=0;x<outerN;x++)outerH[z*outerN+x]=floor((x/(outerN-1)-.5)*outerSize,(z/(outerN-1)-.5)*outerSize);
 const turf=samplePixels(assets.turf.image,256,256),closeN=2048,closeColor=samplePixels(img,closeN,closeN);
 const skyW=1536,skyH=384,skyRGB=samplePixels(assets.sky.image,skyW,skyH);
 for(let iz=0,i=0;iz<N;iz++)for(let ix=0;ix<N;ix++,i++){
  heights[i]=floor(worldP(ix),worldP(iz));let k=i*4,r=rgba[k],g=rgba[k+1],b=rgba[k+2],grass=g>r*.96&&g>b*1.12;
  let gr=0;let noise=((Math.imul(i,198491317)^Math.imul(ix,65497))>>>24)/255;
  summer[i]=rgb(r*(1-gr)+133*gr+noise*4,g*(1-gr)+153*gr+noise*5,b*(1-gr)+66*gr);
  let w=.18+(grass?.62:.42)+(r+g+b)/2200+noise*.045;const track=r>g*1.18&&r>b*1.15?(1+Math.sin(ix*.053+Math.cos(iz*.074)*1.5))*.16+.17:0;
  winter[i]=rgb((110+120*w)*(1-track)+r*track,(134+105*w)*(1-track)+g*track,(149+92*w)*(1-track)+b*track)
 }
 const things=[];let seed=424242;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const thingCells=new Map(),cellWidth=100,schoolEdges=[];
 function put(o){const key=Math.floor(o.x/cellWidth)+','+Math.floor(o.z/cellWidth);if(!thingCells.has(key))thingCells.set(key,[]);thingCells.get(key).push(o)}
 function makeHouse(b,isOuter){
  if(b.facade==='cistern')return;
  const ring=isOuter?b.ring:b.ring.map(p=>pts(...p));if(ring.length<3)return;
  const y=Math.min(...ring.map(p=>floor(...p))),x=ring.reduce((v,p)=>v+p[0],0)/ring.length,z=ring.reduce((v,p)=>v+p[1],0)/ring.length;
  const w=isOuter?outerN:N,span=isOuter?outerSize:size,data=isOuter?outerRGBA:rgba;
  const sample=(x,z)=>{let ix=limit(Math.floor((x/span+.5)*w),0,w-1),iz=limit(Math.floor((z/span+.5)*w),0,w-1),k=4*(iz*w+ix);return [data[k],data[k+1],data[k+2]]};
  const measured=isOuter?null:assets.surface.roofFor(b),roof=sample(x,z),eave=isOuter?assets.districtRoofs.eaveFor(b):measured?.eave;
  const house={type:'house',winding:Math.sign(ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1]},0))||1,facade:b.facade,x,z,y,ring,ht:eave!=null?eave+assets.datumOffset-y:b.height,roof,measured,measuredId:isOuter&&eave!=null?b.id:null,isOuter,sample,variant:facadeVariant(...ring[0])};
  house.school=['school','upperSchool'].includes(b.facade);
  put(house);
  if(house.school)for(let j=1;j<ring.length;j++){
   const a=ring[j-1],b=ring[j],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(length>.1){const face={type:'schoolwall',house,a,b,length,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,y,ht:house.ht};put(face);schoolEdges.push(face)}
  }
 }
 for(const b of schoolBuildings(places.buildings))makeHouse(b,false);
 for(const b of assets.region.buildings)makeHouse(b,true);
 for(const p of fieldProps(floor))put(p);
 const treeImages=loadCanopyImages();
 const oval=runningTrack(null,floor);
 const cover=createGroundCover({floor,blocks:assets.hardscape.surfaceAt});
 const tree=createCloseTree({floor,tree:canopyThings(floor,assets.surface,[drewsPoint])[0]});
 let frozen=false,W=1,H=1,image,pix,depthBuffer,terrainDepth;
 const temp=new T.Vector3(),dir=new T.Vector3();let activeCamera;
 function project(x,y,z){temp.set(x,y,z).project(activeCamera);return {x:(temp.x*.5+.5)*W,y:(.5-temp.y*.5)*H,ok:temp.z>-1&&temp.z<1,depth:temp.z}}
 function poly(points,fill,stroke,width=1){if(points.some(p=>!p.ok))return;ctx.beginPath();points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](p.x,p.y));if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
 const atlas={};for(let k of ['bike','lid','cardboard','glider'])atlas[k]=makeAtlasImage(k);
 function render(camera,run,rider,mode,phase,age,crew,excursion,tracks,pace,paper,fieldActivity){
  W=Math.round(view.clientWidth);H=Math.round(view.clientHeight);if(!W||!H)return;
  if(view.width!==W||view.height!==H||!image){view.width=W;view.height=H;let f=Math.min(1,590/W,430/H);screen.width=Math.ceil(W*f);screen.height=Math.ceil(H*f);image=paint.createImageData(screen.width,screen.height);pix=new Uint32Array(image.data.buffer);depthBuffer=new Int16Array(screen.width);terrainDepth=new Float32Array(screen.width*screen.height)}
  activeCamera=camera;camera.updateMatrixWorld();camera.getWorldDirection(dir);const flat=Math.hypot(dir.x,dir.z),fx=dir.x/flat,fz=dir.z/flat,rx=-fz,rz=fx;
  const w=screen.width,h=screen.height,cy=camera.position.y,cx=camera.position.x,cz=camera.position.z,foc=h/(2*Math.tan(camera.fov*Math.PI/360)),tan=(w*.5)/foc,horizon=h*.5+dir.y/flat*foc;
  const bank=frozen?winter:summer,now=age*.006;
  const lon=Math.atan2(fx,fz),skyX=new Int32Array(w);
  for(let x=0;x<w;x++){
   const angle=lon-Math.atan((2*x/w-1)*tan);
   skyX[x]=((Math.floor((angle/(Math.PI*2)+.5)*skyW)%skyW)+skyW)%skyW;
  }
  for(let y=0;y<h;y++){
   const el=Math.atan((horizon-y)/foc),sy=limit(Math.floor((1-el/(Math.PI*.5))*skyH),0,skyH-1);
   for(let x=0;x<w;x++){
    const k=(sy*skyW+skyX[x])*4,r=skyRGB[k],g=skyRGB[k+1],b=skyRGB[k+2],l=.3*r+.59*g+.11*b;
    pix[y*w+x]=frozen?rgb(l*.65+180*.35,l*.65+191*.35,l*.65+201*.35):rgb(r,g,b);
   }
  }
  terrainDepth.fill(Infinity);depthBuffer.fill(h);for(let d=.75;d<2400;d+=.15+d*.014){
   let wx=cx+fx*d-rx*tan*d,wz=cz+fz*d-rz*tan*d,stepX=rx*(2*tan*d)/w,stepZ=rz*(2*tan*d)/w,mist=limit((d-120)/3100,0,.61);
   for(let col=0;col<w;col++,wx+=stepX,wz+=stepZ){
    if(depthBuffer[col]===0)continue;
    const inner=Math.abs(wx)<size*.5&&Math.abs(wz)<size*.5;
    const n=inner?N:outerN,scale=(n-1)/(inner?size:outerSize),u0=wx*scale+(n-1)*.5,v0=wz*scale+(n-1)*.5;
    if(u0<0||v0<0||u0>=n-1||v0>=n-1)continue;
    let a=u0|0,b=v0|0,i=b*n+a,hmap=inner?heights:outerH,fy=hmap[i];
    if(d<140){let u=u0-a,v=v0-b;fy=(fy*(1-u)+hmap[i+1]*u)*(1-v)+(hmap[i+n]*(1-u)+hmap[i+n+1]*u)*v}
    let rel=fy-cy,dep=d*flat+rel*dir.y;if(dep<=0)continue;
    let top=Math.max(0,(h*.5-foc*(rel*flat-d*dir.y)/dep)|0),end=depthBuffer[col];if(top>=end)continue;
    let color=inner?bank[i]:0, r=color&255,g=color>>>8&255,bl=color>>>16&255;
    if(!inner){let k=i*4;r=outerRGBA[k];g=outerRGBA[k+1];bl=outerRGBA[k+2];if(frozen){let l=(r+g+bl)/3;r=124+l*.43;g=140+l*.41;bl=146+l*.40}}
    color=rgb(limit(r+(183-r)*mist,0,255),limit(g+(201-g)*mist,0,255),limit(bl+(217-bl)*mist,0,255));
    if(inner&&!frozen&&d<260){
     // Reproject each exposed pixel onto the sampled surface, including camera pitch.
     // This keeps the near texture continuous between depth samples on the steep bank.
     const right=(col+.5-w*.5)/foc;
     for(let row=top;row<end;row++){
      const v=(h*.5-row-.5)/foc,rayY=dir.y+v*flat,zDepth=rel/rayY;
      const forward=zDepth*(flat-v*dir.y),lateral=zDepth*right;
      const px=(cx+fx*forward+rx*lateral)/size+.5,pz=(cz+fz*forward+rz*lateral)/size+.5;
      if(px<=0||pz<=0||px>=.999||pz>=.999||zDepth<=0||Math.abs(forward-d)>5+d*.17){pix[row*w+col]=color;continue}
      const ax=px*(closeN-1),az=pz*(closeN-1),ix=ax|0,iz=az|0,k=4*(iz*closeN+ix),dx=ax-ix,dz=az-iz,step=closeN*4;
      const wa=(1-dx)*(1-dz),wb=dx*(1-dz),wc=(1-dx)*dz,wd=dx*dz;
      r=closeColor[k]*wa+closeColor[k+4]*wb+closeColor[k+step]*wc+closeColor[k+step+4]*wd;
      g=closeColor[k+1]*wa+closeColor[k+5]*wb+closeColor[k+step+1]*wc+closeColor[k+step+5]*wd;
      bl=closeColor[k+2]*wa+closeColor[k+6]*wb+closeColor[k+step+2]*wc+closeColor[k+step+6]*wd;
      let light=1;
      if(d<30&&g>r*.89&&g>bl*1.06){const n=((Math.floor(pz*size*90)&255)*256+(Math.floor(px*size*90)&255))*4;light+=(turf[n]-128)*.0034*(1-d/30)}
      pix[row*w+col]=rgb(limit(r*light+(183-r)*mist,0,255),limit(g*light+(201-g)*mist,0,255),limit(bl*light+(217-bl)*mist,0,255));
     }
    }else for(let j=top*w+col,k=end*w+col;j<k;j+=w)pix[j]=color;
    for(let row=top;row<end;row++)terrainDepth[row*w+col]=d;
    depthBuffer[col]=top;
   }
  }
  paint.putImageData(image,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(screen,0,0,W,H);
  function obscured(x,y,z){
   const dx=x-cx,dz=z-cz,dy=y-cy,range=Math.hypot(dx,dz);
   for(let dist=3;dist<range-2;dist+=2+dist*.13){
    const u=dist/range,ix=worldI(cx+dx*u)|0,iz=worldI(cz+dz*u)|0;
    if(ix>=0&&iz>=0&&ix<N&&iz<N&&heights[iz*N+ix]>cy+dy*u+.16)return true;
   }return false
  }
  assets.hardscape.draw(ctx,project,camera,frozen,obscured);
  oval.draw(ctx,project,camera,frozen);
  cover.draw(ctx,project,camera,frozen);
  tracks.draw(ctx,project,camera);
  const nearby=[],range=620;
  for(let a=Math.floor((cx-range)/cellWidth);a<=Math.floor((cx+range)/cellWidth);a++)for(let b=Math.floor((cz-range)/cellWidth);b<=Math.floor((cz+range)/cellWidth);b++){
   const dx=(a+.5)*cellWidth-cx,dz=(b+.5)*cellWidth-cz,dep=dx*fx+dz*fz;
   if(dep< -105||dep>range+75||Math.abs(dx*rx+dz*rz)>Math.max(dep,0)*tan+150)continue;
   const objects=thingCells.get(a+','+b);if(objects)nearby.push(...objects);
  }
  if(fieldActivity)nearby.push(...fieldActivity.objects);
  nearby.push(...nearbyCanopy(floor,cx,cz,range,fx,fz,tan,assets.surface));
  const visible=nearby.map(o=>[o,(o.x-cx)*fx+(o.z-cz)*fz]).filter(e=>(e[1]>1||e[0].type==='schoolwall'||e[0].school)&&e[1]<range).sort((a,b)=>b[1]-a[1]);
  // An angled wing can cross a sightline well before its midpoint.
  // Clip far trunks against the roof height at the actual wall intersection.
  const bySchool=Math.hypot(cx+50,cz-100)<135&&cy<42;
  function roofLine(tree){
   if(!bySchool)return -Infinity;
   let cutoff=-Infinity;const dx=tree.x-cx,dz=tree.z-cz;
   for(const {a,b,y,ht} of schoolEdges){
    if((a[0]<Math.min(cx,tree.x)&&b[0]<Math.min(cx,tree.x))||(a[0]>Math.max(cx,tree.x)&&b[0]>Math.max(cx,tree.x))||
      (a[1]<Math.min(cz,tree.z)&&b[1]<Math.min(cz,tree.z))||(a[1]>Math.max(cz,tree.z)&&b[1]>Math.max(cz,tree.z)))continue;
    const ex=b[0]-a[0],ez=b[1]-a[1],det=dx*ez-dz*ex;if(Math.abs(det)<.001)continue;
    const ax=a[0]-cx,az=a[1]-cz,t=(ax*ez-az*ex)/det,u=(ax*dz-az*dx)/det;
    if(t>.001&&t<.995&&u>=0&&u<=1)cutoff=Math.max(cutoff,cy+(y+ht-cy)/t);
   }
   return cutoff;
  }
  // A distant building can project across the nearer slope. Clip its lower
  // silhouette where this frame's ground samples first pass in front of it.
  function clipBuilding(o,depth){
   const rx=Math.max(2,o.radius??(o.radius=Math.max(...o.ring.map(([x,z])=>Math.hypot(x-o.x,z-o.z)))));
   const near=depth-rx-2;if(near<8)return false;
   const center=project(o.x,o.y,o.z),width=foc*(rx+2)/near;
   const left=Math.max(0,Math.floor(center.x*w/W-width)-2),right=Math.min(w-1,Math.ceil(center.x*w/W+width)+2);
   if(!center.ok||right<=left)return false;
   ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W,H);
   for(let col=right;col>=left;col-=3){
    let low=0,high=h;
    while(low<high){const mid=(low+high)>>1;if(terrainDepth[mid*w+col]>=near)low=mid+1;else high=mid}
    ctx.lineTo(col*W/w,low*H/h);
   }
   ctx.lineTo(0,H);ctx.closePath();ctx.clip();return true;
  }
  for(let [o,dep] of visible){
   if(o.type==='schoolwall'){
    const {house,a,b,length}=o,dx=b[0]-a[0],dz=b[1]-a[1];
    if(((cx-a[0])*dz-(cz-a[1])*dx)*house.winding<=0)continue;
    const top=o.y+o.ht,pt=(u,y)=>project(a[0]+dx*u,y,a[1]+dz*u);
    if(!drawSchoolWall(ctx,project,house.facade,a,b,o.y,top,house.winding,cx,cz)){
     poly([pt(0,o.y-.6),pt(1,o.y-.6),pt(1,top),pt(0,top)],house.facade==='school'?'#a77b64':'#b08169');
     for(const win of schoolPanels(house.facade,length,o.ht))poly([pt(win.u,o.y+win.y),pt(win.v,o.y+win.y),pt(win.v,o.y+win.Y),pt(win.u,o.y+win.Y)],win.color);
    }
    continue;
   }
   if(o.school&&cy<o.y+o.ht-.3)continue;
   let p=project(o.x,o.y,o.z);if(o.facade!=='school'&&o.facade!=='upperSchool'&&(obscured(o.x,o.y+o.ht,o.z)||!p.ok||p.x<-W*.25||p.x>W*1.25))continue;
   if(o.type==='athlete'||o.type==='fieldBall'||o.type==='chipPin'){fieldActivity.draw(ctx,project,camera,o);continue}
   if(o.type==='landmark'){let top=project(o.x,o.y+1,o.z);drawFieldProp(ctx,project,o,Math.abs(p.y-top.y));continue}
   if(o.type==='tree'){const cutoff=roofLine(o);if(cutoff>=o.y+o.ht)continue;
    if(isDrewsTree(o.x,o.z)&&dep<70){tree.draw(ctx,project,camera);continue}let top=project(o.x,o.y+o.ht,o.z),pR=project(o.x+o.r*rx,o.y,o.z+o.r*rz),ww=Math.abs(pR.x-p.x)*2,hh=p.y-top.y;if(ww<1||hh<1)continue;const clip=cutoff>o.y;if(clip){ctx.save();const rim=project(o.x,cutoff,o.z);ctx.beginPath();ctx.rect(0,0,W,Math.max(0,rim.y));ctx.clip()}
    ctx.globalAlpha=limit(1-(dep-230)/2200,.82,1);drawCanopy(ctx,treeImages,o.var,frozen,p.x,p.y,ww,hh);ctx.globalAlpha=1;if(clip)ctx.restore();
   }else{
    const clipped=clipBuilding(o,dep);
    const top=o.y+o.ht,facades=[];for(let j=1;!o.school&&j<o.ring.length;j++){let [x,z]=o.ring[j-1],[X,Z]=o.ring[j],dx=X-x,dz=Z-z,ll=Math.hypot(dx,dz);if(ll<.1)continue;
     let dep=((x+X)*.5-cx)*fx+((z+Z)*.5-cz)*fz,k=(.5+.5*(Math.abs(dx)*.3+dz*.7)/ll);
     facades.push({dep,a:[x,z],b:[X,Z],k,ll})}
    for(let f of facades.sort((a,b)=>b.dep-a.dep)){let [x,z]=f.a,[X,Z]=f.b,pt=(u,y)=>project(x+(X-x)*u,y,z+(Z-z)*u);
     let shade=f.k*22-15,palette=o.facade==='upperSchool'?[177,126,102]:o.facade?[156,116,96]:[166,152,130];poly([pt(0,o.y-.6),pt(1,o.y-.6),pt(1,top),pt(0,top)],'rgb('+palette.map(v=>Math.round(v+shade))+')');
     if(o.facade){for(const panel of schoolPanels(o.facade,f.ll,o.ht))poly([pt(panel.u,o.y+panel.y),pt(panel.v,o.y+panel.y),pt(panel.v,o.y+panel.Y),pt(panel.u,o.y+panel.Y)],panel.color);continue}
     if(f.ll>3&&dep<125){
      const repeats=Math.min(12,Math.max(1,Math.round(f.ll/13))),rows=Math.min(4,Math.max(1,Math.round(o.ht/3.9)));
      for(let row=0;row<rows;row++)for(let j=0;j<repeats;j++){
       const left=j/repeats,right=(j+1)/repeats,hi=top-row*o.ht/rows,lo=hi-o.ht/rows;
       const a=pt(left,hi),b=pt(right,hi),c=pt(left,lo),d=pt(right,lo);
       if(!a.ok||!b.ok||!c.ok||!d.ok||Math.abs(b.x-a.x)<2)continue;
       ctx.save();ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(d.x,d.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.clip();
       ctx.transform((b.x-a.x)/256,(b.y-a.y)/256,(c.x-a.x)/128,(c.y-a.y)/128,a.x,a.y);ctx.drawImage(facadeImage(o.variant),0,0);ctx.restore()
      }
     }
    }
    const ortho=o.isOuter?assets.regionImage:img,span=o.isOuter?outerSize:size;
    const textured=(corners,triple)=>{
     if(corners.some(v=>!v.ok))return;
     const [a,b,c]=triple,pa=project(...a),pb=project(...b),pc=project(...c);
     const bx=b[0]-a[0],bz=b[2]-a[2],cx1=c[0]-a[0],cz1=c[2]-a[2],det=bx*cz1-bz*cx1;if(Math.abs(det)<.01)return;
     const X=((pb.x-pa.x)*cz1-(pc.x-pa.x)*bz)/det,Y=((pb.y-pa.y)*cz1-(pc.y-pa.y)*bz)/det;
     const Z=((pc.x-pa.x)*bx-(pb.x-pa.x)*cx1)/det,Q=((pc.y-pa.y)*bx-(pb.y-pa.y)*cx1)/det;
     ctx.save();ctx.beginPath();corners.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();
     const px=span/ortho.width,tx=pa.x-X*(a[0]+span/2)-Z*(a[2]+span/2),ty=pa.y-Y*(a[0]+span/2)-Q*(a[2]+span/2);
     ctx.setTransform(X*px,Y*px,Z*px,Q*px,tx,ty);ctx.drawImage(ortho,0,0);ctx.restore();
    };
    if(dep<265&&o.measuredId!=null&&!o.measured)o.measured=assets.districtRoofs.roofFor({id:o.measuredId});
    if(o.measured&&dep<265){
     const m=o.measured,verts=m.vertices.map(([x,y,z])=>[x,y+assets.datumOffset,z]),screen=verts.map(p=>project(...p));
     if(!o.faceColors)o.faceColors=roofFaceColors(m,o.sample);
     for(let i=0;i<m.triangles.length;i++){const tri=m.triangles[i],corners=tri.map(v=>screen[v]);
      if(dep<43)textured(corners,tri.map(i=>verts[i]));else poly(corners,o.faceColors[i]);
     }
    }else{
     const corners=o.ring.map(([x,z])=>project(x,top,z));
     if(dep>130)poly(corners,'rgb('+o.roof.join(',')+')');else textured(corners,[[o.x,top,o.z],[o.x+3,top,o.z],[o.x,top,o.z+3]]);
    }
    if(clipped)ctx.restore();
   }
  }
  if(run.showFlags)for(let g of [...run.gates,{s:run.length,l:0,w:14,finish:true}].reverse()){
   const mid=run.coords(g.s,g.l);if(obscured(mid.x,floor(mid.x,mid.z)+(g.air||0)+(g.finish?4:2.5),mid.z))continue;
   let at=(l,up)=>{let p=run.coords(g.s,l);return project(p.x,floor(p.x,p.z)+up,p.z)};
   if(mode==='glider'&&!g.finish){let ctr=run.coords(g.s,g.l),bY=floor(ctr.x,ctr.z)+g.air,pts=[];for(let j=0;j<=50;j++){let a=j*Math.PI/25,p=run.coords(g.s,g.l+g.w*Math.cos(a));pts.push(project(p.x,bY+3.4*Math.sin(a),p.z))}poly(pts,null,g.status===1?'#74c598':g.status===-1?'#937868':'#f88732',Math.max(2,W/(g.s-run.s+14)*.14));continue}
   for(let s of [-1,1]){let l=g.l+s*g.w,y=g.finish?4:2.5;poly([at(l,0),at(l,y)],null,'#5a5841',Math.max(1.2,W/(g.s-run.s+12)*.07));if(!g.finish)poly([at(l,2.5),at(l+s*1.3,2.3),at(l,1.8)],g.status===1?'#74c598':g.status===-1?'#937868':'#fe7432')}
   if(g.finish){let a=at(-g.w,4),b=at(g.w,4),c=at(g.w,3.0),d=at(-g.w,3.0);poly([a,b,c,d],'#f6d99a');if(a.ok&&b.ok&&b.x>a.x){ctx.textAlign='center';ctx.font='900 '+Math.max(8,Math.abs(d.y-a.y)*.72)+'px sans-serif';ctx.fillStyle='#264532';ctx.fillText('FIELD FINISH',(a.x+b.x)/2,(d.y+c.y)/2-1)}}
  }
  for(const friend of crew){
    if(!friend.image||Math.hypot(friend.x-cx,friend.z-cz)>100||obscured(friend.x,friend.y+friend.height,friend.z))continue;
    const foot=project(friend.x,friend.y,friend.z),head=project(friend.x,friend.y+friend.height,friend.z);
    if(!foot.ok||!head.ok)continue;
    const height=foot.y-head.y,width=height*160/198;
    ctx.fillStyle='rgba(39,43,28,.23)';ctx.beginPath();ctx.ellipse(foot.x,foot.y,width*.15,height*.023,0,0,Math.PI*2);ctx.fill();
    ctx.drawImage(friend.image,foot.x-width*.5,foot.y-height*180/198,width,height)
  }
  pace?.draw(ctx,project,camera);
  excursion.draw(ctx,project,camera);
  const v=rider.group.position,pt=project(v.x,v.y,v.z),p1=project(v.x,v.y+1,v.z),scale=Math.hypot(pt.x-p1.x,pt.y-p1.y);
  const shadow=project(v.x,floor(v.x,v.z)+.05,v.z);if(shadow.ok&&rider.group.visible){ctx.fillStyle='rgba(36,42,27,.23)';ctx.beginPath();ctx.ellipse(shadow.x,shadow.y,scale*(mode==='glider'?1.8:.62),scale*.18,0,0,Math.PI*2);ctx.fill()}
  let im=atlas[mode];if(rider.group.visible&&pt.ok&&im.complete&&im.naturalWidth){const cellW=im.naturalWidth/4,cellH=im.naturalHeight/2;
   let col=run.roll<-.27?0:run.roll>.27?2:1,row=(mode==='bike'&&phase==='play'?Math.floor(age*7)%2:0);
   const [ppm,oy]=({bike:[124.38,226.61],cardboard:[236.63,204.60],lid:[234.97,231.32],glider:[43.68,241.68]})[mode],k=scale/ppm,fullW=384*k,fullH=256*k;
   ctx.save();ctx.translate(pt.x,pt.y);if(mode==='glider')ctx.rotate(run.roll*.25);ctx.drawImage(im,col*cellW,row*cellH,cellW,cellH,-192*k,-oy*k,fullW,fullH);ctx.restore()}
  paper?.draw(ctx,project,camera);
  if(frozen){ctx.fillStyle='#fffffff0';for(let i=0;i<90;i++){let x=((i*.75487+(age*.02)*(1+i%3))%1)*W,y=((i*.61803+age*(.05+.003*(i%13)))%1)*H;ctx.fillRect(x,y,1.5+(i%2),1.5+(i%2))}}
 }
 return {floor,season(w){frozen=w;tree.season(w)},step(){},render,atlas};
}
