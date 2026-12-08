import * as T from './three.module.min.js';

const friends=[
 {s:1.7,l:-2.1,ht:1.60,skin:'#9c6042',shade:'#784832',coat:'#d56e36',dark:'#9e4b30',hair:'#372c28',pants:'#394958'},
 {s:2.5,l:.95,ht:1.72,skin:'#cb926c',shade:'#ac7353',coat:'#578784',dark:'#326b70',hair:'#543b2c',pants:'#393f4b'},
 {s:1.3,l:2.45,ht:1.54,skin:'#895539',shade:'#6c402d',coat:'#dfb753',dark:'#ad8137',hair:'#352621',pants:'#4d6462'}
];
function portrait(index,frame,winter){
 const friend=friends[index],canvas=document.createElement('canvas');canvas.width=160;canvas.height=198;
 const c=canvas.getContext('2d'),{skin,shade,coat,dark,hair,pants}=friend;
 const line=(pts,col,w)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineJoin='round';c.lineCap='round';c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 const poly=(pts,col)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill()};
 const oval=(x,y,rx,ry,col,ang=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,ang,0,2*Math.PI);c.fill()};
 const wave=Math.sin(frame*Math.PI/4),bob=index===1?0:wave*1.2;
 // A cardboard sheet, a metal lid or a BMX rests alongside each friend.
 if(index===1){for(let x of [34,111]){oval(x,158,19,24,'#293633');oval(x,158,16.5,21,'#a7ab91');oval(x,158,14.6,19,'#627666');for(let a=0;a<6;a++)line([[x,158],[x+Math.cos(a)*14,158+Math.sin(a)*18]],'#b5b5a5',1)}
  line([[34,158],[62,132],[76,155],[34,158],[62,132],[101,130],[76,155]],'#c2643a',4);line([[111,158],[100,121],[106,117]],'#42534d',3);line([[59,130],[67,128]],'#33413d',4)}
 if(index===0){poly([[15,121],[42,109],[63,168],[35,177]],'#946e43');poly([[17,120],[40,112],[59,166],[36,174]],'#c99c62');line([[26,121],[46,168]],'#ab8050',1.5)}
 const x=index===2?74:82;
 line([[x-7,111],[x-9,144],[x-15,174]],pants,12);line([[x+6,110],[x+9,145],[x+12,175]],'#343f44',12);
 line([[x-16,174],[x-22,177]],'#303937',9);line([[x+12,175],[x+18,176]],'#26312f',9);
 line([[x-23,180],[x-11,180]],'#d3c8a9',2.4);line([[x+8,179],[x+20,179]],'#d3c8a9',2.4);
 c.save();c.translate(0,bob);
 poly([[x-14,66],[x,61],[x+14,66],[x+17,103],[x+13,116],[x-15,115],[x-18,98]],dark);
 poly([[x-13,66],[x+1,62],[x+12,67],[x+10,109],[x-13,110],[x-16,85]],coat);
 line([[x-12,84],[x+10,82]],winter?'#eadbb3':'#eedab4',3.7);
 line([[x-12,106],[x+10,106]],dark,1.5);
 const left=index===0?[[x-14,70],[x-23,87],[x-33,109]]:[[x-14,70],[x-18,91],[x-15,104]];
 const right=index===1?[[x+13,70],[x+21,85],[x+18,101]]:index===0?[[x+13,70],[x+22,56],[x+24+wave*5,38]]:[[x+13,70],[x+26,74],[x+41,64+wave*2]];
 for(const arm of [left,right]){line(arm,winter?coat:skin,7);line([arm[0],[(arm[0][0]+arm[1][0])*.5,(arm[0][1]+arm[1][1])*.5]],coat,12);oval(...arm[2],4,5,winter?dark:skin)}
 oval(x,60,5,8,shade);oval(x,49,10,13,skin);oval(x-9,51,2.5,4,shade);oval(x,42,10.4,7.2,hair);poly([[x-10,42],[x-5,45],[x-8,53],[x-11,50]],hair);
 line([[x+2,55],[x+5,55]],'#865242',1.1);oval(x+4.5,49,1.1,1.05,'#3c352e');
 if(winter){oval(x,40,11.8,8.8,coat);line([[x-9,43],[x+9,42]],dark,4);oval(x,30,3.5,3.7,'#ecdfc2')}
 else if(index===0||index===2){oval(x-1,41,11,6.5,index===0?'#446a63':'#874c42');poly([[x-6,41],[x+10,39],[x+17,41],[x+6,44]],index===0?'#32534d':'#6a4039')}
 c.restore();
 if(index===2&&winter){oval(49,147,17,26,'#829797',-.17);oval(49,145,14,23,'#c0ccca',-.17);oval(49,145,11,19,'#a7b6b5',-.17);line([[46,148],[45,140],[51,138],[54,145]],'#667675',2.3)}
 return canvas;
}
export function createFriends(scene,useWebGL){
 const cast=friends.map((f,index)=>({...f,index,frames:[],sprite:null,x:0,y:0,z:0}));
 for(const f of cast){
  for(let w=0;w<2;w++)for(let i=0;i<8;i++){
   const image=portrait(f.index,i,w), texture=useWebGL?new T.CanvasTexture(image):null;
   if(texture)texture.colorSpace=T.SRGBColorSpace;
   f.frames.push({image,texture})
  }
  if(useWebGL){f.sprite=new T.Sprite(new T.SpriteMaterial({map:f.frames[0].texture,transparent:true,depthWrite:false}));f.sprite.center.set(.5,18/198);scene.add(f.sprite)}
 }
 return {cast,place(run,mode){
   const wings=mode==='glider';for(const f of cast){
   const lateral=wings?(f.l<0?f.l-1.85:f.l+1.45):f.l;
   const s=f.s+(wings?1:0),p=run.coords(s,lateral);Object.assign(f,{x:p.x,y:run.ground(s,lateral),z:p.z,winter:mode==='lid',height:f.ht*198/145});
   if(f.sprite){f.sprite.position.set(f.x,f.y+.01,f.z);f.sprite.scale.set(f.height*160/198,f.height,1)}}
 },step(time,sendoff){for(let f of cast){let frame=(Math.floor(time*(sendoff?8:2.5))+f.index*2)%8+(f.winter?8:0);f.image=f.frames[frame].image;if(f.sprite)f.sprite.material.map=f.frames[frame].texture}}}
}
