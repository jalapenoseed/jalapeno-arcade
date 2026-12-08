// Level-nine EPT returns from USGS 3DEP's Texas Central Block 1, 2017.
// Vertices are independent samples/interpolations on 2023 municipal footprints.
export async function loadDistrictRoofs() {
  const response = await fetch(new URL('surface-district.bin',import.meta.url));
  if (!response.ok) throw new Error('Missing district lidar roof geometry');
  const bytes = await response.arrayBuffer(), data = new DataView(bytes), index = new Map();
  let at=0;
  while(at<bytes.byteLength) {
    const id=data.getUint32(at,true), vertices=data.getUint16(at+4,true), faces=data.getUint16(at+6,true);
    const edges=data.getUint16(at+8,true),eave=data.getInt16(at+10,true)*.1;
    const start=at+12;
    index.set(id,{start,vertices,faces,edges,eave});
    at=start+vertices*6+faces*6+edges*4;
  }
  function roofFor(building,retain=true) {
    const item=index.get(building.id);if(!item)return null;
    if(item.roof)return item.roof;
    let offset=item.start;
    function unpack(Type,width,count,scale) {
      const values=new Type(bytes,offset,width*count);offset+=values.byteLength;
      return Array.from({length:count},(_,n)=>Array.from(values.subarray(n*width,(n+1)*width),value=>value*scale));
    }
    const roof={vertices:unpack(Int16Array,3,item.vertices,.1),triangles:unpack(Uint16Array,3,item.faces,1),edges:unpack(Uint16Array,2,item.edges,1),eave:item.eave};
    if(retain)item.roof=roof;
    return roof;
  }
  return {roofFor,eaveFor:building=>index.get(building.id)?.eave,count:index.size};
}
