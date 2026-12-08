// The point cloud and the 2023 outlines are from separate surveys. Unmatched
// outlines keep their current footprint geometry, including the modernized school.
const asset = name => new URL(name, import.meta.url);
async function checked(name) {
  const response = await fetch(asset(name));
  if (!response.ok) throw new Error('Could not load the Murchison lidar surface: ' + name);
  return response;
}

export async function loadSurface() {
  const photo = new Image();
  photo.src = asset('surface-heights.png').href;
  const [catalog, binary] = await Promise.all([
    checked('surface-index.json').then(response => response.json()),
    checked('surface-roofs.bin').then(response => response.arrayBuffer()),
    photo.decode()
  ]);
  const raster = document.createElement('canvas');
  raster.width = photo.naturalWidth;
  raster.height = photo.naturalHeight;
  const context = raster.getContext('2d', {willReadFrequently:true});
  context.drawImage(photo, 0, 0);
  const rgba = context.getImageData(0, 0, raster.width, raster.height).data;
  const roofs = new Map();
  function roofFor(building) {
    const first = building.ring?.[0];
    if (!first) return null;
    const key = first.map(number => number.toFixed(7)).join(',');
    const entry = catalog.index[key];
    if (!entry) return null;
    if (roofs.has(key)) return roofs.get(key);
    let [offset, count, faceCount, edgeCount, eave] = entry;
    const unpack = (Type, width, count, scale) => {
      const raw = new Type(binary, offset, count * width);
      offset += raw.byteLength;
      return Array.from({length:count}, (_, index) => Array.from(raw.subarray(index * width, (index + 1) * width), value => value * scale));
    };
    const roof = {
      vertices:unpack(Int16Array, 3, count, catalog.metresPerVertexUnit),
      triangles:unpack(Uint16Array, 3, faceCount, 1),
      edges:unpack(Uint16Array, 2, edgeCount, 1),
      eave
    };
    roofs.set(key, roof);
    return roof;
  }
  function sample(x, z, radius, band) {
    if (Math.abs(x) > 360 || Math.abs(z) > 360) return 0;
    const u = (x + 360) / 2, v = (z + 360) / 2;
    const r = Math.min(10, Math.max(0, radius) / 2);
    const xl = Math.max(0, Math.round(u - r)), xr = Math.min(360, Math.round(u + r));
    const zl = Math.max(0, Math.round(v - r)), zr = Math.min(360, Math.round(v + r));
    let peak = 0;
    for (let j = zl; j <= zr; ++j) {
      for (let i = xl; i <= xr; ++i) {
        if (r > .5 && (i-u)**2+(j-v)**2 > (r+.5)**2) continue;
        peak = Math.max(peak, rgba[(j * raster.width + i) * 4 + band]);
      }
    }
    return peak * catalog.metresPerRasterUnit;
  }
  return {
    roofFor,
    canopyHeight:(x,z,radius=0) => sample(x,z,radius,0),
    surfaceHeight:(x,z,radius=0) => sample(x,z,radius,1),
    count:catalog.matchedCount
  };
}

// Append to the main renderer's batch. UVs match the core north-up aerial.
export function appendMeasuredRoof(roof, positions, uvs) {
  for (const face of roof.triangles) for (const vertex of face) {
    const [x,y,z] = roof.vertices[vertex];
    positions.push(x,y,z);
    uvs.push(x/720+.5,.5-z/720);
  }
}

// Bake the aerial's local tile color per face for low-memory Canvas devices.
// The color variation along the roof planes comes from the measured orientation.
export function roofFaceColors(roof, sampleRgb) {
  return roof.triangles.map(([i,j,k]) => {
    const [a,b,c] = [roof.vertices[i],roof.vertices[j],roof.vertices[k]];
    const color = sampleRgb((a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3);
    const ab = b.map((v,n) => v-a[n]), ac = c.map((v,n) => v-a[n]);
    const normal = [ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
    const length = Math.hypot(...normal)||1;
    const light = 1+Math.sign(normal[1])*(-normal[0]*.14-normal[2]*.1)/length;
    return 'rgb('+Array.from(color).slice(0,3).map(v => Math.round(Math.min(255,v*light))).join(',')+')';
  });
}
