"""Contact glints and shield dust, drawn into the film's current color target."""
import numpy as np
import engine as e
import math
from ctypes import c_uint
_blend=e._g('BlendFunc',None,c_uint,c_uint)
_BLEND=0x0BE2

_vert="""
layout(location=0) in vec3 velocity;
layout(location=1) in vec3 shape; // lifetime, radius, phase
layout(location=2) in vec3 brightness;
layout(location=3) in vec3 corner; // local quad XY, type
uniform mat4 VP;
uniform vec3 center;
uniform vec2 res;
uniform float dt;
out vec2 q;
flat out vec4 settings;
flat out vec3 color;
vec3 path(float t,float drag){
 return center+velocity*((1.-exp(-t*drag))/drag)-vec3(0.,0.,4.905*t*t);
}
vec2 project(vec3 p){
 vec4 clip=VP*vec4(p,1.);
 return (.5+.5*clip.xy/max(.012,clip.w))*res;
}
void main(){
 float kind=corner.z;
 bool dust=kind==1.;
 float age=dt+shape.z;
 float t=max(0.,age);
 float life=t/shape.x;
 float glow=1.-smoothstep(.08,1.,life);
 vec2 a,b;
 float stretch=0.;
 float unit=res.x/980.;
 float r=shape.y*unit;
 if(kind<2.){
  float drag=dust?5.25:2.45;
  float exposure=dust?.008:.018;
  vec3 p=path(t,drag);
  a=project(path(max(0.,t-exposure),drag)); b=project(p);
  if(p.z<.005||age<0.||life>1.)glow=0.;
  if(dust)r*=1.+3.6*life;
  else r=max(.53,r*(1.-.37*life));
 }else{
  a=project(center);b=a;
  glow*=exp(-t*22.);
  stretch=kind>2.?8.:1.;
 }
 if(glow<.0005){
  gl_Position=vec4(-2.,-2.,0.,1.);return;
 }
 vec2 axis=b-a;
 float len=length(axis);
 axis=len>.0001?axis/len:vec2(.998,.062);
 vec2 normal=vec2(-axis.y,axis.x);
 float pad=kind<.5?5.:2.;
 float halfX=.5*len+r*pad*max(1.,stretch);
 q=vec2(corner.x*halfX+.5*len,corner.y*r*pad);
 vec2 p=a+axis*q.x+normal*q.y;
 gl_Position=vec4(p/res*2.-1.,0.,1.);
 settings=vec4(max(.01,r),len,kind,stretch);
 color=brightness*glow;
}"""
_frag="""
in vec2 q;
flat in vec4 settings;
flat in vec3 color;
out vec4 luminous;
void main(){
 float r=settings.x;
 float len=settings.y;
 float kind=settings.z;
 vec3 result;
 if(kind<.5){
   float u=clamp(q.x/max(.02,len),0.,1.);
   vec2 d=vec2(q.x-u*len,q.y);
   float z=dot(d,d)/(r*r);
   float hot=exp(-z*(2.3-1.34*u));
   float halo=.145*exp(-z*.204);
   float taper=mix(.19,1.,sqrt(u));
   result=(color*(hot+halo)+vec3(.095,.079,.051)*hot*color.r)*taper;
 }else{
   vec2 d=vec2(q.x-clamp(q.x,0.,len),q.y)/r;
   d.x/=max(1.,settings.w);
   float z=dot(d,d);
   result=color*(exp(-z*1.81)+.098*exp(-z*.94));
 }
 luminous=vec4(result,0.);
}"""

def _spray(idx):
    # One immutable, repeatable set of initial conditions per impact. Velocities
    # are in metres per second. Only projection and ballistic time vary per frame.
    rng=np.random.default_rng(4019+int(idx)*97)
    rows=[]
    def glint(v,life,radius,phase,col,kind):
        for x,y in ((-1,-1),(1,-1),(1,1),(-1,-1),(1,1),(-1,1)):
            rows.append((*v,life,radius,phase,*col,x,y,kind))
    metal=idx in (2,6)
    bash=idx in (1,5,7)
    count=41 if metal else 0 if bash else 11
    for i in range(count):
        angle=rng.uniform(-math.pi,math.pi)
        if i%3==0:angle=rng.normal(.91 if idx==2 else 2.15,.332)
        speed=rng.uniform(1.26,5.68)*(1. if metal else .741)
        v=(math.cos(angle)*speed,rng.uniform(-2.4,2.4)-.33,
           math.sin(angle)*speed+.64)
        heat=rng.uniform(.21,.89)
        value=rng.uniform(.48,1.24)*(1. if metal else .674)
        c=(value,value*(.276+.57*heat),value*(.037+.367*heat**2))
        glint(v,rng.uniform(.124,.39),rng.uniform(.51,1.32),rng.uniform(-.017,.041),c,0)
    for i in range(11 if metal else 48):
        k=rng.uniform(.31,1.3)
        p=(rng.normal(0,1.07),rng.uniform(-1.48,.597),rng.uniform(-.6,2.63))
        haze=i%4==0
        val=(.043 if haze else .33)*k*(.54 if metal else 1.)
        glint(p,rng.uniform(.139,.396),rng.uniform(4.1,8.5) if haze else rng.uniform(.55,1.86),
              rng.uniform(-.036,.054),(val,val*.779,val*.522),1)
    power=1. if metal else .115 if bash else .443
    for kind,r,life,light in [(2,41,.139,(.241,.116,.033)),(2,9,.107,(.841,.599,.287)),(3,3.29,.097,(.569,.289,.102))]:
        glint((0.,0.,0.),life,r,0.,tuple(power*a for a in light),kind)
    return e.Mesh(np.asarray(rows,dtype=np.float32))

def init(pre):
    global _shader,_meshes
    _shader=e.Program(pre+'\n'+_vert,pre+'\n'+_frag)
    _meshes={i:_spray(i) for i in range(8)}
    e.check('contact spray setup')

def draw(j,vp,point,offset,idx,w,h):
    if offset<0 or offset>10 or idx not in _meshes:return
    _shader.uniforms(VP=vp,center=point,res=(w,h),dt=float(offset)/24.)
    e._enable(_BLEND)
    _blend(1,1)
    try:
        _meshes[idx].draw()
    finally:
        _blend(1,0)
        e._disable(_BLEND)
    e.check('contact spray')
