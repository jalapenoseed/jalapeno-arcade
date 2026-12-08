import * as T from './three.module.min.js';
const frames={bike:[124.38,226.61],cardboard:[236.63,204.60],lid:[234.97,231.32],glider:[43.68,241.68]};
export function makePace(scene,useGL){
 let path=[],record=[],cursor=0,point=null,mode='cardboard',last=-1,runRef;
 const art=new Map();
 const visual=useGL?new T.Sprite(new T.SpriteMaterial({transparent:true,opacity:.48,depthWrite:false})):null;
 if(visual){visual.visible=false;scene.add(visual)}
 function sprite(k){
  if(art.has(k))return art.get(k);
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=256;
  const texture=useGL?new T.CanvasTexture(canvas):null;if(texture)texture.colorSpace=T.SRGBColorSpace;
  const im=new Image();im.onload=()=>{const c=canvas.getContext('2d');c.drawImage(im,384,0,384,256,0,0,384,256);
   c.globalCompositeOperation='source-atop';c.fillStyle='rgba(105,240,224,.67)';c.fillRect(0,0,384,256);if(texture)texture.needsUpdate=true};
  im.src='sprites/'+k+'.png';const result={canvas,texture};art.set(k,result);return result;
 }
 return {
  reset(run,prior){runRef=run;mode=run.mode;path=prior||[];cursor=0;point=null;last=-1;record=[[0,0,0,0]];
   if(visual){visual.visible=false;if(path.length){const [ppm,foot]=frames[mode];visual.material.map=sprite(mode).texture;visual.material.needsUpdate=true;visual.scale.set(384/ppm,256/ppm,1);visual.center.set(.5,1-foot/256)}}
   if(path.length)sprite(mode);
  },
  sample(r){
   if(r!==runRef||!r.timing){point=null;if(visual)visual.visible=false;return}
   if(r.elapsed-last>=.25&&record.length<359){record.push([Number(r.elapsed.toFixed(2)),Number(r.s.toFixed(2)),Number(r.l.toFixed(2)),Number(r.alt.toFixed(2))]);last=r.elapsed}
   if(path.length<2||r.elapsed>=path.at(-1)[0]){point=null;if(visual)visual.visible=false;return}
   while(cursor+1<path.length-1&&path[cursor+1][0]<r.elapsed)cursor++;
   const a=path[cursor],b=path[cursor+1],f=Math.min(1,Math.max(0,(r.elapsed-a[0])/(b[0]-a[0]||1)));
   const s=a[1]+(b[1]-a[1])*f,l=a[2]+(b[2]-a[2])*f;
   point={...r.coords(s,l),y:r.ground(s,l)+a[3]+(b[3]-a[3])*f+.09};
   const separate=Math.hypot(s-r.s,l-r.l)>.9;
   if(visual){visual.position.set(point.x,point.y,point.z);visual.visible=separate}
   if(!separate)point=null;
  },
  finish(r){const end=[r.elapsed,r.s,r.l,r.alt];return [...record,end]},
  draw(ctx,project,camera){
   if(!point||useGL)return;const p=project(point.x,point.y,point.z),q=project(point.x,point.y+1,point.z);
   if(!p.ok||!q.ok)return;const [ppm,foot]=frames[mode],k=Math.hypot(p.x-q.x,p.y-q.y)/ppm;
   ctx.save();ctx.globalAlpha=.46;ctx.drawImage(sprite(mode).canvas,p.x-192*k,p.y-foot*k,384*k,256*k);ctx.restore();
  }
 };
}
