"""Render the evaluated Blender meshes and cameras with a two-light finish."""
import numpy as np, math,sys,os, time, subprocess
from math import pi,cos,sin
import engine as e
import sparksfx
def normal(v):return v/np.linalg.norm(v)
def look(p,target):
 z=normal(p-target);x=normal(np.cross([0,0,1],z));y=np.cross(z,x)
 v=np.eye(4);v[:3,:3]=np.array([x,y,z]);v[:3,3]=-v[:3,:3]@p
 return v
def persp(lens,ratio,n=.075,f=140):
 q=lens/18
 return np.array([[q,0,0,0],[0,q*ratio,0,0],[0,0,-(f+n)/(f-n),-2*f*n/(f-n)],[0,0,-1,0]],np.float32)
def shadowmat(l,size):
 c=np.array([0.,0.,.85])
 A=np.diag([1/size,1/size,-1/25,1]);A[2,3]=-1
 return A@look(c+25*l,c)
pre='#version 310 es\nprecision highp float;\nprecision highp int;\n'
base=pre+"""
layout(location=0)in vec3 pos;
uniform mat4 Model;
uniform mat4 MVP;
"""
sv=base+"void main(){gl_Position=MVP*Model*vec4(pos,1.);}"
sf=pre+"void main(){}"
vert=base+"""
layout(location=1)in vec3 norm;
layout(location=2)in vec3 col;
layout(location=3)in vec3 att;
out vec3 p;out vec3 n;out vec3 c;out vec3 a;out vec3 v;
void main(){
 vec4 w=Model*vec4(pos,1.);
 p=w.xyz;n=mat3(Model)*norm;c=col;a=att;v=pos;gl_Position=MVP*w;
}"""
noise="""
float hash(vec3 p3){
 p3=fract(p3*.1031);p3+=dot(p3,p3.zyx+31.32);return fract((p3.x+p3.y)*p3.z);
}
float noise(vec3 p){
 vec3 i=floor(p);vec3 f=fract(p);f=f*f*(3.-2.*f);
 vec2 s=vec2(1.,0.);
 return mix(mix(mix(hash(i),hash(i+s.xyy),f.x),mix(hash(i+s.yxy),hash(i+s.xxy),f.x),f.y),
 mix(mix(hash(i+s.yyx),hash(i+s.xyx),f.x),mix(hash(i+s.yxx),hash(i+s.xxx),f.x),f.y),f.z);
}
float sat(float a){return clamp(a,0.,1.);}
float sq(float x){return x*x;}
float p5(float x){return sq(x*x)*x;}
vec3 film(vec3 x){
 x=max(vec3(0.),x);return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
}
vec3 grade(vec3 c){
 c=film(c*.88);c=mix(c,vec3(dot(c,vec3(.224,.695,.081))),.10);
 c=pow(max(vec3(.001),c),vec3(.478));
 c=vec3(.018,.036,.043)+c*vec3(.99,.941,.922);
 return c;
}
"""
frag=pre+noise+"""
precision highp sampler2DShadow;
uniform sampler2DShadow depthA; uniform sampler2DShadow depthB;
uniform mat4 SA;uniform mat4 SB;
uniform vec3 L;uniform vec3 K;uniform vec3 Eye;uniform float time;
uniform vec4 hot;
in vec3 p;in vec3 n;in vec3 c;in vec3 a;in vec3 v;
out vec4 color;
float visibility(sampler2DShadow s,vec3 abc){
 vec3 q=abc*.5+.5;
 if(max(abs(abc.x),abs(abc.y))>.994)return 1.;
 q.z-=.000045;
 vec2 d=vec2(.00039,.000145);
 return .25*(texture(s,q+vec3(d,0.))+texture(s,q-vec3(d,0.))+texture(s,q+vec3(d.y,-d.x,0.))+texture(s,q-vec3(d.y,-d.x,0.)));
}
vec3 N,E,F0,rd;float rough,metal,facing;vec3 surf;float exposure;
vec3 illuminate(vec3 light,vec3 tint,float vis){
 float nl=dot(N,light);
 vec3 H=normalize(light+E);
 float nh=max(0.,dot(N,H)),hl=sat(dot(H,light));
 float D=sq(rough*rough)/max(.00008,3.14159*sq(1.+(sq(rough*rough)-1.)*nh*nh));
 float G=sq(rough+1.)*.125;
 vec3 F=mix(F0,vec3(1.),p5(1.-hl));
 vec3 spec=D*.253*F/((facing*(1.-G)+G)*(max(nl,0.)*(1.-G)+G));
 return tint*vis*(min(vec3(8.),spec)+surf*(1.-metal)) *max(nl,0.);
}
void main(){
 int kind=int(a.z+.5);E=normalize(Eye-p);
 N=normalize(n);if(dot(N,E)<0.)N=-N;
 vec3 coord=v;
 metal=a.x;rough=clamp(a.y,.19,.98);surf=c;
 float mottle=noise(coord*28.31), grain=noise(coord*156.1);
 if(kind==2){
  float wet=noise(p*vec3(.83,1.73,.86));float shore=smoothstep(.32,.5,wet);
  float sandy=noise(p*vec3(2.4,4.67,1.6))*.64+.36*noise(p*61.);
  float r=2.7*(sandy-.49);
  surf=vec3(.071,.066,.058)*(.59+shore*.45)*clamp(.92+r,.31,2.3);
  float rock=smoothstep(.68,.74,mottle)+smoothstep(.239,.30,1.-mottle)*step(mottle,.235);
  surf*=mix(.61+grain*.72,1.64,rock*grain);rough=.27+.38*shore;
  N=normalize(N+(.053+.25*shore)*vec3(grain-.5,noise(p*143.+1.)-.5,0.)+vec3(.105*(mottle-.5),.077*(sandy-.5),0.));
 }else if(kind==3){
  float ripple=noise(vec3(p.x*.91,p.y*3.3,time*.32))-.5;
  float wave=noise(vec3(p.x*4.,p.y*18.+.36*time,time*.431))-.5;
  N=normalize(vec3(wave*.18,ripple*.36+wave*.42,1.));surf=vec3(.018,.061,.07)*(.93+ripple*.43);
  surf+=vec3(.26)*smoothstep(.28,.49,wave*.59+ripple*.79);
  rough=.28;
 }else if(kind==5||kind==6||kind==4){
  surf*=.43+.55*mottle+.55*noise(v*vec3(4.,4.,19.))+.29*grain;
  N=normalize(N+vec3(mottle-.5,noise(v*17.+.4)-.5,grain-.5)*.28);
 }else{
  float marks=noise(v*vec3(75.,65.,495.));
  float pits=smoothstep(.68,.86,grain);
  float pits2=smoothstep(.55,.94,marks);
  float textile=kind==7?.9:kind==11?.57:.25;
  surf*=max(.28,1.+(.54+.22*textile)*(mottle-.5)+(.43+.43*textile)*(grain-.5)-.28*pits2);
  if(kind==7){
   surf*=.81+.19*smoothstep(.05,.6,abs(sin(720.*v.z+2.*v.y)))*abs(cos(810.*v.y+923.*v.x));
  }
  rough=clamp(rough+(mottle-.53)*.17+.11*pits2+.21*pits,.18,1.);
  N=normalize(N+vec3(grain-.5,marks-.5,mottle-.5)*(.054+.102*textile+.1*pits));
 }
 facing=sat(dot(N,E));rd=reflect(-E,N);F0=mix(vec3(.035),surf,metal);
 float vis=visibility(depthA,(SA*vec4(p+.0027*N,1.)).xyz);
 float rim=visibility(depthB,(SB*vec4(p+.0029*N,1.)).xyz);
 vec3 skylight=mix(vec3(.17,.13,.096),vec3(.335,.486,.604),sat(N.z*.74+.56));
 float edge=p5(1.-facing);
 vec3 reflection=mix(vec3(.096,.087,.061),vec3(.44,.582,.74),smoothstep(-.09-rough*.32,.08+rough*.32,rd.z));
 reflection+=vec3(1.21,1.161,.95)*exp(-sq((rd.z-.11)/(.081+rough*.37)));
 reflection+=vec3(.94,1.,1.15)*pow(max(0.,dot(rd,normalize(vec3(.25,-1.,.38)))),18.);
 reflection*=.78+.16*vis+.06*rim;
 float contact=mix(.47,1.,smoothstep(.012,.412,p.z));
 if(kind==3)contact=1.;
 vec3 rgb=(surf*(1.-metal)*skylight+reflection*mix(F0,vec3(.73),edge)*(.84-.47*rough))*contact;
 rgb+=illuminate(L,vec3(1.42,1.238,.99),vis);
 rgb+=illuminate(K,vec3(2.03,1.383,.76),rim);
 rgb+=illuminate(normalize(vec3(.88,-.49,.4)),vec3(.21,.34,.445),.89);
 rgb+=vec3(.064,.112,.163)*edge*(.49+.61*N.z);
 rgb+=surf*hot.w*vec3(1.,.36,.1)*.082/(.029+dot(p-hot.xyz,p-hot.xyz));
 if(kind==3)rgb+=vec3(.048,.101,.134)*.55;
 if(kind==9)rgb+=vec3(.09,.125,.164);
 // aerial perspective
 float dist=length(p-Eye);
 float mist=max(0.,dist-5.)*.021+.021*max(p.y-1.7,0.);
 vec3 air=mix(vec3(.055,.114,.167),vec3(.24,.244,.207),sat(.54+(p.x+.25*p.y)*.038));
 if(kind>=3&&kind<=6)rgb*=vec3(.39,.48,.535);
 if(kind==5)rgb*=.74;
 rgb=mix(rgb,air,1.-exp(-mist*.81));
 color=vec4(grade(rgb),1.);
}"""

