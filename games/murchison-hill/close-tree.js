import * as T from './three.module.min.js';

const asset=name=>new URL('./geo/close-tree-'+name,import.meta.url).href;
const TAU=2*Math.PI;
const vector=(x,y,z)=>new T.Vector3(x,y,z);
let patches;
function patchImages(){
 if(!patches)patches=['summer','winter'].map(season=>{const image=new Image();image.src=asset('sprigs-'+season+'.webp');return image});
 return patches;
}

// A spreading fork and asymmetric leaders follow the silhouette in the two
// supplied gameplay views. Dimensions come from the selected canopy record.
function buildTree(tree,floor){
 const radius=tree.r,height=tree.ht,origin=vector(tree.x,floor(tree.x,tree.z),tree.z);
 let seed=0x11ae4369;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const between=(a,b)=>a+(b-a)*rand();
 const branches=[],leaves=[],roots=[];
 const node=(x,y,z,r)=>({p:vector(x,y,z),r});
 const polar=(angle,length,y,r)=>node(Math.cos(angle)*length,y,Math.sin(angle)*length,r);
 const rootSize=Math.min(height*.049,radius*.12);
 const topAt=(spread)=>height*(.91-.30*spread**1.6);
 const ground=(x,z)=>floor(origin.x+x,origin.z+z)-origin.y;
 const base=node(0,-.035,0,rootSize);
 for(let k=0;k<8;k++){
  const angle=TAU*k/8+between(-.23,.23),length=radius*between(.28,.53);
  const path=[node(0,height*.042,0,rootSize*between(.42,.58))];
  for(let i=1;i<5;i++){
   const f=i/4,a=angle+.15*Math.sin(f*5+k),x=Math.cos(a)*length*f,z=Math.sin(a)*length*f;
   path.push(node(x,ground(x,z)+rootSize*(1-f)**3-.015*f,z,rootSize*(.51*(1-f)+.038)));
  }
  branches.push(path);roots.push(path);
 }
 const stems=[];
 for(let s=0;s<3;s++){
  const a=.43+s*TAU/3,h=height*(.195+.038*s);
  const lower=polar(a,rootSize*(.18+.24*s),.055*height,rootSize*(.81-.12*s));
  const knuckle=polar(a+.28,radius*(.072+.017*s),h,rootSize*(.70-.08*s));
  const crotch=polar(a+.18,radius*(.15+.02*s),height*(.34+.018*s),rootSize*(.44-.04*s));
  branches.push([base,lower,knuckle,crotch]);stems.push(crotch);
 }
 for(let j=0;j<19;j++){
  const a=j*2.39996+between(-.23,.23),stem=stems.reduce((best,k)=>k.p.x*Math.cos(a)+k.p.z*Math.sin(a)>best.p.x*Math.cos(a)+best.p.z*Math.sin(a)?k:best);
  const reach=(j%4===0?between(.13,.36):j%4===1?between(.41,.64):between(.65,.86));
  const rise=topAt(reach)+height*between(-.056,.045);
  const elbow=polar(a+between(-.40,.40),radius*reach*.47,stem.p.y+(rise-stem.p.y)*.35,rootSize*between(.28,.40));
  const split=polar(a+between(-.15,.15),radius*reach*.72,rise-height*between(.13,.20),rootSize*.19);
  branches.push([node(stem.p.x,stem.p.y,stem.p.z,elbow.r*1.25),elbow,split]);
  for(let k=0;k<3;k++){
   const angle=a+(k-1)*between(.20,.51),rad=Math.max(.05,reach+between(-.13,.10));
   const mid=polar(angle,radius*rad*.90,rise-height*between(.075,.12),rootSize*.105);
   const fork=polar(angle+.09,radius*rad,rise+height*between(-.045,.02),rootSize*.037);
   branches.push([split,mid,fork]);
   for(let t=0;t<6;t++){
    const theta=TAU*t/6+between(-.56,.56),distance=radius*between(.04,.18);
    const x=fork.p.x+distance*Math.cos(theta),z=fork.p.z+distance*Math.sin(theta);
    const y=fork.p.y+height*between(-.065,.070);
    branches.push([node(fork.p.x,fork.p.y,fork.p.z,rootSize*.040),node(x,y,z,rootSize*.009)]);
    const size=radius*between(.34,.60);
    leaves.push({x,y,z,w:size,h:size*between(.76,1.02),tile:Math.floor(rand()*8),angle:between(-1.35,1.35),
     light:Math.min(1.14,Math.max(.66,.76+.16*y/height+.20*(-x*.65-z*.46)/radius+between(-.05,.07)))});
   }
  }
 }
 // Keep the individual form inside the surveyed crown envelope in all directions.
 const xRadius=Math.max(...leaves.map(l=>Math.abs(l.x)+l.w*.49));
 const zRadius=Math.max(...leaves.map(l=>Math.abs(l.z)+l.w*.49));
 const highest=Math.max(...leaves.map(l=>l.y+l.h*.48));
 const scale=vector(radius/xRadius,height/highest,radius/zRadius);
 for(const n of new Set(branches.flat()))n.p.multiply(scale);
 // Keep each trailing root on the measured slope after the crown fit.
 for(const path of roots)for(let i=1;i<path.length;i++){
  const n=path[i],f=i/(path.length-1);
  n.p.y=ground(n.p.x,n.p.z)+rootSize*(1-f)**3-.015*f;
 }
 for(const l of leaves){l.x*=scale.x;l.y*=scale.y;l.z*=scale.z}
 return {origin,branches,leaves,roots,rootSize,ground};
}

