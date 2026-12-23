/* Castaway – mobile 3D. Coordinates are east, height, south.
   All scenery, units and equipment are generated locally. No remote assets. */
(()=>{
'use strict'
const TAU=2*Math.PI, sin=Math.sin,cos=Math.cos, identity=[1,0,0,0,0,1,0,0,0,0,1,0]
const colors=new Map(),circles=new Map()
function pigment(s) {
 if(colors.has(s))return colors.get(s)
 let hot=s[0]==='!',hex=s.replace(/^!?#/,'')
 if(hex.length===3)hex=hex.split('').map(k=>k+k).join('')
 const n=Number.parseInt(hex,16)
 const c=[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255,hot?1:0]
 colors.set(s,c);return c
}
function point(m,x,y,z){
 return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]]
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function unit(a){const n=Math.hypot(...a)||1;return [a[0]/n,a[1]/n,a[2]/n]}
function circle(sides){
 if(!circles.has(sides)){
  const s=[];for(let i=0;i<=sides;i++)s.push([cos(i*TAU/sides),sin(i*TAU/sides)])
  circles.set(sides,s)
 }
 return circles.get(sides)
}
class Mesh{
 constructor(capacity=2048){this.buf=new Float32Array(capacity*21);this.stack=[];this.reset()}
 reset(){this.used=0;this.m=identity;this.stack.length=0;this.material=0;this.smooth=false}
 data(){return this.buf.subarray(0,this.used)}
 append(worldVertices){
  const end=this.used+worldVertices.length
  if(end>this.buf.length){
   const bigger=new Float32Array(Math.max(this.buf.length*2,end))
   bigger.set(this.buf);this.buf=bigger
  }
  this.buf.set(worldVertices,this.used);this.used=end
 }
 push(x,y,z,yaw=0,scale=1,pitch=0,roll=0){
  const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),f=sin(roll)
  const q=[a*e+b*d*f,b*d*e-a*f,b*c,c*f,c*e,-d,a*d*f-b*e,b*f+a*d*e,a*c]
  const m=this.m,v=new Array(12)
  for(let i=0;i<12;i+=4){
   for(let j=0;j<3;j++)v[i+j]=(m[i]*q[j]+m[i+1]*q[j+3]+m[i+2]*q[j+6])*scale
   v[i+3]=m[i]*x+m[i+1]*y+m[i+2]*z+m[i+3]
  }
  this.stack.push(m);this.m=v
 }
 pop(){if(!this.stack.length)throw Error('Unbalanced model');this.m=this.stack.pop()}
 vertex(p,c){
  let i=this.used,b=this.buf,m=this.m
  if(i+7>b.length){const bigger=new Float32Array(2*b.length);bigger.set(b);b=this.buf=bigger}
  const x=p[0],y=p[1],z=p[2]
  b[i++]=m[0]*x+m[1]*y+m[2]*z+m[3];b[i++]=m[4]*x+m[5]*y+m[6]*z+m[7];b[i++]=m[8]*x+m[9]*y+m[10]*z+m[11]
  b[i++]=c[0];b[i++]=c[1];b[i++]=c[2];b[i++]=c[3]||(this.smooth?7:this.material);this.used=i
 }
 tri(a,b,d,s){const c=pigment(s);this.vertex(a,c);this.vertex(b,c);this.vertex(d,c)}
 quad(a,b,c,d,s){this.tri(a,b,c,s);this.tri(a,c,d,s)}
 box(x,y,z,w,h,d,s,yaw=0){
  const vx=cos(yaw)*w*.5,vz=-sin(yaw)*w*.5,ux=sin(yaw)*d*.5,uz=cos(yaw)*d*.5
  const pts=[[x-vx-ux,y-h*.5,z-vz-uz],[x+vx-ux,y-h*.5,z+vz-uz],[x+vx+ux,y-h*.5,z+vz+uz],[x-vx+ux,y-h*.5,z-vz+uz]]
  const top=pts.map(([a,b,c])=>[a,b+h,c])
  for(let i=0;i<4;i++){let j=(i+1)&3;this.quad(pts[i],pts[j],top[j],top[i],s)}
  this.quad(...pts,s);this.quad(...top,s)
 }
 cylinder(a,b,ra,rb,x,z,s,sides){
  const coords=circle(sides)
  let A,B
  for(const [u,v] of coords){
   const l=x[0]*u+z[0]*v,m=x[1]*u+z[1]*v,n=x[2]*u+z[2]*v
   const p=[a[0]+l*ra,a[1]+m*ra,a[2]+n*ra],q=[b[0]+l*rb,b[1]+m*rb,b[2]+n*rb]
   if(A){
    if(ra){this.tri(A,p,q,s);this.tri(a,p,A,s)}
    if(rb){this.tri(q,B,A,s);this.tri(b,B,q,s)}
   }
   A=p;B=q
  }
 }
 tube(x,y,z,ra,rb,h,s,sides=8,yaw=0){this.cylinder([x,y-h/2,z],[x,y+h/2,z],ra,rb,[cos(yaw),0,-sin(yaw)],[sin(yaw),0,cos(yaw)],s,sides)}
 beam(a,b,r,s,sides=5){
  const dir=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),x=unit(cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0]))
  this.cylinder(a,b,r,r,x,cross(dir,x),s,sides)
 }
 ball(x,y,z,rx,ry,rz,s,sides=7,rings=4){
  let prev=null
  for(let j=0;j<=rings;j++){
   const q=(j/rings-.5)*Math.PI,h=y+sin(q)*ry,l=cos(q)
   const row=circle(sides).map(([a,b])=>[x+a*l*rx,h,z+b*l*rz])
   if(prev)for(let k=0;k<sides;k++){
    if(j!==1)this.tri(prev[k],row[k+1],prev[k+1],s)
    if(j!==rings)this.tri(row[k],row[k+1],prev[k],s)
   }
   prev=row
  }
 }
}
const tide=b=>Sim.high(b.t)?.48:0
function elevation(b,x,z){return Math.max(tide(b),Island3D.height(x,z,b.map))}
function camera(cam,W,H) {
 const yaw=cam.yaw??0, pitch=cam.pitch??.97
 const a=sin(yaw),c=cos(yaw),s=sin(pitch),d=cos(pitch)
 const right=[c,0,-a],up=[-a*s,d,-c*s],eye=[a*d,s,c*d],p=[cam.x,cam.height??.72,cam.y]
 return {p,eye,right,up,scale:[W/(2*cam.z),H/(2*cam.z),130],W,H,zoom:cam.z}
}
function screen(C,x,h,z){
 const dx=x-C.p[0],dz=z-C.p[2]
 return {x:C.W/2+C.zoom*(dx*C.right[0]+dz*C.right[2]),y:C.H/2-C.zoom*(C.up[0]*dx+(h-C.p[1])*C.up[1]+C.up[2]*dz)}
}
function inverse(C,dx,dy,y=0){
 const a=dx/C.zoom,b=(dy/C.zoom+C.up[1]*y)/C.eye[1]
 return {x:a*C.right[0]-b*C.right[2],y:a*C.right[2]+b*C.right[0]}
}
function unproject(C,b,X,Y){
 let v,h=C.p[1]
 for(let i=0;i<5;i++){
  v=inverse(C,X-C.W/2,Y-C.H/2,h-C.p[1])
  v.x+=C.p[0];v.y+=C.p[2]
  h=elevation(b,v.x,v.y)
 }
 return v
}
const sun=unit([-.66,.95,.37]),axis=unit(cross([0,1,0],sun))
const light={p:[40,0,19],eye:sun,right:axis,up:cross(sun,axis),scale:[52,42,110]}
function matrix(C) {
 const m=new Float32Array(16)
 ;[C.right,C.up,C.eye].forEach((a,i)=>{
  for(let j=0;j<3;j++)m[j*4+i]=a[j]*(i===2?-1:1)/C.scale[i]
  m[12+i]=-(m[i]*C.p[0]+m[4+i]*C.p[1]+m[8+i]*C.p[2])
 })
 m[15]=1;return m
}

