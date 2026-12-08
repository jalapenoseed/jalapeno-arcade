export function groundShader(shader, turf, snow){
 shader.uniforms.uTurf={value:turf};
 shader.uniforms.uSnow=snow;
 shader.vertexShader='varying vec3 groundPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPos=position;');
 shader.fragmentShader='varying vec3 groundPos; uniform sampler2D uTurf; uniform float uSnow;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec3 c=diffuseColor.rgb;
  float turfMask=smoothstep(-.015,.035,c.g-max(.89*c.r,c.b*1.05));
  float range=distance(groundPos,cameraPosition);
  float a=texture2D(uTurf,groundPos.xz*.36).r-.5;
  float b=texture2D(uTurf,mat2(.8,.6,-.6,.8)*groundPos.xz*.69).r-.5;
  float grain=(a*.86+b*.28)*turfMask*(1.-smoothstep(7.,42.,range));
  diffuseColor.rgb=c*clamp(1.+grain*1.56,.48,1.65);
  float light=dot(c,vec3(.29,.59,.12));
  float cover=clamp(.54+turfMask*.37+(a+b)*.22,0.,1.);
  vec3 winter=mix(vec3(.38,.47,.54),vec3(.94,.96,.95),clamp(light*2.+.26+grain*.4,0.,1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,winter,uSnow*cover);`);
}

export function addPhotoSky(T,world,texture,snow){
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{uPhoto:{value:texture},uSnow:snow},
  vertexShader:'varying vec3 skyDir;void main(){skyDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 skyDir;uniform sampler2D uPhoto;uniform float uSnow;
  void main(){vec3 d=normalize(skyDir);vec2 uv=vec2(fract(atan(d.x,d.z)/6.2831853+.5),clamp(asin(d.y)/1.5707963,0.,1.));
   vec3 c=texture2D(uPhoto,uv).rgb;float gray=dot(c,vec3(.30,.59,.11));
   gl_FragColor=vec4(mix(c,mix(vec3(gray),vec3(.72,.77,.82),.39),uSnow*.9),1.);
   #include <colorspace_fragment>
  }`});
 const sky=new T.Mesh(new T.SphereGeometry(3150,48,18),material);sky.renderOrder=-10;sky.frustumCulled=false;world.add(sky);return sky;
}
