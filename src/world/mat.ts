/** Small additions to the standard materials: see-through walls, edge light, wet ground, wind, dirt, and wheels that turn. */
import * as THREE from 'three';
/** Where the player is, so tall things between the camera and the player become see-through. */
export const eye = { value: new THREE.Vector3() };
/** Seconds, for wind and ripples. */
export const clock = { value: 0 };
/** 0 dry .. 1 raining. */
export const rainy = { value: 1 };
/** Colour of the light that catches the edges of people and cars. */
export const edge = { value: new THREE.Color('#8fb0ff') };
export interface Style { see?: boolean; rim?: number; wind?: boolean; wet?: boolean; dirt?: boolean; weave?: boolean; flake?: boolean; leaf?: boolean; wheel?: boolean }
// phones have no picture filter, so their colours are finished right here
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 c=ACESFilmicToneMapping(color); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.3),0.); c*=mix(vec3(.88,.95,1.1),vec3(1.05,1.01,.95),smoothstep(.02,.5,l)); return saturate(pow(c,vec3(1.13))*1.07); }`);
const NOISE = `float hs(vec2 p){p=fract(p*vec2(.1234,.4562));p+=dot(p,p+45.32);return fract(p.x*p.y*91.7);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}`;
export function style<M extends THREE.Material>(m: M, o: Style): M {
  if (o.wheel) m.userData.wh = new THREE.Vector2();
  m.customProgramCacheKey = () => JSON.stringify(o);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uEye: eye, uT: clock, uWet: rainy, uEdge: edge }); if (o.wheel) s.uniforms.uWh = { value: m.userData.wh };
    let v = s.vertexShader, f = s.fragmentShader; const vs = (a: string, b: string) => { v = v.replace(`#include <${a}>`, `#include <${a}>\n${b}`); }, fs = (a: string, b: string, before = false) => { f = f.replace(`#include <${a}>`, before ? `${b}\n#include <${a}>` : `#include <${a}>\n${b}`); };
    vs('common', `varying vec3 vW; varying vec3 vO; uniform float uT;${o.wheel ? 'attribute vec4 whl; uniform vec2 uWh; vec3 whT(vec3 p){ float a=cos(uWh.x),b=sin(uWh.x); p.xy=vec2(a*p.x+b*p.y,a*p.y-b*p.x); if(whl.w>.5){ float c=cos(uWh.y),d=sin(uWh.y); p.xz=vec2(c*p.x-d*p.z,d*p.x+c*p.z); } return p; }' : ''}`);
    if (o.wheel) vs('beginnormal_vertex', 'if(whl.w>-.5) objectNormal=whT(objectNormal);');
    vs('begin_vertex', `vO=position;${o.wheel ? 'if(whl.w>-.5) transformed=whT(position-whl.xyz)+whl.xyz;' : ''}
      ${o.wind ? 'float sway=max(0.,position.y-1.2)*.032; transformed.x+=sin(uT*1.7+position.x*.35+position.z*.21)*sway+sin(uT*4.3+position.x*2.+position.y*2.6)*.018; transformed.z+=cos(uT*1.3+position.z*.31)*sway;' : ''}
      #ifdef USE_INSTANCING
      vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #else
      vW=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif`);
    fs('common', `varying vec3 vW; varying vec3 vO; uniform vec3 uEye; uniform float uT; uniform float uWet; uniform vec3 uEdge;\n${NOISE}`);
    if (o.see) f = f.replace('void main() {', `void main() {
      vec3 dd=uEye-cameraPosition; float tt=clamp(dot(vW-cameraPosition,dd)/dot(dd,dd),0.,1.);
      if(vW.y>1.5&&tt<.985&&length(vW-(cameraPosition+dd*tt))<5.5&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<1.5&&mod(floor(gl_FragCoord.x),2.)+mod(floor(gl_FragCoord.y),2.)>.5) discard;`);
    if (o.dirt) fs('color_fragment', 'diffuseColor.rgb*=(.86+.2*vn(vW.xz*1.3+vW.y*.9))*(.93+.12*vn(vW.xy*6.+vW.z*6.))*mix(.68,1.,smoothstep(0.,1.1,vW.y+.25*vn(vW.xz*2.)));');
    if (o.weave) fs('color_fragment', 'diffuseColor.rgb*=.95+.08*vn(vO.zy*vec2(70.,46.)+vO.x*40.);');
    if (o.leaf) fs('color_fragment', 'float lf=vn(vO.xz*5.2+vO.y*3.1)*.6+vn(vO.zy*11.+vO.x*7.)*.4; diffuseColor.rgb*=.5+lf*1.05;');
    if (o.wet) {
      fs('map_fragment', `float mac=vn(vW.xz*.055+3.)*.6+vn(vW.xz*.31)*.4; diffuseColor.rgb*=.72+.52*mac; diffuseColor.rgb*=mix(1.,.8,uWet);`);
      fs('roughnessmap_fragment', `float low=1.-smoothstep(.56,.74,texelRoughness.g); float pn=vn(vW.xz*.15+7.)*.6+vn(vW.xz*.43+1.7)*.3+vn(vW.xz*1.7)*.1, pud=smoothstep(.6,.625,pn)*low*(.3+.7*uWet), lip=smoothstep(.585,.6,pn)*(1.-smoothstep(.625,.65,pn))*low;
        diffuseColor.rgb*=1.-.62*pud; diffuseColor.rgb*=1.+.22*lip; roughnessFactor=mix(roughnessFactor*mix(1.,.72,uWet*low),.09,pud);
        float rp=(vn(vec2(vW.x*2.,vW.z*2.4+uT*1.1))-.5)*(.25+uWet*.5); float col=vW.x*.8+rp*.24; vec3 rf=mix(vec3(1.,.6,.24),vec3(.25,.6,1.),step(.5,hs(vec2(floor(col),floor(vW.z*.035))))); rf=mix(rf,vec3(1.,.32,.72),step(.8,hs(vec2(floor(col)+9.,3.))));
        float cl=fract(col)-.5; vec3 mirror=(vec3(.02,.035,.09)+rf*exp(-cl*cl*17.)*(.25+.75*vn(vec2(floor(col)*3.,vW.z*.22)))*step(.42,hs(vec2(floor(col)+3.,floor(vW.z*.035)))))*pud;`);
      fs('opaque_fragment', 'outgoingLight+=mirror*.2;', true);
    }
    if (o.flake) fs('color_fragment', 'diffuseColor.rgb*=.94+.13*hs(floor(vO.xz*90.)+floor(vO.y*90.));');
    if (o.rim) fs('opaque_fragment', `{ float fr=1.-saturate(dot(normalize(vViewPosition),normal)); outgoingLight+=uEdge*(diffuseColor.rgb*.7+.12)*pow(fr,2.6)*${o.rim.toFixed(2)}; }`, true);
    s.vertexShader = v; s.fragmentShader = f;
  };
  return m;
}
export const seeThrough = <M extends THREE.Material>(m: M): M => style(m, { see: true });