function makeWood(model){
 const positions=[],uv=[],colors=[],indices=[];
 const up=vector(0,1,0),axis=vector(0,0,1);
 model.branches.forEach((path,index)=>{
  const large=path[0].r>model.rootSize*.20,sides=large?14:6,offset=positions.length/3;
  let along=0,previousBasis=null;
  path.forEach((n,j)=>{
   if(j)along+=n.p.distanceTo(path[j-1].p);
   const tangent=path[Math.min(path.length-1,j+1)].p.clone().sub(path[Math.max(0,j-1)].p).normalize();
   let a;
   if(previousBasis){a=previousBasis.clone().addScaledVector(tangent,-previousBasis.dot(tangent)).normalize()}
   else a=tangent.clone().cross(Math.abs(tangent.y)>.90?axis:up).normalize();
   const b=tangent.clone().cross(a).normalize();previousBasis=a;
   for(let i=0;i<=sides;i++){
    const angle=TAU*i/sides,rad=n.r*(1+.09*Math.cos(5*angle+.55*index)+.055*Math.sin(3*angle+j*.35));
    const pt=n.p.clone().addScaledVector(a,rad*Math.cos(angle)).addScaledVector(b,rad*Math.sin(angle));
    positions.push(pt.x,pt.y,pt.z);uv.push(i/sides*Math.max(.32,TAU*path[0].r/.47),along/.91);
    const light=.83+.11*Math.cos(angle*3+j*.32);
    colors.push(light,light*.98,light*.94);
    if(j<path.length-1&&i<sides){
     const q=offset+j*(sides+1)+i;indices.push(q,q+1,q+sides+1,q+1,q+sides+2,q+sides+1);
    }
   }
  });
 });
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

// Distinct centers in three dimensions provide parallax within the crown. Only
// the individual leafy twig clusters turn towards the eye.
function makeLeafGeometry(leaves){
 const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(1,1);
 g.index=quad.index;g.setAttribute('position',quad.getAttribute('position'));g.setAttribute('uv',quad.getAttribute('uv'));
 const put=(name,values,size)=>g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),size));
 put('folCenter',leaves.flatMap(l=>[l.x,l.y,l.z]),3);put('folSize',leaves.flatMap(l=>[l.w,l.h]),2);
 put('folTurn',leaves.map(l=>l.angle),1);put('folTile',leaves.map(l=>l.tile),1);put('folLight',leaves.map(l=>l.light),1);
 g.instanceCount=leaves.length;
 g.boundingSphere=new T.Sphere().setFromPoints(leaves.map(l=>vector(l.x,l.y,l.z)));
 g.boundingSphere.radius+=Math.max(...leaves.map(l=>Math.hypot(l.w,l.h)*.5));
 return g;
}

