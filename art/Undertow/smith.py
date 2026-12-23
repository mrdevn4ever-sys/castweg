import bpy,os,sys,math,random
from math import pi,cos,sin,sqrt,atan2,radians as rad
from mathutils import Vector as V,Matrix as M, Quaternion as Q, Euler as E
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
Z=V((0,0,1));X=V((1,0,0));Y=V((0,1,0));zero=V((0,0,0));tau=2*pi
def basis(x,y,z):return M((x,y,z)).transposed()
def spin(a):return M.Rotation(a,3,'Z')
def tilt(a):return M.Rotation(a,3,'Y')
def roll(a):return M.Rotation(a,3,'X')
def obj(n,p=None,d=None):
 o=bpy.data.objects.new(n,d);bpy.context.collection.objects.link(o);o.parent=p;o.rotation_mode='QUATERNION';return o
def color(c):
 return tuple((int(c[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1.,)
def metal(key,h,m,r,scale=0,amp=.1):
 a=bpy.data.materials.new(key)
 a.use_nodes=True;tree=a.node_tree; nodes=tree.nodes; wire=tree.links.new
 b=nodes.get('Principled BSDF');a.diffuse_color=color(h)
 a.metallic=m;a.roughness=r
 b.inputs['Base Color'].default_value=color(h);b.inputs['Metallic'].default_value=m;b.inputs['Roughness'].default_value=r
 if scale:
  nt=nodes.new('ShaderNodeTexNoise');nt.location=(-760,90);nt.inputs['Scale'].default_value=scale;nt.inputs['Detail'].default_value=2.5;nt.inputs['Roughness'].default_value=.6
  coord=nodes.new('ShaderNodeTexCoord');coord.location=(-1000,0)
  wire(coord.outputs['Object'],nt.inputs['Vector'])
  cr=nodes.new('ShaderNodeValToRGB');cr.location=(-490,190)
  for i,f in enumerate([1-amp,1+amp]):
   el=cr.color_ramp.elements[i];el.position=.29+i*.43;el.color=tuple(min(1,x*f) for x in color(h)[:3])+(1.,)
  wire(nt.outputs[0],cr.inputs[0]);wire(cr.outputs[0],b.inputs['Base Color'])
  bm=nodes.new("ShaderNodeBump");bm.location=(-430,-160);bm.inputs['Strength'].default_value=.35;bm.inputs['Distance'].default_value=.0011 if m<.6 else .00046
  wire(nt.outputs[0],bm.inputs['Height']);wire(bm.outputs[0],b.inputs['Normal'])
 return a
def foundry(red):
 d={}
 for k,params in {
 'steel':('717b81',.86,.355,49,.36),'silver':('c9c8bd',.86,.255,52,.18),
 'dark':('373f41',.8,.37,61,.43),'gold':('c79249',.82,.33,73,.32),
 'leather':('6a4129',.06,.59,77,.36),'black':('30201a',.12,.6,112,.48),
 'cloth':('9e3423' if red else '136172',.02,.82,120,.38),
 'shadow':('151417',0.,.82),'seam':('d2b382',.03,.71,59,.28),
 'wool':('481d17' if red else '14363e',0,.89,96,.41),
 'wood':('63432b',0,.68,70,.55),'edge':('98a2a8',.68,.34),
 'paint':('903123' if red else '226576',.1,.6,68,.4),
 'pale':('e1d3b7',.06,.67,69,.42),'brass':('84552e',.76,.49,49,.41),
 'blade':('d3e1e6',.84,.20,40,.09)
 }.items(): d[k]=metal(('Ember ' if red else 'Tide ')+k,*params)
 return d
class Geo:
 def __init__(self,n,mat):
  self.n=n;self.mat=mat;self.v=[];self.f=[];self.parts=[];self.sm=[]
  self.r=M.Identity(3);self.p=zero
 def orient(self,p=(0,0,0),r=None):
  self.r=r if r is not None else M.Identity(3);self.p=V(p)
 def vert(self,v):
  self.v.append(self.p+self.r@V(v));return len(self.v)-1
 def face(self,f,k,sm=False):
  self.f.append(tuple(f));self.parts.append(k);self.sm.append(sm)
 def join(self,a,b,k,smooth=True,closed=True):
  for j in range(0 if closed else 1,len(a)):self.face([a[j-1],a[j],b[j],b[j-1]],k,smooth)
 def tube(self,profile,k,n=24,cap=True,smooth=True,warp=None):
  # horizontal section rings z, x radius, y radius, offsets
  last=None
  for i,row in enumerate(profile):
   z,x=row[:2];y=row[2] if len(row)>2 else x
   u=row[3] if len(row)>3 else 0;v=row[4] if len(row)>4 else 0
   ring=[]
   for j in range(n):
    t=tau*j/n;pt=(u+x*cos(t),v+y*sin(t),z)
    ring.append(self.vert(warp(*pt,t,i) if warp else pt))
   if i:self.join(last,ring,k[i-1] if isinstance(k,list) else k,smooth)
   elif cap:self.face(ring[::-1],k[0] if isinstance(k,list) else k)
   last=ring
  if cap:self.face(ring,k[-1] if isinstance(k,list) else k)
 def oval(self,pos,radii,k,n=10,l=7,mat=None):
  if isinstance(radii,(float,int)):radii=(radii,radii,radii)
  def pt(v):return V(pos)+(mat@V(v) if mat is not None else V(v))
  for i in range(l+1):
   a=-pi/2+pi*i/l;ca=max(.0005,cos(a));sa=sin(a)
   v=[self.vert(pt((radii[0]*ca*cos(j*tau/n),radii[1]*ca*sin(j*tau/n),radii[2]*sa))) for j in range(n)]
   if i:self.join(last,v,k)
   last=v
 def pin(self,p,s=.006,k='gold'):self.oval(p,s,k,7,4)
 def line(self,ps,r,k,n=6,closed=False):
  ps=list(map(V,ps))
  axis=None;last=None
  for i,p in enumerate(ps):
   d=(ps[(i+1)%len(ps) if closed else min(i+1,len(ps)-1)] - ps[i-1 if i or closed else 0]).normalized()
   if axis is None:axis=Z if abs(d.z)<.92 else Y
   v=d.cross(axis).normalized()
   axis=v.cross(d).normalized()
   w=r if isinstance(r,(float,int)) else r[i]
   vs=[self.vert(p+axis*(cos(j*tau/n)*w)+v*(sin(j*tau/n)*w)) for j in range(n)]
   if last is not None:self.join(last,vs,k)
   else:first=vs
   last=vs
  if closed:self.join(last,first,k)
  else:self.face(first[::-1],k);self.face(last,k)
 def circ(self,x,y,z,r,k,u=0,v=0,n=36):
  self.line([(u+x*cos(t*tau/n),v+y*sin(t*tau/n),z) for t in range(n)],r,k,7,True)
 def block(self,p,sz,k,B=None):
  x,y,z=[s*.5 for s in sz];groups=[]
  for h in [-z,z]:
   vs=[V((a,b,h)) for a,b in [(-x,-y),(x,-y),(x,y),(-x,y)]]
   groups.append([self.vert(V(p)+(B@v if B is not None else v))for v in vs])
  self.join(*groups,k,False);self.face(groups[0][::-1],k);self.face(groups[1],k)
 def complete(self,parent=None):
  mesh=bpy.data.meshes.new(self.n);mesh.from_pydata(self.v,[],self.f)
  keys=list(dict.fromkeys(self.parts))
  for k in keys:mesh.materials.append(self.mat[k])
  mt={k:j for j,k in enumerate(keys)}
  mesh.polygons.foreach_set("material_index",[mt[k] for k in self.parts]);mesh.polygons.foreach_set('use_smooth',self.sm)
  mesh.update()
  return obj(self.n,parent,mesh)
def wrink(x,y,z,t,i):
 f=.026*cos(9*t+1.7*sin(z*24))+.025*cos(64*z+2.6*sin(2*t))+.012*cos(128*z+3*t)
 return x*(1+f),y*(1+f),z+.0035*sin(5*t+z*23)
def ridges(g,z,w,rx,ry,k='gold',x=0):
 g.tube([(z-w*.5,rx-.002,ry-.002,x),(z-w*.34,rx,ry,x),(z+w*.34,rx,ry,x),(z+w*.5,rx-.002,ry-.002,x)],k,32,False)
def waist(g):
 # held high on a wool tunic over the hips
 g.tube([(-.092,.128,.182),(-.074,.136,.177),(.013,.135,.166),(.085,.132,.148),(.098,.117,.148)],'wool',32,warp=wrink)
 for a in range(14):
  t=tau*(a+.5)/14
  g.orient((0,0,0),spin(t))
  end=-.285+.052*abs(sin(t))-.024*cos(2*t)
  # overlapping leather tassets
  for i in range(6):
   q=i/5;radx=.143+.055*q;rady=.174+.05*q
   b=[]
   for j in range(7):
    ang=t+(j-3)*.086
    xx=radx*cos(ang);yy=rady*sin(ang)
    z=.013+q*end+.013*(abs(j-3)/3)**2*q
    b.append(g.vert(spin(-t)@V((xx,yy,z))))
   if i:g.join(b,last,'brass' if i==5 and a%4==2 else ('black' if a%2 else 'leather'),True,False)
   last=b
  g.pin((.153,0,-.015),.006)
 g.orient()
def chest(g,red):
 # pelvis datum; z=.49 shoulder; neck centre z=.595
 waist(g)
 g.tube([(.05,.12,.15),(.145,.136,.165),(.21,.143,.177),(.28,.165,.204,.006),(.366,.172,.216,.009),(.455,.15,.219,.0),(.495,.129,.21),(.552,.089,.127),(.568,.088,.099)],'wool',40,warp=wrink)
 g.tube([(.473,.09,.107),(.534,.104,.108),(.583,.10,.093),(.65,.087,.084)],'shadow',30)
 # shaped overlapping breastplate and articulated lame skirts
 g.tube([(.185,.143,.175),(.203,.147,.177),(.263,.16,.197,.005),(.34,.180,.215,.007),(.415,.174,.216,.009),(.483,.15,.216),(.503,.14,.204),(.54,.105,.145)],'dark' if red else 'steel',44,False)
 for j in range(4):
  z=.08+j*.041
  x=.143+j*.006;y=.176+j*.008
  g.tube([(z,x+.003,y+.003),(z+.009,x+.006,y+.006),(z+.047,x,y),(z+.061,x-.003,y-.002)],['edge','dark','steel'],36,False)
  for i in range(16):
   a=i*tau/16
   g.pin(((x+.005)*cos(a),(y+.005)*sin(a),z+.017),.0043,'gold')
 # cloth hanging breast and tabard over tassets
 for side in [1,-1]:
  rows=[(-.382,.215,.102),(-.365,.212,.10),(-.33,.213,.10),(-.29,.208,.10),(-.21,.197,.096),(-.1,.174,.09),(.034,.144,.089),(.13,.15,.084),(.24,.176,.094),(.332,.194,.108),(.40,.19,.11),(.46,.169,.115),(.51,.139,.098),(.535,.111,.079)]
  for i,(z,x,w) in enumerate(rows):
   vs=[]
   for j in range(17):
    f=(j-8)/8
    fold=(.006+.004*max(-z*2,0))*cos(f*10+z*4)
    vs.append(g.vert((side*(x-.022*f*f+fold*.63+.009*min(1,abs(z-.075)*16)),w*f*side,z+(.019*abs(f)+.008*sin(j*1.4))*(i<3))))
   if i:
    for j in range(1,17):
     g.face((last[j-1],last[j],vs[j],vs[j-1]),'brass' if j in [1,16] or i==2 else 'cloth',True)
   last=vs
 # broad belt, bosses, buckle
 ridges(g,.075,.079,.156,.184,'black')
 for z in (.043,.107):g.circ(.157,.184,z,.003,'brass')
 for j in range(18):
  a=tau*j/18;g.pin((.157*cos(a),.184*sin(a),.078),.007,'gold')
 g.block((.16,0,.075),(.008,.093,.072),'leather')
 g.line([(.169,j,i+.075)for i,j in [(-.032,-.041),(-.032,.041),(.032,.041),(.032,-.041)]],.006,'gold',8,True)
 g.line([(.176,.044,.076),(.176,-.01,.076)],.004,'silver')
 # chest harness in fitted leather
 for s in (-1,1):
  pts=[(.112,.162,.495),(.152,.136,.448),(.181,.091,.395),(.202,.016,.319),(.185,-.041,.254),(.137,-.132,.172),(.067,-.168,.116)]
  pts=[(x+.013 if z>.21 else x,y,z) for x,y,z in pts]
  for i,(x,y,z) in enumerate(pts):
   p=V((x,y*s,z));q=V((0,.024*s,-.024))
   if i:
    u,v=prev
    g.face([g.vert(u),g.vert(v),g.vert(p+q),g.vert(p-q)],'leather',True)
   prev=(p-q,p+q)
   if i%2:g.pin(p+X*.003,.006)
  for a in [-1,1]:
   g.line([(x,(y+.024*a)*s,z-.024*a)for x,y,z in pts],.003,'brass')
  if not red:break
 # gorget and neck scarf draped off centre
 for i in range(3):
  g.tube([(.478+i*.022,.162-i*.012,.206-i*.019),(.49+i*.022,.161-i*.012,.207-i*.019),(.526+i*.022,.126-i*.012,.164-i*.019)],['gold' if i==0 else 'dark','steel'],40,False,warp=lambda x,y,z,t,j:(x,y,z-.024*cos(t)))
 for i in range(4):
  g.tube([(.49+i*.018,.115,.124),(.513+i*.018,.127,.132),(.53+i*.018,.106,.115)],'cloth',36,False,warp=lambda x,y,z,t,j:(x+.005*sin(3*t),y,z-.025*cos(t)+.013*cos(t*2+i*.5)))
 # cloak clasp
 for s in [-1,1]:
  p=(.146,s*.133,.46)
  g.oval(p,(.019,.043,.043),'gold',18,12);g.oval((.156,s*.133,.46),(.018,.032,.032),'brass',14)
  g.oval((.17,s*.133,.46),(.01,.017,.017),'silver',14)
 # thigh dagger and utility satchel
 g.orient((.01,-.186,.065),tilt(.16))
 g.oval((.013,-.014,-.042),(.083,.042,.082),'black',18)
 g.block((.01,-.027,-.045),(.133,.045,.13),'leather')
 g.block((.01,-.053,-.019),(.137,.018,.069),'black')
 g.block((.01,-.064,-.037),(.024,.006,.081),'brass')
 g.pin((.01,-.068,-.059),.009)
 g.orient()

def leg(g,lower):
 if not lower:
  rings=[(-.06,.057,.067),(-.022,.095,.086),(.03,.105,.098),(.095,.108,.103),(.135,.104,.089),(.173,.098,.091),(.214,.088,.087),(.24,.092,.09),(.29,.08,.078),(.32,.085,.077),(.346,.075,.072),(.36,.081,.076),(.38,.073,.074),(.402,.069,.064),(.434,.069,.064)]
  g.tube(rings,'wool',24,warp=wrink)
  for i in range(5):
   z=.26+i*.025;g.circ(.085-.0017*i,.079,z,.011,'wool')
  ridges(g,.303,.033,.093,.087,'black')
  for i in [-1,1]:
   g.block((.017,i*.085,.303),(.048,.009,.035),'brass');g.pin((.017,i*.091,.303))
 else:
  g.tube([(-.01,.072,.069),(.042,.078,.072),(.092,.072,.067),(.131,.088,.073,-.011),(.185,.086,.068,-.012),(.22,.079,.069,-.01),(.295,.063,.057,-.005),(.357,.058,.057),(.418,.062,.058),(.445,.056,.056)],'black',24,warp=wrink)
  for j in range(11):
   f=j/10;r=.086-.024*max(0,(f-.43)/.57)
   g.circ(r,.071-f*.011,.096+f*.268,.0085,'leather',-.01)
  for j in range(3):ridges(g,[.096,.196,.323][j],.029,[.094,.095,.073][j],[.079,.079,.071][j],'black',-.007)
  for i,(z,r) in enumerate([(.04,.080),(.056,.086),(.136,.090),(.245,.077),(.34,.068),(.362,.066)]):
   ring=[]
   for j in range(13):
    a=(j-6)*.211;ring.append(g.vert((r*cos(a)+.006+.01*(j==6),r*.92*sin(a),z+(.02*abs(sin(a)) if i==0 else 0))))
   if i:g.join(last,ring,'brass' if i in [1,5] else 'steel',True,False)
   last=ring
   if i in [1,3,4]:
    for s in [-1,1]:g.pin((r*.53+.006,s*r*.79,z+.012),.005)
  g.oval((.047,0,.015),(.056,.083,.080),'steel',18,12)
  g.oval((.091,0,.015),(.021,.058,.056),'dark',18,10)
  for s in [-1,1]:g.pin((.055,.084*s,.012),.012,'gold')
  for j in range(4):g.circ(.066,.063,.351+j*.018,.012,'black')
def foot(g):
 profile=[(-.089,.152,.074,.067),(-.078,.158,.077,.068),(-.063,.155,.073,.067),(-.052,.15,.073,.067),(-.035,.143,.071,.066),(-.016,.129,.069,.052),(.002,.092,.065,.019),(.027,.075,.065),(.059,.065,.061)]
 g.tube(profile,['shadow','shadow','leather','black','black','black','black','leather'],30)
 g.circ(.157,.076,-.065,.003,'wood',.066)
 for j in range(5):
  z=.008+j*.014
  g.line([(.122-j*.012-.026*abs(s),.054*s,z-.014-.02*abs(s)) for s in (-1,-.6,0,.6,1)],.004,'wood')
 g.block((-.036,0,-.085),(.105,.113,.012),'shadow')
def arm(g,fore,red):
 if fore:
  g.tube([(-.025,.056),(.004,.066),(.047,.074),(.082,.074),(.13,.066),(.204,.057),(.256,.05),(.296,.046)],'wool',24,warp=wrink)
  g.oval((0,0,.006),(.081,.081,.078),'dark',18,10)
  g.tube([(.054,.073),(.061,.081),(.072,.079),(.115,.075),(.19,.066),(.227,.062),(.241,.068),(.247,.06)],['brass','gold','leather','leather','leather','gold','brass'],26,False)
  for i in range(10):
   a=tau*i/10
   g.orient((0,0,0),spin(a))
   g.line([(.077,0,.081),(.076,0,.094),(.067,0,.18),(.063,0,.219)],[.008,.013,.011,.007],'dark' if red else 'steel',8)
   for x,z in ((.082,.091),(.069,.21)):g.pin((x,0,z),.004)
  g.orient()
  for z,r in [(.104,.086),(.203,.073)]:ridges(g,z,.018,r,r,'black')
  for i in range(3):g.circ(.054,.054,.253+i*.011,.009,'black')
 else:
  g.tube([(-.047,.052),(.007,.083),(.063,.093),(.099,.093),(.142,.088),(.153,.097),(.17,.081),(.2,.085),(.22,.078),(.24,.076),(.257,.08),(.3,.064),(.334,.056)],'cloth',28,warp=wrink)
  for i in range(5):
   rr=.089-.0038*i
   g.circ(rr,rr,.186+i*.022,.011,'wool' if i in (1,4) else 'cloth')
  for i in range(4):
   z=.168-i*.043;r=.095+i*.007
   g.tube([(z-.079,r-.021),(z-.052,r-.006),(z-.011,r+.003),(z,r+.002),(z+.005,r-.002)],['steel','dark' if red else 'steel','gold' if i==0 else 'edge','dark'],28,False)
   for j in range(9):
    a=tau*(j+.5)/9;g.pin(((r+.001)*cos(a),(r+.001)*sin(a),z-.018),.0048)
  g.oval((0,0,0),(.116,.117,.097),'steel',26,14)
def fist(g):
 g.oval((-.018,0,0),(.062,.053,.062),'black',16,10)
 for i in range(4):
  z=(i-1.5)*.026
  g.oval((.025,.001,z),(.026,.05,.016),'leather',12)
  g.oval((.033,.026,z),(.018,.022,.014),'black',10)
  g.line([(.043,-.016,z),(.048,0,z),(.043,.018,z)],.005,'wood',6)
 g.oval((.001,-.038,.029),(.042,.021,.025),'black',14,7,tilt(.5))
def weapon(g,red):
 fist(g)
 g.tube([(-.15,.008),(-.145,.024),(-.127,.035),(-.107,.032),(-.095,.022),(-.091,.017),(.077,.017),(.091,.024),(.099,.026)],['gold','steel','steel','gold','brass','black','gold','silver'],14)
 for j in range(13):g.circ(.017,.017,-.085+j*.013,.0023,'brass',n=12)
 # arched crosspiece and quillons oriented along X
 for d in (-1,1):
  g.line([(0,0,.096),(.047*d,0,.095),(.080*d,0,.088),(.104*d,0,.082),(.12*d,0,.092)],[.021,.014,.013,.011,.008],'gold' if red else 'silver',8)
  g.oval((.117*d,0,.09),(.012,.014,.016),'brass',10)
 g.oval((0,0,.098),(.035,.025,.029),'brass')
 for s in [-1,1]:g.oval((0,s*.022,.098),(.014,.008,.014),'gold')
 # forged steel blade, sharpened bevels and recessed central fuller
 for s in [1,-1]:
  for i,(z,w,b) in enumerate([(.11,.031,.008),(.137,.033,.0075),(.173,.031,.006),(.62,.024,.0048),(.749,.019,.004),(.799,.015,.0035),(.86,.00045,.00025)]):
   xs=[-1,-.79,-.36,-.22,0,.22,.36,.79,1];ys=[0,.67,1,.73,.62,.73,1,.67,0]
   v=[g.vert((-s*x*w,s*y*b,z))for x,y in zip(xs,ys)]
   if i:
    for j in range(8):g.face([prev[j],prev[j+1],v[j+1],v[j]],['blade','edge','silver','steel','steel','silver','edge','blade'][j])
   prev=v
def shield(g,red):
 # built in local XY, transformed to face +X in the pose
 g.tube([(-.034,.339),(-.024,.355),(.004,.356),(.014,.338)],['black','silver','black'],72)
 # planks in segmented radial painted field, alternating dark and coloured leather 
 for i in range(96):
  a=tau*i/96;b=tau*(i+1)/96
  for j,(r,r2) in enumerate(zip([.068,.118,.26,.294],[.118,.26,.294,.348])):
   def pt(t,d,l):return (d*cos(t+l),d*sin(t+l),.035-.063*d)
   rot=(.12 if red else -.19)
   col='paint' if ((i//(12 if red else 16))%2==0) else ('wool' if red else 'dark')
   g.face([g.vert(pt(a,r,r*rot*6)),g.vert(pt(a,r2,r2*rot*6)),g.vert(pt(b,r2,r2*rot*6)),g.vert(pt(b,r,r*rot*6))],col)
 for r,w,z,k in [(.353,.013,.006,'steel'),(.342,.006,.016,'gold'),(.32,.004,.014,'brass'),(.296,.002,.018,'gold'),(.13,.004,.028,'gold'),(.105,.008,.031,'brass')]:
  g.circ(r,r,z,w,k,n=72)
 g.circ(.349,.349,-.026,.008,'brass',n=64)
 for i in range(32):
  a=i*tau/32;g.pin((.331*cos(a),.331*sin(a),.016),.0065,'gold')
 # handmade radial tracery
 N=8 if red else 6
 for j in range(N):
  a=(j+.5)*tau/N+(.17 if red else -.24)
  g.orient(zero,spin(a))
  for s in (-1,1):
   if red:ps=[(.138,0,.03),(.174,s*.036,.028),(.226,s*.027,.025),(.255,0,.022),(.215,-s*.022,.025)]
   else:ps=[(.139,0,.03),(.18,s*.058,.029),(.245,s*.06,.023),(.226,s*.019,.024),(.201,s*.031,.026),(.214,s*.042,.025)]
   g.line(ps,.0047,'gold' if red else 'pale',6)
  g.line([(.157,0,.031),(.266,0,.023),(.283,0,.02)],[.007,.012,.001],'gold' if red else 'pale')
  g.pin((.191,0,.034),.009,'silver')
 g.orient()
 g.oval((0,0,.029),(.103,.103,.079),'steel',40,18)
 for i in range(12):
  a=tau*i/12;g.pin((.117*cos(a),.117*sin(a),.034),.0058)
 g.circ(.049,.049,.097,.003,'brass')
 g.oval((0,0,.107),(.026,.026,.011),'gold')
 g.line([(-.119,0,-.036),(-.108,0,-.086),(.108,0,-.086),(.119,0,-.036)],.019,'black',10)
 g.oval((0,0,-.087),(.07,.052,.056),'black',16)
def cape(g,red):
 # natural hanging wool in pinched folds, locally down
 for i in range(25):
  z=i/24
  vs=[]
  for j in range(41):
   f=(j-20)/20
   w=(.211+.098*z+.024*sin(5*z))*f
   p=-.022-.135*sin(z*2.1)-.038*z+.092*f*f*(1-z)
   p+=sin(f*15+.5*z)*(.019+.009*z)+.007*cos(f*30+z*3)
   vs.append(g.vert((p,w,-z*(1.052-.14*abs(f)**2)+.037*f*f+.011*z*sin(f*13))))
  if i:
   for j in range(1,len(vs)):g.face([last[j-1],last[j],vs[j],vs[j-1]],'brass' if i==23 or j in [2,39] else ('cloth' if i<24 and j not in [1,40] else 'wool'),True)
  last=vs
def knight(red):
 mats=foundry(red);who='Cinder' if red else 'Mariner'
 def piece(name,fun,*args):
  g=Geo(who+' / '+name,mats);fun(g,*args);return g.complete()
 top=piece("Hauberk",chest,red)
 bits={'chest':top,'sword':piece("Longsword",weapon,red),'shield':piece("Shield",shield,red),'cape':piece("Mantle",cape,red)}
 for j in [-1,1]:
  for name,f,p in [('thigh',leg,[False]),('calf',leg,[True]),('boot',foot,[]),('upper',arm,[False,red]),('lower',arm,[True,red])]:
   bits[name+str(j)]=piece(name+str(j),f,*p)
 head=obj(who+' / Helm')
 import helms
 helms.build(head,red,mats)
 bits['head']=head
 return bits

