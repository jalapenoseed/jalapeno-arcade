// Local metres east and south from the centre of the georeferenced district.
const launch={x:-252,z:-82},infield={x:-150,z:-36};
const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(low,high,x){const t=clamp((x-low)/(high-low));return t*t*(3-2*t)}
function elevation(grid,p){
 const u=(p.x/grid.width+.5)*(grid.nx-1),v=(p.z/grid.depth+.5)*(grid.nz-1);
 const i=Math.floor(u),j=Math.floor(v),k=j*grid.nx+i,a=u-i,b=v-j,h=grid.h;
 return (h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+grid.nx]*(1-a)+h[k+grid.nx+1]*a)*b;
}
export function shapeCourse(survey,tall=false){
 const start={...launch},finish={...infield};
 const dx=finish.x-start.x,dz=finish.z-start.z,length=Math.hypot(dx,dz);
 const measured=elevation(survey,start),base=elevation(survey,finish);
 const fx=dx/length,fz=dz/length;
 const h=tall?survey.h.map((y,i)=>{
  const x=((i%survey.nx)/(survey.nx-1)-.5)*survey.width-start.x;
  const z=(Math.floor(i/survey.nx)/(survey.nz-1)-.5)*survey.depth-start.z;
  const s=x*fx+z*fz,l=Math.abs(z*fx-x*fz);
  return y+(57-measured+base)*smooth(-61,-14,s)*(1-smooth(19,80,l))*(1-smooth(0,length,s));
 }):survey.h;
 return {...survey,h,start,finish,drop:tall?57:measured-base,startElevation:tall?base+57:measured,finishElevation:base,runLength:length};
}