function attach(scene,model){
 const root=new T.Group();root.position.copy(model.origin);scene.add(root);
 const loader=new T.TextureLoader(),albedo=loader.load(asset('bark.jpg'));
 albedo.colorSpace=T.SRGBColorSpace;albedo.wrapS=albedo.wrapT=T.RepeatWrapping;
 const woodMaterial=new T.MeshLambertMaterial({map:albedo,vertexColors:true});
 root.add(new T.Mesh(makeWood(model),woodMaterial));
 const maps=['summer','winter'].map(s=>{const map=loader.load(asset('sprigs-'+s+'.webp'));map.colorSpace=T.SRGBColorSpace;return map});
 const leafMaterial=new T.MeshBasicMaterial({map:maps[0],alphaTest:.34,side:T.DoubleSide});
 leafMaterial.onBeforeCompile=program=>{
  program.vertexShader='attribute vec3 folCenter;attribute vec2 folSize;attribute float folTile,folTurn,folLight;varying float leafValue;\n'+program.vertexShader
   .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(vMapUv+vec2(mod(folTile,4.),1.-floor(folTile/4.)))/vec2(4.,2.);')
   .replace('#include <project_vertex>',`vec4 mvPosition=modelViewMatrix*vec4(folCenter,1.);
    vec2 p=position.xy*folSize;float a=cos(folTurn),b=sin(folTurn);
    mvPosition.xy+=mat2(a,b,-b,a)*p;
    gl_Position=projectionMatrix*mvPosition;leafValue=folLight;`);
  program.fragmentShader='varying float leafValue;\n'+program.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=leafValue;');
 };
 const crown=new T.Mesh(makeLeafGeometry(model.leaves),leafMaterial);root.add(crown);
 // A soft root contact shadow is fitted to the local terrain.
 const cv=document.createElement('canvas');cv.width=cv.height=96;const context=cv.getContext('2d'),gradient=context.createRadialGradient(48,48,0,48,48,46);
 gradient.addColorStop(0,'rgba(44,37,27,.46)');gradient.addColorStop(.31,'rgba(48,39,29,.28)');gradient.addColorStop(1,'rgba(63,57,38,0)');
 context.fillStyle=gradient;context.fillRect(0,0,96,96);
 const width=model.rootSize*15,shadowGeo=new T.PlaneGeometry(width,width,8,8);shadowGeo.rotateX(-Math.PI/2);
 const attr=shadowGeo.getAttribute('position');for(let i=0;i<attr.count;i++)attr.setY(i,model.ground(attr.getX(i),attr.getZ(i))+.026);
 const shadowMap=new T.CanvasTexture(cv);shadowMap.colorSpace=T.SRGBColorSpace;
 root.add(new T.Mesh(shadowGeo,new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})));
 return winter=>{leafMaterial.map=maps[+winter]};
}