fullscreen=pre+"""
out vec2 uv;
void main(){uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv*2.-1.,0.,1.);}"""
compose=pre+noise+"""
precision highp sampler2D;
in vec2 uv;
uniform sampler2D Source;uniform sampler2D Depth;
uniform vec2 res;uniform vec3 Eye;uniform mat4 viewI; uniform float t;
uniform float fDist;uniform float lens;
out vec4 outputC;
float D(vec2 z){return .075*140./(140.-texture(Depth,z).r*139.925);}
float h(vec2 z){return fract(52.982*fract(dot(z,vec2(.06711056,.00583715))));}
void main(){
 vec2 unit=1./res;
 vec3 rd=normalize((viewI*vec4(2.*uv-1.,.8,1.)).xyz - Eye*((viewI*vec4(2.*uv-1.,.8,1.)).w));
 vec3 C=texture(Source,uv).rgb;
 float d=D(uv);
 if(d>100.){
   vec3 sky=mix(vec3(.591,.683,.717),vec3(.138,.254,.346),smoothstep(-.06,.28,rd.z));
   vec3 field=vec3(rd.xy*6.,rd.z*17.);
   float clouds=.6*noise(field+vec3(.06*t,0.,0.))+.29*noise(field*2.7)+.11*noise(field*7.1);
   float halo=pow(max(dot(rd,normalize(vec3(.33,.884,.159))),0.),17.);
   C=sky*(.71+.48*clouds)+vec3(.78,.477,.188)*halo*(clouds*.76+.045);
 }else{
   float rad=min(12.,abs(1./d-1./fDist)*lens*lens*.015)*res.x/1280.;
   vec3 sum=C;float div=1.;
   float occ=0.;
   float sz=(lens/40.)*res.x*.021/d;
   vec2 dir=vec2(.979,.203);
   for(int i=0;i<16;i++){
    float l=sqrt((float(i)+.25)/16.);
    vec2 z=uv+dir*unit*rad*l;
    float dd=D(z);
    float w=smoothstep(-.3,-.02,dd-d)*.86+.14;
    if(dd>100.) w=0.;
    sum+=texture(Source,z).rgb*w;
    div+=w;
    float delta=d-D(uv+dir*l*sz*unit);
    occ+=smoothstep(.004,.018,delta)*(1.-smoothstep(.044,.164,delta));
    dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
   }
   C=sum/div; C*=1.-.48*occ/16.;
 }
 float vign=1.-.195*smoothstep(.07,.56,dot(uv-.5,uv-.5));
 C*=vign;
 float grit=h(gl_FragCoord.xy+vec2(fract(12.3*t),t*100.))-.5;
 C+=grit*.011;
 outputC=vec4(clamp(C,0.,1.),1.);
}"""
def setup(w,h,size):
 global ctx,shdr,shad,fin,mesh,stage,sun,sky,final,data,L,K,sa,sb,mnames
 ctx=e.Context()
 data=dict(np.load('duel.npz',allow_pickle=False))
 print(ctx.renderer,'loaded',flush=True)
 sparksfx.init(pre)
 mnames=data['names']
 shdr=e.Program(vert,frag);shad=e.Program(sv,sf);fin=e.Program(fullscreen,compose)
 mesh=[e.Mesh(data['geo'+str(j)]) for j in range(len(mnames))]
 stage=e.Target(w,h);sun=e.Target(size,size,shadow=True);sky=e.Target(size,size,shadow=True);final=e.Target(w,h,depth=False)
 L=normal(np.array([-3.8,-4.51,5.2]));K=normal(np.array([1.35,3.05,2.21]))
 sa=shadowmat(L,3.6);sb=shadowmat(K,3.64)
 e.cull(None)