const vert=`#version 300 es
precision highp float;
layout(location=0) in vec3 pt;
layout(location=1) in vec4 paint;
uniform mat4 vp;
uniform float time;
uniform float sea;
out highp vec3 pos;
out highp vec4 dye;
flat out highp int surface;
out highp vec3 softNormal;
void main(){
  pos=pt;dye=paint;softNormal=vec3(0.);
  if(paint.a>=10.){
    float key=paint.a-10.;
    vec2 v=vec2(mod(key,2048.),floor(key/2048.))/2047.*2.-1.;
    vec3 N=vec3(v,1.-abs(v.x)-abs(v.y));
    if(N.z<0.)N.xy=(1.-abs(N.yx))*sign(N.xy);
    softNormal=normalize(N);
    dye.a=7.;
  }
  // Surface IDs are categorical. Interpolating them can switch the shader
  // at individual pixels on mobile drivers, exposing the triangle grid.
  surface=int(dye.a+.5);
  if(paint.a==2.) {
    pos.y+=sea+.036*sin(pt.x*1.72+pt.z*2.2+time*1.48)+.034*cos(pt.x*.89-pt.z*3.1-time*1.8);
  }
  gl_Position=vp*vec4(pos,1.);
}`
const depth=`#version 300 es
precision highp float;
in highp vec4 dye;
flat in highp int surface;
void main(){if(surface==6)discard;}`
const frag=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in highp vec3 pos;
in highp vec3 softNormal;
in highp vec4 dye;
flat in highp int surface;
uniform mat4 lightVP;
uniform sampler2DShadow shadows;
uniform sampler2D sight;
uniform vec3 eye;
uniform vec3 sun;
uniform vec3 center;
uniform float time;
uniform float sea;
uniform float night;
uniform float storm;
uniform vec3 fires[3];
uniform vec3 reefs[8];
uniform vec2 view;
uniform float shadowPixel;
uniform float detail;
out vec4 color;
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float shade(vec3 N){
 vec4 xyz=lightVP*vec4(pos+N*.032,1.);
 vec3 u=xyz.xyz*.5+.5;u.z-=.00027;
 if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 1.;
 vec2 k=vec2(shadowPixel*1.08,0.);
 float core=texture(shadows,u);
 float edge=.25*(texture(shadows,u+k.xyy)+texture(shadows,u-k.xyy)+texture(shadows,u+k.yxy)+texture(shadows,u-k.yxy));
 if(detail<.5||edge==core)return mix(edge,core,.28);
 vec2 a=vec2(.95,1.38)*shadowPixel;
 return core*.21+edge*.47+.08*(texture(shadows,u+a.xyy*vec3(1.,1.,0.))+texture(shadows,u-a.xyy*vec3(1.,1.,0.))+texture(shadows,u+vec3(a.y,-a.x,0.))+texture(shadows,u-vec3(a.y,-a.x,0.)));
}
void main(){
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
 if(surface==7&&dot(softNormal,softNormal)>.05){
  vec3 sn=normalize(softNormal);
  n=normalize(mix(n,dot(sn,n)<0.?-sn:sn,.91));
 }
 vec2 q=pos.xz;
 vec2 mask=texture(sight,clamp(q/vec2(80,48),0.,1.)).rg;
 float ao=mask.g;
 float light=shade(n);
 float m=clamp(.5+.5*n.y,0.,1.);
 float diff=max(dot(n,sun),0.)*light;
 vec3 col=dye.rgb*(mix(vec3(.34,.34,.36),vec3(.61,.68,.76),m)+diff*vec3(.76,.685,.49));
 vec2 uv=vec2(q.x+.71*q.y,pos.y*1.17+.54*q.y-.36*q.x);
 float slope=abs(n.y);
 float pix=max(length(dFdx(pos)),length(dFdy(pos)));
 float hi=detail*(1.-smoothstep(.046,.145,pix));
 float spec=pow(max(dot(reflect(-sun,n),eye),0.),16.);
 col+=spec*vec3(.067,.061,.046)*light;
 if(surface==0){
  vec2 wood=mix(uv,vec2(q.x,q.y*.84+pos.y*.63),slope);
  float wear=noise(uv*6.7)*.63+noise(wood*vec2(4.1,39.))*.37;
  float grain=noise(wood*vec2(18.,78.)+wear*2.);
  col*=.79+wear*.41+hi*.14*(grain-.5);
  float contact=clamp((pos.y-.67)*1.4,0.,1.);
  col*=1.-ao*.35*(1.-contact);
  col+=vec3(.018,.015,.009)*smoothstep(.6,.87,wear);
 }
 if(surface==7){
  float rim=pow(1.-max(0.,dot(eye,n)),3.);
  float edgeLight=pow(max(0.,dot(n,normalize(eye+sun))),28.);
  float nap=noise(uv*77.)-.5;
  float skin=smoothstep(.06,.23,dye.r-dye.g);
  vec3 warmth=vec3(.069,.026,.015)*skin*(1.-diff)*(.6+.4*light);
  col=col*(.97+.086*nap)+warmth+vec3(.056,.076,.094)*rim+vec3(.055,.044,.033)*edgeLight*light;
  col*=.79+.21*smoothstep(.68,1.11,pos.y);
 }
 if(surface==4){
  vec2 leaf=vec2(q.x+pos.y*.37,q.y-pos.y*.81)*8.5;
  float shape=noise(leaf*.68),tuft=noise(leaf*1.81+shape*.6);
  float glint=noise(leaf*4.1);
  float foliage=shape*.39+tuft*.41+glint*.2;
  col=mix(col,dye.rgb*vec3(.83,.91,.64),.19);
  col*=.58+foliage*.82;
  col+=vec3(.18,.168,.065)*smoothstep(.51,.82,foliage)*light;
  col*=vec3(.93,.94,.95)*(.89+.11*smoothstep(.68,2.2,pos.y));
 }
 if(surface==5){
  float veins=noise(uv*4.3+noise(uv*8.7)*.8);
  col*=.77+.38*veins+.14*noise(uv*42.);
  col+=vec3(.055,.054,.041)*smoothstep(.63,.8,veins);
  col=mix(col,col*vec3(.68,.83,.6),smoothstep(.48,.79,noise(q*3.1))*slope);
 }
 if(surface==3){
  float turf=noise(q*2.03);
  float clump=noise(q*5.8+vec2(turf*.9));
  float grit=noise(q*vec2(14.,18.)+clump);
  float fibers=noise(mat2(32.,13.,-9.,45.)*q+vec2(turf*3.1,grit));
  float chlorophyll=smoothstep(-.12,.085,dye.g-dye.r);
  float fleck=(turf-.5)*.128+(clump-.5)*.15+(grit-.5)*.138;
  col*=1.+fleck*(.73+.48*chlorophyll)+hi*(fibers-.5)*.152;
  col=mix(col,col*vec3(.82,.978,.76),chlorophyll*.38);
  col+=vec3(.056,.041,.016)*smoothstep(.57,.79,clump*.63+fibers*.37)*chlorophyll;
  col=mix(col,vec3(dot(col,vec3(.36,.51,.13))),.18)*vec3(1.,.956,.969);
  col*=1.-.61*ao;
  float wet=1.-smoothstep(sea+.035,sea+.53,pos.y);
  col=mix(col,col*vec3(.67,.75,.79)+.065*spec,wet);
 }
 if(surface==2){
  float g=noise(vec2(q.x*.76,q.y*1.32+time*.41))+.49*noise(q*vec2(3.1,5.4)-time*.53);
  float coast=pos.z-(30.-sea*(4./.48));
  for(int j=0;j<8;j++)if(reefs[j].z>0.)coast=min(coast,(length(reefs[j].xy-q)-reefs[j].z*.84)*2.2);
  float depth=smoothstep(-.5,8.,coast+g);
  col=mix(vec3(.15,.51,.51),vec3(.019,.167,.24),depth)+g*.053;
  col+=.48*spec*vec3(.9,1.,1.);
  float ridge=sin(coast*5.+g*4.+time*1.9);
  float foam=1.-smoothstep(-.22,.67,coast-g*.77+ridge*.28);
  foam+=smoothstep(.57,1.,ridge)*(1.-smoothstep(0.,4.,coast))*.4;
  foam+=.43*smoothstep(1.13,1.45,g);
  col=mix(col,vec3(.8,.91,.88),clamp(foam,0.,1.));
  col*=.66+.34*light;
  col*=1.-.4*ao;
 }
 float cloud=noise(q*.082+time*.019);
 col*=.91+.115*cloud;
 col=mix(col,col*vec3(.64,.74,.84)+vec3(.02,.036,.05),storm);
 col=mix(col,col*vec3(.36,.51,.7)+vec3(.012,.036,.082),night);
 for(int j=0;j<3;j++) {
   float d=length(q-fires[j].xy);
   col+=vec3(1.,.42,.09)*(.24+night*.65)*max(0.,1.-d*.39)*fires[j].z;
 }
 float opacity=1.;
 if(surface==6){
  float density=noise(uv*8.+vec2(time*.08,-time*.37))*.66+noise(uv*18.-time*.5)*.34;
  opacity=(.026+.128*density)*(.28+.72*abs(dot(n,eye)));
  col=dye.rgb*mix(vec3(1.05,1.02,.99),vec3(.48,.53,.57),night)*(.85+.3*density);
 }
 if(surface==1) col=dye.rgb*(1.1+.08*sin(time*5.+pos.x));
 float fog=mask.r;
 col+=vec3(.21,.086,.017)*night*ao*smoothstep(.4,1.,pos.y);
 float lim=min(min(q.x,80.-q.x),min(q.y,48.-q.y));
 fog=mix(.48,fog,smoothstep(-1.,1.,lim));
 vec3 mist=vec3(.036,.095,.126)+.08*col+.045*cloud;
 col=mix(mix(mist,col*vec3(.4,.54,.61),.69),col,smoothstep(.04,.98,fog));
 float distanceHaze=smoothstep(15.,46.,-dot(pos-center,eye));
 col=mix(col,mix(vec3(.5,.63,.68),vec3(.17,.25,.34),night),distanceHaze*.68);
 vec2 st=gl_FragCoord.xy/view-.5;
 col*=1.04-.35*dot(st,st);
 col=(col-.32)*1.055+.32;
 color=vec4(col,opacity);
}`
function fixed(map,low=false){
 const earth=new Mesh(low?136000:275000)
 earth.material=3;Island3D.terrain(earth,map,low)
 earth.material=0
 Farm3D.fields(earth,map,low)
 earth.material=0
 for(const x of [21,59]){
  earth.push(x,-.09,31,x===21?-.48:Math.PI+.38,.95)
  Structures3D.wreck(earth,0);earth.pop()
 }
 if(earth.stack.length)throw Error('Unclosed terrain transform')
 const water=new Mesh(11000)
 water.material=2
 for(let z=24;z<86;z+=low?2:1)for(let x=-42;x<122;x+=low?2:1){
  const d=low?2:1
  water.quad([x,0,z],[x+d,0,z],[x+d,0,z+d],[x,0,z+d],'#1d4d58')
 }
 return {earth,water}
}
const fogW=320,fogH=192
function visibility(b,side,full=false){
 const a=new Uint8Array(fogW*fogH)
 if(full){a.fill(255);return a}
 for(const u of [...b.units,...b.buildings]){
  if(u.s!==side)continue
  const r=Sim.sight(b,u)*4,x=u.x*4,z=u.y*4
  for(let j=Math.max(0,Math.floor(z-r));j<=Math.min(fogH-1,z+r);j++){
   const dy=(z-j)**2
   for(let k=Math.max(0,Math.floor(x-r));k<=Math.min(fogW-1,x+r);k++){
    const v=Math.max(0,Math.min(255,(1-((x-k)**2+dy)/(r*r))*580))
    if(v>a[j*fogW+k])a[j*fogW+k]=v
   }
  }
 }
 return a
}
// Red stores line of sight. Green stores a local occlusion field for soft ground contact.
// It is derived exclusively from the same visible entities used to draw this side.
function fieldTexture(b,side,full=false){
 const sight=visibility(b,side,full),a=new Uint8Array(sight.length*2)
 for(let i=0;i<sight.length;i++)a[i*2]=sight[i]
 function stamp(x,z,rx,rz,intensity){
  x*=4;z*=4;rx*=4;rz*=4
  const l=Math.max(0,Math.floor(x-rx)),u=Math.min(fogW,Math.ceil(x+rx))
  for(let j=Math.max(0,Math.floor(z-rz));j<Math.min(fogH,z+rz);j++){
   const y=((j+.5-z)/rz)**2
   for(let i=l;i<u;i++){
    const f=1-y-((i+.5-x)/rx)**2
    if(f<=0)continue
    const k=2*(fogW*j+i)+1
    a[k]=Math.max(a[k],Math.min(255,intensity*f*f))
   }
  }
 }
 for(const u of b.buildings)stamp(u.x,u.y,3.72,3.3,u.left?181:320)
 for(const u of b.units){
  const ship=Sim.units[u.k]?.class==='Ship'
  stamp(u.x,u.y,ship?2.5:.94,ship?1.77:.7,228)
 }
 for(const u of Sim.rocks(b.map))stamp(u.x,u.y,u.r+1.8,u.r+1.65,255)
 for(const u of b.fires)stamp(u.x,u.y,2.16,1.74,191)
 for(const x of [21,59])stamp(x,31,4.9,2.2,241)
 return a
}
// Octahedral encoding fits the quantized normal into the spare material channel.
// Shared vertices are welded within a single moving model, never across two soldiers.
// Reuse a sparse table with generation stamps. Store the table offset directly
// in the material lane until the second pass. This avoids allocating one array
// per unique vertex across a crowd, including all its hands and facial detail.
let pool=null
function smoothModel(g,start){
 const d=g.buf
 if(g.used===start)return
 const n=(g.used-start)/7
 if(!pool||pool.size<n*1.5){
  const size=2**Math.ceil(Math.log2(Math.max(2048,n*1.5)))
  pool={size,epoch:0,stamp:new Uint32Array(size),key:new Float64Array(size),
    x:new Float64Array(size),y:new Float64Array(size),z:new Float64Array(size),
    list:new Uint32Array(size),code:new Uint32Array(size)}
 }
 const {size,stamp,key,x:xx,y:yy,z:zz,list,code}=pool
 if(pool.epoch===4294967295){stamp.fill(0);pool.epoch=0}
 const mask=size-1,epoch=++pool.epoch
 let count=0
 for(let i=start;i<g.used;i+=21){
  if(d[i+6]!==7)continue
  const ax=d[i+7]-d[i],ay=d[i+8]-d[i+1],az=d[i+9]-d[i+2]
  const bx=d[i+14]-d[i],by=d[i+15]-d[i+1],bz=d[i+16]-d[i+2]
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx
  for(let j=i;j<i+21;j+=7){
   const a=Math.round(d[j]*4096),b=Math.round(d[j+1]*4096),c=Math.round(d[j+2]*4096)
   const k=a*17179869184+b*262144+c
   let p=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))&mask
   while(stamp[p]===epoch&&key[p]!==k)p=(p+1)&mask
   if(stamp[p]!==epoch){
    stamp[p]=epoch;key[p]=k;xx[p]=x;yy[p]=y;zz[p]=z;list[count++]=p
   }else{xx[p]+=x;yy[p]+=y;zz[p]+=z}
   d[j+6]=-p-1
  }
 }
 for(let i=0;i<count;i++){
  const j=list[i]
  const scale=1/(Math.abs(xx[j])+Math.abs(yy[j])+Math.abs(zz[j])||1)
  let x=xx[j]*scale,y=yy[j]*scale
  if(zz[j]<0){const t=x;x=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(t))*(y<0?-1:1)}
  code[j]=10+Math.round((x+1)*1023.5)+2048*Math.round((y+1)*1023.5)
 }
 for(let j=start+6;j<g.used;j+=7)if(d[j]<0)d[j]=code[-d[j]-1]
}
const blend=(a,z,f)=>a+(z-a)*f
const clamp01=x=>Math.max(0,Math.min(1,x))
const ease=x=>x*x*(3-2*x)
const mobileKind=k=>Sim.units[k]?.class
const armored=k=>['Guard','Pike','Axe','Bolt','Ram','Watch'].includes(k)
function particleHit(g,b,event,time,low){
 const {x,y:z,k,from,amount,dead}=event
 const elapsed=(time-event.at)*.001
 if(elapsed<0||elapsed>(dead?1.92:.75))return
 const ship=mobileKind(k)==='Ship',building=!!Sim.buildings[k],siege=mobileKind(k)==='Siege'
 const heavy=building||ship||siege||mobileKind(from?.k)==='Siege'||from?.k==='Bombard'
 const metal=armored(k)&&!heavy
 const dx=x-(from?.x??x-1),dz=z-(from?.y??z),dir=Math.atan2(dz,dx)
 const base=elevation(b,x,z),at=building?1.42:ship?.78:siege?.66:k==='Boar'?.51:1.07
 const count=low?3:heavy?(dead?43:21):metal?15:9
 const power=Math.min(1.75,.59+Math.sqrt(amount)*.12)
 const seed=event.id*7.43+event.tick*5.2
 const rnd=i=>{const a=sin(seed+i*23.48)*5932.86;return a-Math.floor(a)}
 // Chips in the struck material. Their velocities point away from the contact plane.
 if(elapsed<.85){
  const reach=(building?1.15:ship?.72:metal?.36:.15)
  const ox=x-reach*cos(dir),oz=z-reach*sin(dir)
  for(let i=0;i<count;i++){
   const a=dir+(rnd(i)-.5)*(heavy?6.28:4.45),v=(.57+rnd(i+41)*3.7)*power
   const vy=(.29+rnd(i+20)*3.4)*power,life=(.36+rnd(i+72)*.54)*(metal?.56:1)
   if(elapsed>=life)continue
   const xt=ox+v*cos(a)*elapsed,zt=oz+v*sin(a)*elapsed
   const yt=base+at+vy*elapsed-9.85*elapsed*elapsed
   if(yt<base)continue
   const ember=metal||heavy&&i%4===0,fade=1-elapsed/life
   if(ember){
    const l=Math.min(.075*fade,elapsed+.012)
    g.beam([xt,yt,zt],[xt-v*cos(a)*l,yt-l*(vy-19.7*elapsed),zt-v*sin(a)*l],(.005+.011*fade)*power,i%3?'!#ffad49':'!#fff6c5',3)
   }else{
    const rad=(.018+.062*rnd(i+82))*(heavy?1.25:.39)*fade
    const col=ship&&i%2?'#bcdcd8':building&&i%2?'#68625a':i%3?'#996640':'#573827'
    g.push(xt,yt,zt,a,1,elapsed*(8+i),elapsed*(11+i))
    g.box(0,0,0,rad*2.37,rad,rad*.76,col);g.pop()
   }
  }
  if(!low&&(heavy||!metal||amount>16)){
   const old=g.material;g.material=6
   for(let i=0;i<(heavy?9:4);i++){
    const t=elapsed+rnd(i)*.077,r=(heavy?.64:.146)*t*(1.13+rnd(i+7))
    if(t>.59)continue
    g.ball(ox+(.36+rnd(i))*.64*t*cos(i),base+at+(.39+rnd(i+1))*t,oz+.61*t*sin(i),
     r,r*1.32,r,ship?'#bfd3ce':i%2?'#98846a':'#ac9b79',5,3)
   }
   g.material=old
  }
 }
 if(ship&&elapsed<.74&&!low){
  for(let i=0;i<14;i++){
   const a=i*TAU/14,r=1.1+elapsed*(1.08+rnd(i)),f=.74-elapsed
   g.beam([x+r*cos(a),tide(b)+.106,z+r*sin(a)],[x+(r+.2)*cos(a),tide(b)+.1+f*rnd(i)*.76,z+(r+.2)*sin(a)],.047*f,'#eaf9f5',4)
  }
 }
 if(building&&dead){
  const shrink=clamp01((1.92-elapsed)*2.6),spread=clamp01(elapsed*2.7)
  if(!low){
   // Offset individual dust volumes along the footprint as the roof gives way.
   const old=g.material
   g.material=6
   for(let i=0;i<21;i++){
    const a=i*2.399,rad=(.39+.68*rnd(i))*spread*1.88
    const q=(.22+rnd(i+59)*.61)*Math.sin(Math.PI*clamp01((elapsed-rnd(i+12)*.16)/1.4))
    if(q>.005)g.ball(x+cos(a)*rad,base+.11+.79*elapsed+rnd(i+3)*.26,z+sin(a)*rad,q,q*1.12,q,i%3?'#a79881':'#6b6051',6,4)
   }
   g.material=old
  }
  for(let i=0;i<(low?10:34);i++){
   const a=i*2.399,r=(.56+spread*1.41)*rnd(i+50),h=Math.max(.078,.91*rnd(i+77)+elapsed*1.9-7.7*elapsed*elapsed)
   g.push(x+r*cos(a),base+h-.28*(1-shrink),z+r*sin(a),a+Math.min(.48,elapsed)*3,shrink,.24,.34)
   g.box(0,0,0,rnd(i)*.7+.32,.125,.14,i%2?'#654936':'#7c7467');g.pop()
  }
 }
}
function battered(g,b,e,y,t,low){
 const lost=1-e.hp/e.max
 if(lost<.31||e.left)return
 const ship=mobileKind(e.k)==='Ship'
 const r=ship?.65:1.19,base=ship?.47:1.51
 for(let j=0;j<(lost>.69?3:1);j++){
  const a=e.id*2.39+j*2.18,x=e.x+cos(a)*r,z=e.y+sin(a)*r
  const old=g.material
  if(!low){
   g.material=6
   for(let i=0;i<9;i++){
    const f=(t*.49+i/9+j*.19)%1,w=(.12+.44*f)*lost
    g.ball(x+f*f*1.36,y+base+f*2.1,z+.24*f*sin(5*f+t),w,w*1.32,w*.88,i%3?'#443d37':'#7e776a',6,3)
   }
   g.material=old
  }
  if(lost>.51){
   for(let i=0;i<6;i++){
    const h=(.57+.22*sin(t*9+i*3.53)+.22*sin(t*12+i))*lost
    g.tube(x+.18*sin(i),y+base+h*.47,z+.18*cos(i),.12,.008,h,i%2?'!#ff792f':'!#ffd278',5)
   }
  }
 }
}
function missile(g,b,u,z,elapsed){
 const arch=['Sling','Bombard'].includes(u.k),dx=z.x-u.x,dz=z.y-u.y
 const dist=Math.hypot(dx,dz)
 if(dist<.02)return
 const start=elevation(b,u.x,u.y)+(u.k==='Watch'?2.91:u.k==='Bombard'?.42:u.k==='Cutter'?.82:arch?1.38:1.41)
 const end=elevation(b,z.x,z.y)+(Sim.buildings[z.k]?1.65:mobileKind(z.k)==='Ship'?.79:1.04)
 const rise=arch?dist*.23:dist*.051
 const curve=q=>[u.x+dx*q,blend(start,end,q)+4*rise*q*(1-q),u.y+dz*q]
 const nozzle=Math.min(.8,({Bombard:1.58,Cutter:1.16,Bolt:.85,Bow:.61,Sling:.65}[u.k]||0)/dist)
 const flight=nozzle+(1-nozzle)*elapsed
 const tip=curve(flight),tail=curve(Math.max(nozzle,flight-.52/dist))
 if(arch){
  g.ball(...tip,.136,.136,.136,'#333234',8,4)
  if(u.k==='Bombard'&&elapsed<.35)g.ball(...curve(nozzle),.21,.16,.22,'!#ffb538',6,3)
 }else{
  g.beam(tail,tip,.018,'#ab8150',5)
  g.beam(tail,curve(Math.max(0,flight-.41/dist)),.031,'#e8e2c3',4)
  g.beam(curve(Math.max(0,flight-.074/dist)),tip,.029,'#bfc9c7',4)
 }
}


class Motion {
 constructor(){this.models=new Map();this.states=new Map();this.t=-1;this.seat=-1;this.trails=[];this.strikes=[];this.boundary=-1;this.zoom=32}
 resolve(b,side,time,low){
  if(this.t>b.t||side!==this.seat||this.map!==b.map||Math.abs(b.t-this.t)>12){
   this.states.clear();this.models.clear();this.trails.length=0;this.strikes=[];this.boundary=-1
  }
  if(this.boundary!==b.t){
   this.frameAt=time
   const events=b.impacts||b.contacts?.[side]||[]
   for(const event of events){
    if(event.tick<=this.boundary)continue
    const m=this.states.get(event.id)
    const yaw=m?.yaw??(event.s===1?Math.PI:0)
    this.strikes.push({...event,at:time-100*(b.t-event.tick),yaw})
   }
   this.boundary=b.t
  }
  this.strikes=this.strikes.filter(hit=>time-hit.at<(hit.dead?1950:825)).slice(-64)
  this.seat=side;this.map=b.map;this.t=b.t
  const live=new Set(b.units.map(v=>v.id))
  for(const id of this.states.keys())if(!live.has(id))this.states.delete(id)
  return b.units.map(u=>{
   let m=this.states.get(u.id)
   const last=this.strikes.findLast(e=>e.from?.id===u.id)
   const taken=this.strikes.findLast(e=>e.id===u.id)
   const target=b.units.find(o=>o.id===u.focus)||b.buildings.find(o=>o.id===u.focus)||(last&&time-last.at<245?last:null)
   if(!m){
    m={start:time,tx:u.x,ty:u.y,x:u.x,y:u.y,yaw:u.s===1?Math.PI+.35:-.45,until:0}
    this.states.set(u.id,m)
   }
   const dx=u.x-m.tx,dz=u.y-m.ty
   if(dx||dz){
    m.until=time+210
    m.a=Math.hypot(dx,dz)<1.55?m.x:u.x;m.b=Math.hypot(dx,dz)<1.55?m.y:u.y
    m.start=time;m.tx=u.x;m.ty=u.y
    m.yaw=-Math.atan2(dz,dx)
   }
   if(target)m.yaw=-Math.atan2(target.y-u.y,target.x-u.x)
   const f=low?1:Math.max(0,Math.min(1,(time-m.start)/90))
   m.x=blend(m.a??u.x,u.x,f);m.y=blend(m.b??u.y,u.y,f)
   const frac=clamp01((time-this.frameAt)/100)
   const ranged=(Sim.units[u.k]?.range||0)>=4
   const phase=u.wind?clamp01((2-u.wind+frac)*.26):last?clamp01(.52+(time-last.at)*.00165):0
   // A projectile leaves at the start of the two-tick windup. The impact
   // continues the follow-through. Rewinding to .52 here would fire twice.
   const draw=ranged&&target&&u.cd>2&&u.cd<=6&&!u.wind
   const strike=!ranged?phase:u.wind?.52+phase*(.30/.52):
    draw?.52*clamp01((6-u.cd+frac)/4):last?clamp01(.82+(time-last.at)*.0013):0
   const flinch=taken?Math.sin(Math.PI*clamp01((time-taken.at)/255))*Math.min(1,.32+taken.amount*.033):0
   return {...u,x:m.x,y:m.y,yaw:m.yaw,moving:m.until>time,attacking:!!target&&Boolean(u.wind||phase>0&&phase<1||!last&&u.cd),aim:target,strike,flinch,release:u.wind?(2-u.wind+frac)*.5:0}
  })
 }
}
// Keep transparent meshes after opaque vertices. They depth-test against the
// world, blending without occluding other wisps or the surface behind them.
function separateSmoke(g){
 const b=g.buf
 let end=g.used
 for(let i=0;i<end;i+=21){
  if(b[i+6]!==6)continue
  do{end-=21}while(end>i&&b[end+6]===6)
  if(end<=i)break
  for(let j=0;j<21;j++){const t=b[i+j];b[i+j]=b[end+j];b[end+j]=t}
 }
 return end/7
}
function scene(b,side,now,low,motion,g=new Mesh(18000)){
 g.reset()
 const t=low?0:now*.001,h=tide(b),seat=u=>u.s===2?2:u.s<0?-1:u.s===side?0:1
 const draws=motion.resolve(b,side,now,low)
 const fixedY=(u)=>elevation(b,u.x,u.y)
 // Keep finished structures in world space. Rebuild flags in separate time slices
 // to avoid remeshing the entire port on a single frame. Moving actors stay live.
 const isNear=(u,space=3.8)=>!motion.view||(()=>{
  const q=screen(motion.view,u.x,fixedY(u)+1,u.y),radius=motion.zoom*space
  return q.x>=-radius&&q.x<=motion.view.W+radius&&q.y>=-radius&&q.y<=motion.view.H+radius
 })()
 const visibleBuildings=new Set(b.buildings.map(e=>e.id))
 for(const id of motion.models.keys())if(!visibleBuildings.has(id))motion.models.delete(id)
 for(const e of b.buildings){
  if(!isNear(e,8))continue
  let y=fixedY(e)
  const age=b.p[e.s].age??e.era??0
  const phase=low||e.k==='Lodge'?0:Math.floor((now+e.id*23)/86)
  const key=[b.map,e.k,e.x,y,e.y,seat(e),age,e.left,e.total,phase,low].join('|')
  let cached=motion.models.get(e.id)
  if(!cached||cached.key!==key){
   const form=cached?.form||new Mesh(low?1800:4800)
   form.reset()
   form.push(e.x,y,e.y,0,1)
   Structures3D.building(form,{...e,s:seat(e)},age,t,low)
   form.pop()
   cached={key,form};motion.models.set(e.id,cached)
  }
  g.append(cached.form.data())
  battered(g,b,e,y,t,low)
  if(e.k==='Hall'&&e.s===side){
   let used=0
   for(let k=b.port?1:0;k<4;k++)for(let j=0;j<Math.min(2,b.p[side].workers[k]);j++){
    const travel=.5+.5*sin(t*1.45+Math.PI*j+k)
    const a=[-.7,2.39,-2.24,.73][k],d=[2.65,.74,-1.21,-2.62][k]
    let x=e.x+a*(.9+.58*travel),z=e.y+d*(.9+.58*travel)
    const id=2000+used++
    if(!isNear({x,y:z},3))continue
    g.push(x,elevation(b,x,z),z,-Math.atan2(d,a)+(cos(t*1.45+Math.PI*j+k)>0?0:Math.PI),.77)
    const mark=g.used
    Actors3D.unit(g,{s:0,k:'Worker',id,age,close:motion.zoom>65&&!low&&isNear({x,y:z},.6)},t+j,true,false,low||motion.zoom<22)
    if(!low&&motion.zoom>38)smoothModel(g,mark)
    g.pop()
   }
  }
 }
 for(const f of b.fires){
  g.push(f.x,fixedY(f),f.y)
  Structures3D.fire(g,{...f,s:seat(f)},t,Sim.high(b.t));g.pop()
 }
 // Stop paying for hand details on the edge of a large formation. Keep the
 // silhouettes animated at every level. The previous center group gets a
 // small preference to avoid toggling detail whenever two soldiers cross.
 const closeSet=new Set(),mediumSet=new Set(),C=motion.view
 const active=draws.concat(motion.strikes.filter(q=>q.dead&&now-q.at<1690&&!Sim.buildings[q.k]))
 const crowded=active.length>12&&C&&motion.zoom>28&&!low
 if(crowded){
  const rank=[]
  for(const u of active){
   const q=screen(C,u.x,fixedY(u)+.93,u.y)
   if(q.x< -motion.zoom||q.y< -motion.zoom||q.x>C.W+motion.zoom||q.y>C.H+motion.zoom)continue
   const d=(q.x-C.W*.5)**2+(q.y-C.H*.5)**2
   rank.push({id:u.id,d:d*(motion.detail?.has(u.id)?.8:1)})
  }
  rank.sort((a,b)=>a.d-b.d||a.id-b.id)
  const high=rank.length>13?3:rank.length>7?5:7
  for(let i=0;i<Math.min(rank.length,10);i++){
   if(i<high)closeSet.add(rank[i].id)
   mediumSet.add(rank[i].id)
  }
 }
 motion.detail=closeSet
 function renderActor(u,death=0){
  const ship=mobileKind(u.k)==='Ship',heavy=ship||mobileKind(u.k)==='Siege'
  const y=ship?h+.048+.04*sin(u.id+t*2):fixedY(u)
  const f=low?0:u.flinch||0
  const fall=ease(clamp01(death/.64)),sink=clamp01((death-.91)*1.34)
  const shift=(heavy?.038:.108)*f+fall*.18
  const rise=ship?-.82*death:.115*fall
  const lean=ship?.035*sin(t*1.3+u.id)+death*.42:0
  const roll=ship?.026*cos(t*1.9+u.id)+f*.058:heavy?death*.35:f*.132+fall*1.52
  const visible=isNear(u,heavy?3.85:2.15)
  if(!visible&&!isNear(u,5.1))return
  const close=!low&&motion.zoom>58&&visible&&(!crowded||closeSet.has(u.id))
  const simple=low||!visible||(crowded?!mediumSet.has(u.id):!close&&draws.length>36)
  // Reuse distant poses briefly. World positions are still interpolated on
  // every frame. Blows, recoil, direction changes and casualties never wait.
  if(simple&&!heavy&&!death&&!f&&!u.attacking&&!u.wind&&u.k!=='Boar'){
   const state=motion.states.get(u.id)
   if(state){
    const era=b.p[u.s]?.age??u.era
    let baked=state.pose
    const period=u.moving?82:184
    const phase=Math.floor((now+u.id*31)/period)
    if(!baked||baked.k!==u.k||baked.phase!==phase||baked.era!==era||
       baked.moving!==u.moving||Math.abs(baked.yaw-u.yaw)>.07||baked.s!==u.s){
     const form=baked?.form||new Mesh(880)
     form.reset();form.push(0,0,0,u.yaw)
     Actors3D.unit(form,{...u,s:seat(u),age:era,close:false,fall:0,strike:0},
       now*.001+u.id*.137,!!u.moving,false,true)
     form.pop()
     baked=state.pose={form,yaw:u.yaw,era,k:u.k,s:u.s,phase,moving:u.moving}
    }
    const offset=g.used
    g.append(baked.form.data())
    for(let i=offset;i<g.used;i+=7){g.buf[i]+=u.x;g.buf[i+1]+=y;g.buf[i+2]+=u.y}
    return
   }
  }
  const mark=g.used
  g.push(u.x-cos(u.yaw)*shift,y+rise-.76*sink,u.y+sin(u.yaw)*shift,u.yaw,1,lean,roll)
  Actors3D.unit(g,{...u,s:seat(u),age:b.p[u.s]?.age??u.era,close,fall},t+u.id*.137,!!u.moving&&!death,!!u.attacking&&!death,simple)
  g.pop()
  if(!simple&&motion.zoom>28)smoothModel(g,mark)
  if(ship&&!death)battered(g,b,u,y,t,low)
 }
 for(const u of draws){
  renderActor(u)
  if(!low&&u.aim&&u.wind&&(Sim.units[u.k]?.range||0)>=4)missile(g,b,u,u.aim,u.release)
 }
 for(const hit of motion.strikes){
  if(!isNear(hit))continue
  const elapsed=(now-hit.at)*.001
  if(hit.dead&&elapsed<1.69&&!low&&!Sim.buildings[hit.k])renderActor(hit,elapsed+.001)
  if(hit.dead&&elapsed<.885&&Sim.buildings[hit.k]&&!low){
   // Rebuild strictly from the last visible impact snapshot. Flatten a failing
   // timber frame under a rotating roof, then settle it below the rubble.
   const yaw=hit.from?-Math.atan2(hit.y-hit.from.y,hit.x-hit.from.x):0
   const down=ease(clamp01((elapsed-.055)/.81))
   const shift=down*.36,ground=fixedY(hit),mark=g.used
   g.push(hit.x+cos(yaw)*shift,ground-.39*down,hit.y-sin(yaw)*shift,yaw,1,down*.12,-down*.32)
   g.push(0,0,0,-yaw)
   Structures3D.building(g,{...hit,s:seat(hit)},hit.era??0,t,false)
   g.pop();g.pop()
   const data=g.buf
   for(let i=mark;i<g.used;i+=7){
    const h=data[i+1]-ground
    data[i+1]=ground+h*(1-down)-.34*down
    const light=1-down*.59
    data[i+3]*=light;data[i+4]*=light;data[i+5]*=light
   }
  }
  particleHit(g,b,hit,now,low)
 }
 draws.impacts=motion.strikes
 if(b.port)Port3D.props(g,b,t,low)
 Farm3D.crew(g,b,side,t,low,isNear,motion.zoom)
 if(g.stack.length)throw Error('Unclosed model transform')
 return {g,draws,solid:separateSmoke(g)}
}
function uniforms(b,now,low){
 const reefs=Sim.rocks(b.map).filter(x=>x.reef).flatMap(x=>[x.x,x.y,x.r])
 while(reefs.length<24)reefs.push(0)
 return {detail:low?0:1,time:low?0:now*.001,sea:tide(b),storm:+Sim.storm(b.t),night:+Sim.night(b.t),fires:b.fires.flatMap(f=>[f.x,f.y,f.s<0?.48:1]),reefs}
}

function create(canvas) {
 const gl=canvas?.getContext?.('webgl2',{alpha:false,depth:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
 if(!gl?.createShader)return null
 function program(fragment) {
  const program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,src);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  const un={}
  for(const name of ['vp','time','sea','lightVP','shadows','sight','eye','sun','center','night','storm','view','shadowPixel','detail','reefs','fires'])un[name]=gl.getUniformLocation(program,name)
  return {program,un}
 }
 const main=program(frag),sunPass=program(depth)
 function texture(){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
  for(const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,name,gl.LINEAR)
  for(const name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE)
  return t
 }
 const fog=texture()
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,fogW,fogH,0,gl.RG,gl.UNSIGNED_BYTE,null)
 const F=gl.createFramebuffer(),shadow=texture()
 const dim=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE))
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,dim,dim,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
 gl.bindFramebuffer(gl.FRAMEBUFFER,F)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0)
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow buffer unavailable')
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 function batch(){
  const buffer=gl.createBuffer(),vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0)
  gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12)
  let count=0
  return {upload(g,dynamic=false){
   count=g.used/7
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.bufferData(gl.ARRAY_BUFFER,g.data(),dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)
  },draw(first=0,n=count){gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,first,n)}}
 }
 const ground=batch(),ocean=batch(),mobile=batch(),mesh=new Mesh(24000)
 const L=matrix(light),motion=new Motion()
 let key='',lastSight='',lastShadow=-Infinity
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 gl.clearColor(.08,.17,.21,1)
 function draw(b,side,C,now,low,full=false){
  const k=b.map+':'+low
  if(k!==key){
   const a=fixed(b.map,low);ground.upload(a.earth);ocean.upload(a.water)
   key=k;lastSight='';lastShadow=-Infinity
  }
  motion.zoom=C.zoom;motion.view=C
  const {draws,solid}=scene(b,side,now,low,motion,mesh)
  mobile.upload(mesh,true)
  const nk=side+':'+b.t+':'+full
  if(nk!==lastSight){
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fog)
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,fogW,fogH,gl.RG,gl.UNSIGNED_BYTE,fieldTexture(b,side,full))
   lastSight=nk
  }
  const u=uniforms(b,now,low)
  if(now-lastShadow>=(low?185:65)||now<lastShadow){
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null)
   gl.bindFramebuffer(gl.FRAMEBUFFER,F);gl.viewport(0,0,dim,dim)
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(sunPass.program)
   gl.uniformMatrix4fv(sunPass.un.vp,false,L)
   gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,3)
   ground.draw();mobile.draw(0,solid)
   gl.disable(gl.POLYGON_OFFSET_FILL)
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   lastShadow=now
  }
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadow)
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fog)
  const w=canvas.width,h=canvas.height,z=main.un
  gl.useProgram(main.program)
  gl.uniformMatrix4fv(z.vp,false,matrix(C));gl.uniformMatrix4fv(z.lightVP,false,L)
  gl.uniform1f(z.detail,u.detail);gl.uniform1f(z.time,u.time);gl.uniform1f(z.night,u.night);gl.uniform1f(z.sea,u.sea);gl.uniform1f(z.storm,u.storm)
  gl.uniform3fv(z.reefs,u.reefs);gl.uniform3fv(z.fires,u.fires)
  gl.uniform3fv(z.sun,sun);gl.uniform3fv(z.center,C.p);gl.uniform3fv(z.eye,C.eye)
  gl.uniform1f(z.shadowPixel,1/dim);gl.uniform2f(z.view,w,h)
  gl.uniform1i(z.shadows,0);gl.uniform1i(z.sight,1)
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  ground.draw();ocean.draw();mobile.draw(0,solid)
  const smoke=mesh.used/7-solid
  if(smoke){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
   gl.depthMask(false);mobile.draw(solid,smoke);gl.depthMask(true);gl.disable(gl.BLEND)
  }
  return draws
 }
 return {draw}
}
globalThis.World3D=Object.freeze({Mesh,smoothModel,camera,matrix,scene,fixed,uniforms,light,sun,vert,frag,depth,visibility,fieldTexture,Motion,create,screen,inverse,unproject,elevation})
})()
