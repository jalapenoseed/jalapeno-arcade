// Facade materials are reconstructed. Each ring keeps its municipal footprint.
const palette=[['#b2a691','#a79880','#8e806a'],['#b2947a','#ad826d','#8b695e'],['#cdc3af','#c1b39b','#a49986'],['#a99a89','#918675','#7d7465']];
const faces=new Map();
export function facadeImage(variant){
 const v=Math.abs(variant|0)%palette.length;if(faces.has(v))return faces.get(v);
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');
 let state=5141+v;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 g.fillStyle=palette[v][2];g.fillRect(0,0,256,128);
 for(let row=0;row<32;row++)for(let x=-16+(row%2)*8;x<256;x+=16){
  g.fillStyle=palette[v][rnd()<.62?0:1];g.fillRect(x,row*4,15.5,3.65);
 }
 for(const x of [22,75,163,203]){
  const wide=x===75?51:26;g.fillStyle='#746f60';g.fillRect(x-2,34,wide+4,47);
  g.fillStyle='#d5cebf';g.fillRect(x,32,wide,46);
  const glass=g.createLinearGradient(x,34,x+wide,75);glass.addColorStop(0,'#818d90');glass.addColorStop(.49,'#657679');glass.addColorStop(1,'#364b4c');
  g.fillStyle=glass;g.fillRect(x+2,34,wide-4,42);g.fillStyle='#bec0b5';g.fillRect(x+wide/2-1,34,1.7,42);g.fillRect(x+1,52,wide-2,1.3);
  g.fillStyle='#e0d6c3';g.fillRect(x-1,78,wide+2,2);
 }
 g.fillStyle='#887665';g.fillRect(130,49,20,74);g.fillStyle='#685b4e';g.fillRect(132,52,16,70);g.fillStyle='#9faaa5';g.fillRect(135,56,10,15);
 g.fillStyle='#ded6c4';g.fillRect(0,0,256,3);let shade=g.createLinearGradient(0,3,0,30);shade.addColorStop(0,'#2e2b214d');shade.addColorStop(1,'#2e2b2100');g.fillStyle=shade;g.fillRect(0,3,256,27);
 faces.set(v,c);return c;
}
export function facadeVariant(x,z){return Math.abs(Math.round(x)*37+Math.round(z)*83)%palette.length}
