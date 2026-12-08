// Meters, Y up. The front wheel and the pilot's nose point down local -Z.
export function makeRider(THREE, mode) {
  const T = THREE;
  const group = new T.Group();
  const rig = new T.Group();
  group.add(rig);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const colors = {
    navy: 0x202f36, sole: 0x233239, rubber: 0x26332e, slate: 0x54726f,
    teal: 0x16796e, deep: 0x225852, mint: 0x9ac9aa, cream: 0xffe8ba,
    orange: 0xf46b30, ember: 0xb64223, gold: 0xeeb755, skin: 0xbd794e,
    darkSkin: 0x9e5f3c, metal: 0x9daea7, polished: 0xdbe0cb, hair: 0x573b2a
  };
  const c = colors;
  const softMat = new T.MeshStandardMaterial({ vertexColors:true, roughness:.85, side:T.DoubleSide });
  const metalMat = new T.MeshStandardMaterial({ vertexColors:true, roughness:.39, metalness:.28, side:T.DoubleSide });
  const buckets = new Map();
  const scratch = new T.Object3D();
  const point = new T.Vector3(), normal = new T.Vector3(), transformNormal = new T.Matrix3();
  function add(parent, geometry, color, p, s=[1,1,1], rotation=[0,0,0], metal=false, quaternion) {
    if (!buckets.has(parent)) buckets.set(parent, [[],[]]);
    const bucket = buckets.get(parent)[metal ? 1 : 0];
    scratch.position.set(...p);
    scratch.scale.set(...s);
    if (quaternion) scratch.quaternion.copy(quaternion);
    else scratch.rotation.set(...rotation);
    scratch.updateMatrix();
    transformNormal.getNormalMatrix(scratch.matrix);
    const col = new T.Color(color), pos=geometry.attributes.position, norms=geometry.attributes.normal;
    const faces=geometry.index?.array;
    for (let i=0, count=faces ? faces.length : pos.count; i<count; i++) {
      const j=faces ? faces[i] : i;
      point.fromBufferAttribute(pos,j).applyMatrix4(scratch.matrix);
      normal.fromBufferAttribute(norms,j).applyMatrix3(transformNormal).normalize();
      bucket.push(point.x,point.y,point.z, normal.x,normal.y,normal.z, col.r,col.g,col.b);
    }
    geometry.dispose();
  }
  function oval(parent,col,p,r,rot) {
    add(parent,new T.SphereGeometry(1,12,9),col,p,r,rot);
  }
  function block(parent,col,p,r,rot,metal=false) {
    add(parent,new T.BoxGeometry(1,1,1),col,p,r,rot,metal);
  }
  function taper(parent,col,a,b,r1,r2=r1,metal=false,sides=9) {
    const p=V(...a), q=V(...b), dir=q.clone().sub(p);
    if (dir.lengthSq()<1e-8) return;
    const length=dir.length();
    const angle=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize());
    add(parent,new T.CylinderGeometry(r2,r1,length,sides),col,p.lerp(q,.5).toArray(),[1,1,1],[0,0,0],metal,angle);
  }
  function torus(parent,col,p,r,th,rot,metal=false,segments=36) {
    add(parent,new T.TorusGeometry(r,th,7,segments),col,p,[1,1,1],rot,metal);
  }
  function skinPanel(parent, col, coords,metal=false) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords.flat(),3));
    g.computeVertexNormals();
    add(parent,g,col,[0,0,0],[1,1,1],[0,0,0],metal);
  }
  // Rings around a common center create the jacket's sloping shoulders and a tapered waist.
  function torso(parent,levels) {
    const ring = (s,i) => {
      const a=i*Math.PI/6;
      return [Math.cos(a)*s[2],s[0],s[1]+Math.sin(a)*s[3]];
    };
    for(let j=1;j<levels.length;j++) {
      const lower=levels[j-1], upper=levels[j], faces=[];
      for(let i=0;i<12;i++) {
        const a=ring(lower,i), b=ring(lower,i+1), d=ring(upper,i), e=ring(upper,i+1);
        faces.push(a,d,b,b,d,e);
      }
      skinPanel(parent,upper[4],faces);
    }
  }
  function crown(parent,p,snow=false) {
    const [x,y,z]=p;
    oval(parent,c.skin,[x,y,z],[.107,.14,.104]);
    oval(parent,c.darkSkin,[x,y-.035,z+.018],[.109,.08,.082]);
    oval(parent,c.skin,[x,y-.036,z-.083],[.034,.037,.044]);
    oval(parent,c.hair,[x,y+.017,z+.065],[.104,.095,.06]);
    for (const d of [-1,1]) {
      oval(parent,c.skin,[x+d*.105,y-.013,z],[.024,.04,.024]);
      if (!snow) taper(parent,c.navy,[x+d*.1,y+.015,z+.01],[x+d*.082,y-.09,z-.016],.009,.008);
    }
    if(snow) {
      oval(parent,c.teal,[x,y+.079,z+.004],[.124,.104,.122]);
      taper(parent,c.deep,[x,y+.041,z],[x,y+.088,z],.126,.126,false,20);
      oval(parent,c.cream,[x,y+.189,z+.015],[.041,.039,.041]);
    } else {
      oval(parent,c.orange,[x,y+.065,z],[.13,.112,.145],[-.12,0,0]);
      oval(parent,c.cream,[x,y+.073,z],[.04,.112,.144],[-.12,0,0]);
      oval(parent,c.ember,[x,y+.041,z-.109],[.116,.021,.074],[-.12,0,0]);
      for(const d of [-1,1]) oval(parent,c.navy,[x+d*.072,y+.14,z+.022],[.012,.013,.046],[-.22,0,d*.3]);
    }
  }
  function arm(parent,shoulder,elbow,hand,jacket,glove) {
    taper(parent,jacket,shoulder,elbow,.071,.051);
    oval(parent,jacket,elbow,[.052,.055,.052]);
    taper(parent,jacket,elbow,hand,.052,.037);
    const cuff=V(...hand).lerp(V(...elbow),.18).toArray();
    taper(parent,c.cream,hand,cuff,.039,.042);
    oval(parent,glove,hand,[.041,.043,.049]);
  }
  function leg(parent,hip,knee,ankle,pants,shoe=c.cream) {
    taper(parent,pants,hip,knee,.102,.068);
    oval(parent,pants,knee,[.073,.074,.075]);
    taper(parent,pants,knee,ankle,.068,.044);
    const foot=[ankle[0],ankle[1]-.022,ankle[2]-.042];
    oval(parent,shoe,foot,[.061,.05,.117],[-.06,0,0]);
    oval(parent,c.sole,[foot[0],foot[1]-.04,foot[2]],[.061,.017,.116]);
  }
  const wheels=[];
  const flutter = [];
  const pedals=[];
  let bikeFeet=null;
  let controlBar=null;
  let steeringTilt=0, phase=0;
  if (mode==='bike') {
    function wheel(z) {
      const p=new T.Group();
      p.position.set(0,.352,z); rig.add(p); wheels.push(p);
      torus(p,c.rubber,[0,0,0],.304,.049,[0,Math.PI/2,0]);
      torus(p,c.gold,[0,0,0],.275,.014,[0,Math.PI/2,0],true);
      taper(p,c.slate,[-.055,0,0],[.055,0,0],.037,.037,true);
      for(let i=0;i<14;i++) {
        const a=i*Math.PI/7, side=i%2===0?1:-1;
        taper(p,c.metal,[side*.032,0,0],[0,.27*Math.sin(a),.27*Math.cos(a)],.005,.004,true,4);
      }
    }
    wheel(-.59); wheel(.59);
    const bb=[0,.40,.06], seat=[0,.90,.24], headset=[0,.88,-.39];
    taper(rig,c.teal,bb,seat,.041,.036);
    taper(rig,c.teal,bb,[0,.79,-.44],.048,.043);
    taper(rig,c.orange,seat,headset,.044,.036);
    taper(rig,c.deep,[0,.78,-.43],[0,.93,-.38],.052,.042);
    for (const d of [-1,1]) {
      const rear=[d*.07,.354,.59];
      taper(rig,c.teal,bb,rear,.021,.017);
      taper(rig,c.deep,seat,rear,.018,.016);
      taper(rig,c.navy,[d*.052,.79,-.44],[d*.06,.59,-.515],.031,.028);
      taper(rig,c.metal,[d*.06,.59,-.515],[d*.055,.353,-.59],.022,.017,true);
    }
    torus(rig,c.navy,[.071,.395,.067],.085,.014,[0,Math.PI/2,0],true,20);
    taper(rig,c.navy,[.072,.472,.07],[.07,.392,.59],.009,.008);
    taper(rig,c.navy,[.072,.312,.07],[.07,.321,.59],.009,.008);
    taper(rig,c.polished,[0,.88,.24],[0,.988,.264],.023,.023,true);
    oval(rig,c.navy,[0,.995,.24],[.105,.039,.13]);
    taper(rig,c.metal,[0,.9,-.386],[0,1.055,-.395],.024,.022,true);
    taper(rig,c.metal,[-.205,1.085,-.408],[.205,1.085,-.408],.015,.015,true);
    for (const d of [-1,1]) taper(rig,c.navy,[d*.157,1.085,-.408],[d*.231,1.086,-.4],.023);
    torso(rig,[[.98,.18,.149,.122],[1.04,.16,.162,.128,c.navy],[1.13,.12,.17,.131,c.deep],
      [1.32,-.015,.206,.148,c.teal],[1.36,-.045,.209,.135,c.cream],[1.41,-.08,.197,.13,c.orange],[1.43,-.095,.103,.082,c.orange]]);
    taper(rig,c.skin,[0,1.38,-.095],[0,1.485,-.129],.066,.061);
    crown(rig,[0,1.538,-.152]);
    // Canvas hydration pouch with a rolled map lashed to the outside.
    oval(rig,c.ember,[0,1.268,.161],[.132,.169,.061],[-.48,0,0]);
    block(rig,c.gold,[0,1.255,.208],[.149,.031,.027],[-.48,0,0]);
    for(const d of [-1,1]) {
      arm(rig,[d*.176,1.37,-.075],[d*.228,1.204,-.182],[d*.20,1.094,-.401],c.teal,c.navy);
      const p=new T.Group(); p.position.set(d*.125,.393,.065); rig.add(p); pedals.push(p);
      taper(p,c.metal,[0,0,0],[0,-.105,0],.011,.014,true);
      block(p,c.navy,[d*.015,-.105,0],[.085,.021,.066]);
    }
    // Independently pivoted rigid leg sections follow their crank using planar two-bone IK.
    bikeFeet=[-1,1].map(side=>{
      const x=.124*side;
      const upper=new T.Group(), lower=new T.Group(), shoe=new T.Group();
      rig.add(upper,lower,shoe);
      taper(upper,c.navy,[0,0,0],[0,-.336,0],.089,.065);
      oval(lower,c.slate,[0,0,0],[.067,.068,.074]);
      taper(lower,c.slate,[0,0,0],[0,-.344,0],.065,.046);
      oval(shoe,c.cream,[0,0,-.038],[.06,.047,.11]);
      oval(shoe,c.sole,[0,-.031,-.033],[.06,.018,.117]);
      return {x,upper,lower,shoe};
    });
  } else if(mode==='glider') {
    const leading=[[0,1.93,-1.51],[.99,1.981,-.92],[2.12,1.965,-.21],[3.05,1.86,.45],[3.9,1.69,1.15]];
    const rear=[[0,1.96,1.21],[.99,1.897,1.37],[2.12,1.824,1.47],[3.05,1.752,1.50],[3.9,1.69,1.52]];
    const bands=[0,.12,.18,.40,.43,.75,1], paint=[c.ember,c.cream,c.orange,c.gold,c.orange,c.teal];
    for(const sign of [-1,1]) {
      const sample=(i,u)=>{
        const q=V(...leading[i]).lerp(V(...rear[i]),u);
        q.x*=sign;q.y+=Math.sin(u*Math.PI)*(.12-i*.02);return q.toArray();
      };
      for(let i=0;i<4;i++) {
        for(let j=0;j<bands.length-1;j++) {
          const a=sample(i,bands[j]), b=sample(i+1,bands[j]), d=sample(i,bands[j+1]), e=sample(i+1,bands[j+1]);
          skinPanel(rig,paint[j],[a,b,d,b,e,d]);
        }
        taper(rig,c.polished,sample(i,0),sample(i+1,0),.021,.02,true);
        taper(rig,c.deep,sample(i,1),sample(i+1,1),.014);
        for(let j=0;j<4;j++) taper(rig,c.cream,sample(i,j/4),sample(i,(j+1)/4),.009,.008);
      }
      taper(rig,c.metal,[0,1.86,-.05],[sign*.66,.26,-.67],.024,.023,true);
      taper(rig,c.navy,[sign*.66,.26,-.67],[sign*2.64,1.89,.30],.008,.005);
      taper(rig,c.navy,[sign*.66,.26,-.67],[0,1.94,-1.50],.006,.006);
      const tail=new T.Group(); tail.position.fromArray(sample(4,.65)); rig.add(tail);
      skinPanel(tail,c.cream,[[0,0,0],[0,-.01,.49],[sign*.065,.006,.16]]);
      flutter.push(tail);
    }
    taper(rig,c.metal,[0,1.87,-1.55],[0,1.93,1.65],.03,.025,true);
    taper(rig,c.polished,[-.67,.26,-.67],[.67,.26,-.67],.023,.023,true);
    taper(rig,c.navy,[0,1.9,.22],[0,.85,.24],.027,.023);
    const pilot=new T.Group();rig.add(pilot); controlBar=pilot;
    oval(pilot,c.deep,[0,.75,.27],[.212,.176,.59],[-.04,0,0]);
    oval(pilot,c.orange,[0,.77,.10],[.218,.143,.34],[-.065,0,0]);
    oval(pilot,c.teal,[0,.76,.79],[.156,.113,.41],[.06,0,0]);
    block(pilot,c.cream,[0,.9,.637],[.14,.017,.205]);
    taper(pilot,c.skin,[0,.78,-.21],[0,.848,-.29],.067,.065);
    crown(pilot,[0,.867,-.35]);
    for(const d of [-1,1]) {
      arm(pilot,[d*.17,.795,-.142],[d*.245,.5,-.28],[d*.35,.299,-.65],c.teal,c.navy);
      taper(pilot,c.navy,[d*.126,.86,.05],[d*.037,1.13,.22],.017,.014);
      oval(pilot,c.sole,[d*.079,.77,1.126],[.066,.062,.122]);
    }
  } else {
    const winter=mode==='lid';
    const seatY=winter?.16:.075;
    if(winter) {
      const flat=[Math.PI/2,0,0];
      oval(rig,c.metal,[0,.08,0],[.45,.075,.45]);
      torus(rig,c.polished,[0,.092,0],.433,.018,flat,true);
      for(const r of [.34,.264]) torus(rig,c.slate,[0,.127,0],r,.009,flat,true);
      for(const d of [-1,1]) {
        taper(rig,c.polished,[d*.325,.108,.12],[d*.301,.172,.12],.012,.012,true);
        taper(rig,c.polished,[d*.325,.108,-.06],[d*.301,.172,-.06],.012,.012,true);
        taper(rig,c.slate,[d*.301,.172,.12],[d*.301,.172,-.06],.014,.014,true);
      }
    } else {
      block(rig,0xb77c40,[0,.031,.01],[.72,.045,1.13]);
      block(rig,0xc99656,[0,.114,-.615],[.72,.039,.25],[.68,0,0]);
      for(const d of [-1,1]) {
        block(rig,0x9f6937,[d*.35,.083,-.015],[.029,.124,1.12],[0,0,-d*.21]);
        block(rig,0xe1bb81,[d*.19,.057,.005],[.042,.008,1.1]);
      }
      // Original shipping-carton marks visible on the broad tail.
      for(let i=0;i<7;i++) block(rig,c.deep,[-.22+i*.017,.058,.45],[i%2?.006:.012,.007,.102]);
      block(rig,0xd8ad74,[.20,.061,.405],[.131,.008,.077],[0,.09,0]);
    }
    const p=new T.Group(); p.position.y=seatY;rig.add(p);
    const jacket=winter?c.orange:c.teal;
    oval(p,c.navy,[0,.083,.074],[.185,.108,.175]);
    torso(p,[[.109,.107,.15,.121],[.188,.141,.167,.125,winter?c.ember:c.deep],
      [.374,.17,.2,.146,jacket],[.423,.163,.208,.139,c.cream],[.467,.152,.187,.123,jacket],[.49,.155,.10,.078,jacket]]);
    taper(p,c.skin,[0,.459,.156],[0,.527,.153],.063,.063);
    crown(p,[0,.602,.145],winter);
    for(const d of [-1,1]) {
      const spread=winter?.17:.216;
      leg(p,[d*.108,.126,.041],[d*spread,.295,-.175],[d*(spread+.016),.099,-.424],winter?c.navy:c.slate,winter?c.ember:c.cream);
      arm(p,[d*.166,.438,.16],[d*.26,.26,.187],[d*.299,.115,winter?.039:-.02],jacket,winter?c.teal:c.skin);
    }
    if(winter){
      taper(p,c.cream,[0,.489,.156],[0,.532,.152],.095,.086,false,16);
      const scarf=new T.Group(); scarf.position.set(.065,.496,.235);p.add(scarf);flutter.push(scarf);
      skinPanel(scarf,c.gold,[[0,0,0],[.073,-.01,.015],[-.019,-.04,.27],[.073,-.01,.015],[.05,-.045,.30],[-.019,-.04,.27]]);
    }
  }
  for(const [parent,sets] of buckets){
    for(let i=0;i<2;i++) {
      const raw=sets[i];if(!raw.length)continue;
      const geometry=new T.BufferGeometry(), buf=new T.InterleavedBuffer(new Float32Array(raw),9);
      for(const [attr,offset] of [['position',0],['normal',3],['color',6]])
        geometry.setAttribute(attr,new T.InterleavedBufferAttribute(buf,3,offset));
      const mesh=new T.Mesh(geometry,i?metalMat:softMat);
      mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
    }
  }
  buckets.clear();
  function update(dt,state={}) {
    const {speed=0,steer=0,time=0,air=0,action=0}=state;
    const active=Number(action)||0, velocity=Math.max(0,speed);
    steeringTilt+=(Math.max(-1,Math.min(1,steer))-steeringTilt)*(1-Math.exp(-8*dt));
    rig.rotation.z=-steeringTilt*(mode==='glider'?.29:mode==='bike'?.14:.075);
    if(mode==='bike') {
      phase+=dt*(active?7:1.3)*Math.min(1,velocity/2);
      for(const w of wheels)w.rotation.x-=velocity*dt/.352;
      for(let i=0;i<2;i++) {
        const a=phase+i*Math.PI,b=bikeFeet[i];
        pedals[i].rotation.x=a;
        const fy=.393-.105*Math.cos(a)+.043,fz=.065-.105*Math.sin(a);
        const hy=.985,hz=.18;
        const dy=fy-hy,dz=fz-hz,dist=Math.hypot(dy,dz);
        const frac=(.336**2-.344**2+dist**2)/(2*dist);
        const off=Math.sqrt(Math.max(0,.336**2-frac**2));
        const ky=hy+(dy*frac-dz*off)/dist,kz=hz+(dz*frac+dy*off)/dist;
        b.upper.position.set(b.x,hy,hz);b.upper.rotation.x=Math.atan2(-(kz-hz),-(ky-hy));
        b.lower.position.set(b.x,ky,kz);b.lower.rotation.x=Math.atan2(-(fz-kz),-(fy-ky));
        b.shoe.position.set(b.x,fy,fz);
      }
      rig.rotation.x=Math.sin(phase*2)*.006;
    } else if(mode==='glider') {
      rig.rotation.x=(active?.07:0)+Math.sin(time*1.65)*.012;
      if(controlBar)controlBar.position.x=steeringTilt*.08;
    } else {
      rig.rotation.y=steeringTilt*(mode==='lid'?.23:.08);
      rig.rotation.x=(active?-.045:0)+Math.sin(time*velocity*1.5)*Math.min(velocity*.0007,.012)*(air?0:1);
    }
    for(let i=0;i<flutter.length;i++) flutter[i].rotation.x=Math.sin(time*12+i*1.6)*.12+Math.sin(time*18)*.055;
  }
  update(0);
  return {group,update};
}
