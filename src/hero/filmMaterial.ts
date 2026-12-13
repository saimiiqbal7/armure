import * as THREE from 'three'

/** Ring buffer size for impact ripples (prototype: MAXH). */
export const MAXH = 10

/**
 * Armure film shader. GLSL is ported from reference/index.html unchanged, plus one addition (uScan, a gold scan band):
 * sweep from front to back with a gold leading edge, fresnel sheen, gold impact ripples.
 */
export function createFilmMaterial() {
  const hitArr: THREE.Vector4[] = []
  for (let i = 0; i < MAXH; i++) hitArr.push(new THREE.Vector4(0, -99, 0, -99))

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uP: { value: 0 },
      uT: { value: 0 },
      uHits: { value: hitArr },
      uCam: { value: new THREE.Vector3() },
      uInf: { value: 0.01 },
      uFront: { value: 2.5 },
      uBack: { value: -2.5 },
      // added for the page's car moment: x position of a gold scan band (-99 = off)
      uScan: { value: -99 },
    },
    vertexShader: `uniform float uInf;varying vec3 vW;varying vec3 vN;
    void main(){vec4 w=modelMatrix*vec4(position+normal*uInf,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uScan;uniform float uP;uniform float uT;uniform vec4 uHits[${MAXH}];uniform vec3 uCam;uniform float uFront;uniform float uBack;varying vec3 vW;varying vec3 vN;
    void main(){
      float front=mix(uFront+.1,uBack-.1,uP);
      float d=vW.x-front;
      if(d<0.)discard;
      vec3 V=normalize(uCam-vW);
      float fr=pow(1.-abs(dot(V,normalize(vN))),3.);
      float edge=exp(-d*14.)*step(uP,.999);
      float sheen=.5+.5*sin(vW.x*3.-uT*1.5+vW.y*2.);
      vec3 col=vec3(.75,.88,1.)*(.05+fr*.5+sheen*.05);
      float a=.05+fr*.3;
      col+=vec3(1.,.82,.35)*edge*1.4;a+=edge*.8;
      for(int i=0;i<${MAXH};i++){
        float t=uT-uHits[i].w;
        if(t>0.&&t<1.4){
          float r=distance(vW,uHits[i].xyz);
          float ring=exp(-pow((r-t*1.3)*9.,2.))*exp(-t*2.6);
          float core=exp(-r*12.)*exp(-t*6.);
          col+=vec3(1.,.8,.3)*(ring*1.6+core*2.5);a+=ring*.7+core;
        }
      }
      float sc=exp(-pow((vW.x-uScan)*9.,2.));col+=vec3(1.,.82,.35)*sc*1.6;a+=sc*.7;
      gl_FragColor=vec4(col,clamp(a,0.,1.));
    }`,
  })
  return { material, hitArr }
}