def project(vp,p):
 a=vp@np.r_[p,1.]
 return a[:3]/a[3]*.5+.5
def sparks(j):
 f=[64,80,97,131,187,206,226,248]
 pos=[]
 for i,k in enumerate(f):
  pts=data['points'][k]
  if i==2 or i==6:
   v1=pts[1]-pts[0];v2=pts[8]-pts[7]
   x=np.linalg.lstsq(np.column_stack((v1,-v2)),pts[7]-pts[0],rcond=None)[0]
   p=pts[0]+v1*x[0]
  elif i in [1,5]:p=(pts[2]+pts[9])*.5
  elif i==7:p=pts[1]
  elif i==4:p=pts[8]
  else:p=pts[1]
  pos.append(p)
 ii=int(np.argmin(np.abs(np.array(f)-j)))
 return pos[ii],j-f[ii],ii
def render(j,w,h):
 p,q,mm=np.split(data['cams'][j],[3,6]);mm=mm[0]
 vp=persp(mm,w/h)@look(p,q)
 point,offset,idx=sparks(j)
 heat=max(0.,1.-abs(offset-.2)*.435)**2
 transforms=data['matrices'][j]
 for tar,mat in [(sun,sa),(sky,sb)]:
  tar.bind();shad.uniforms(MVP=mat)
  e.polygon_offset(1.3,1.3)
  for i,m in enumerate(mesh):
   if i in (30,31,32):continue
   shad.set('Model',transforms[i]);m.draw()
  e.polygon_offset()
 stage.bind()
 shdr.uniforms(MVP=vp,SA=sa,SB=sb,L=L,K=K,Eye=p,time=j/24.,hot=[*point,heat])
 shdr.texture('depthA',sun.depth,0);shdr.texture('depthB',sky.depth,1)
 for i in [*range(30),33,34,30,31,32]:
  shdr.set('Model',transforms[i]);mesh[i].draw()
 final.bind()
 fin.uniforms(res=[w,h],Eye=p,viewI=np.linalg.inv(vp),t=j/24.,lens=float(mm),fDist=float(np.linalg.norm(p-q)))
 fin.texture('Source',stage.color,0);fin.texture('Depth',stage.depth,1)
 e.fullscreen()
 sparksfx.draw(j,vp,point,offset,idx,w,h)
 e.check('image')
 return final.read(),vp,point,offset,idx
def encode():
 args=sys.argv[1:]
 w=int(os.getenv('WIDTH','960'));h=int(w*.45+.5)
 sz=int(os.getenv('MAP','1536'))
 setup(w,h,sz)
 ts=time.monotonic()
 from pathlib import Path
 dest=Path(os.getenv('DEST','probes'))
 dest.mkdir(exist_ok=True)
 for arg in args:
  j=int(arg)
  img,vp,P,offset,idx=render(j,w,h)
  subprocess.run(['ffmpeg','-v','error','-f','rawvideo','-pix_fmt','rgba','-s',f'{w}x{h}','-i','-','-frames:v','1','-y',str(dest/f'd{j:03}.png')],input=img.tobytes(),check=True)
  print(j,round(time.monotonic()-ts,3),flush=True);ts=time.monotonic()
 ctx.close()
if __name__=='__main__':encode()

