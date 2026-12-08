import * as T from './three.module.min.js';

// Paint short, terrain-hugging segments. Their position stays fixed as the camera turns.
export function makeTracks(scene,floor,accelerated){
 const limit=540,segments=new Array(limit);let count=0,head=0,previous=null,step=0,frozen=false;
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const geometry=new T.BufferGeometry(),verts=new Float32Array(limit*18),colors=new Float32Array(limit*18);
 geometry.setAttribute('position',new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));geometry.setDrawRange(0,0);
 if(accelerated){let mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;scene.add(mesh)}
 function mark(x,z,ex,ez,w,color){
  const d=Math.hypot(ex-x,ez-z);if(d<.003)return;
  const rx=-(ez-z)/d*w*.5,rz=(ex-x)/d*w*.5;
  const corners=[[x-rx,z-rz],[ex-rx,ez-rz],[ex+rx,ez+rz],[x+rx,z+rz]].map(([a,b])=>[a,floor(a,b)+.035,b]);
  const idx=head++%limit;segments[idx]={corners,color,x,z};count=Math.min(count+1,limit);
  if(accelerated){const col=new T.Color(color);let k=idx*18;
   for(const i of [0,1,2,0,2,3]){verts.set(corners[i],k);colors.set([col.r,col.g,col.b],k);k+=3}
   geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;geometry.setDrawRange(0,count*6)}
 }
 return {
  reset(winter){frozen=winter;count=0;head=0;previous=null;step=0;geometry.setDrawRange(0,0)},
  update(run){
   if((run.mode==='glider'&&!run.walk)||run.alt>.22){previous=null;return}
   const p=run.coords(run.s,run.l),kind=run.walk?'foot':run.mode;
   if(!previous||previous.kind!==kind){previous={...p,kind};return}
   let dx=p.x-previous.x,dz=p.z-previous.z;const d=Math.hypot(dx,dz);
   if(d<(run.walk?.62:.65))return;
   if(d<5){dx/=d;dz/=d;const rx=-dz,rz=dx;
    if(run.walk){const side=(step++%2?.1:-.1),x=p.x+rx*side,z=p.z+rz*side;
      mark(x,z,x+dx*.25,z+dz*.25,.105,frozen?'#829ba4':'#898058')
    }else{const lanes=kind==='bike'?[0]:[-.34,.34];
      for(const l of lanes)mark(previous.x+rx*l,previous.z+rz*l,p.x+rx*l,p.z+rz*l,kind==='bike'?.09:.115,frozen?'#8fa5af':'#997b4f')}
   }
   previous={...p,kind}
  },
  draw(ctx,project,camera){
   if(accelerated)return;ctx.save();ctx.globalAlpha=.45;
   for(let i=0;i<count;i++){const g=segments[i];if(Math.hypot(g.x-camera.position.x,g.z-camera.position.z)>43)continue;
    const points=g.corners.map(c=>project(...c));if(points.some(p=>!p.ok))continue;
    ctx.beginPath();points.forEach((p,j)=>j?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=g.color;ctx.fill()}
   ctx.restore()
  }
 };
}