export function createCloseTree({scene=null,floor,tree}){
 const model=buildTree(tree,floor),winterize=scene?attach(scene,model):null,images=scene?null:patchImages();
 let frozen=false;
 const ox=model.origin.x,oy=model.origin.y,oz=model.origin.z;
 // Canvas depth-sorts woody segments and sprigs together so gaps stay walkable
 // and nearby limbs can pass in front of lower sections of the crown.
 const segments=[];
 for(const path of model.branches)for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],center=a.p.clone().lerp(b.p,.5);
  segments.push({a,b,x:center.x,y:center.y,z:center.z});
 }
 const elements=[...segments,...model.leaves];
 const worldToScreen=(p,project)=>project(ox+p.x,oy+p.y,oz+p.z);
 const up=new T.Vector3();
 return {season(winter){frozen=Boolean(winter);winterize?.(frozen)},
  draw(ctx,project,camera){
   if(!images)return;
   const image=images[+frozen],hasLeaves=image.complete&&image.naturalWidth;
   const o=model.origin,cam=camera.position,forward=camera.getWorldDirection(up);
   const p0=project(ox,oy,oz),rise=project(ox,oy+1,oz);
   if(!p0.ok&&!rise.ok)return;
   const r=model.rootSize;
   const footScale=Math.hypot(p0.x-rise.x,p0.y-rise.y);
   if(footScale*Math.max(1,tree.ht)<2)return;
   ctx.save();
   const foot=project(ox,oy+.022,oz),sw=Math.max(1,footScale*r*4.2);
   ctx.fillStyle='rgba(37,34,23,.19)';ctx.beginPath();ctx.ellipse(foot.x,foot.y,sw,sw*.30,0,0,TAU);ctx.fill();
   const commands=[];
   for(const element of elements){
    const z=(o.x+element.x-cam.x)*forward.x+(o.y+element.y-cam.y)*forward.y+(o.z+element.z-cam.z)*forward.z;
    if(z>camera.near)commands.push({element,z});
   }
   commands.sort((a,b)=>b.z-a.z);
   for(const {element:l} of commands){
    if(l.a){
     const a=worldToScreen(l.a.p,project),b=worldToScreen(l.b.p,project);
     if(!a.ok||!b.ok)continue;
     const d=Math.hypot(a.x-b.x,a.y-b.y),vx=-(b.y-a.y)/(d||1),vy=(b.x-a.x)/(d||1);
     const radiusA=Math.max(.42,footScale*l.a.r),radiusB=Math.max(.36,footScale*l.b.r);
     const value=Math.floor(72+Math.min(1,l.y/tree.ht)*17+vx*5);
     ctx.fillStyle='rgb('+(value+8)+','+value+','+(value-12)+')';
     ctx.beginPath();ctx.moveTo(a.x+vx*radiusA,a.y+vy*radiusA);ctx.lineTo(b.x+vx*radiusB,b.y+vy*radiusB);
     ctx.lineTo(b.x-vx*radiusB,b.y-vy*radiusB);ctx.lineTo(a.x-vx*radiusA,a.y-vy*radiusA);ctx.closePath();ctx.fill();
     if(radiusA>1.2){
      for(let i=0;i<3;i++){const offset=i*.47-.57;ctx.lineWidth=Math.max(.52,radiusA*.15);ctx.strokeStyle=i===1?'#504637':'#776a58';
       ctx.beginPath();ctx.moveTo(a.x+vx*radiusA*offset,a.y+vy*radiusA*offset);ctx.lineTo(b.x+vx*radiusB*(offset+.055),b.y+vy*radiusB*(offset+.055));ctx.stroke()}
     }
    }else if(hasLeaves){
     const p=project(ox+l.x,oy+l.y,oz+l.z);if(!p.ok)continue;
     const e=camera.matrixWorld.elements,q=project(ox+l.x+e[0],oy+l.y+e[1],oz+l.z+e[2]);
     const scale=Math.hypot(q.x-p.x,q.y-p.y),w=l.w*scale,h=l.h*scale,cw=image.naturalWidth/4,ch=image.naturalHeight/2;
     ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-l.angle);ctx.drawImage(image,(l.tile%4)*cw,(l.tile>>2)*ch,cw,ch,-w*.5,-h*.5,w,h);ctx.restore();
    }
   }
   ctx.restore();
  }
 };
}
