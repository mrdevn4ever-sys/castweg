"""Undertow. Kinematic blocking, blade contact constraints and follow-through."""
from first import *
from footwork import stance,legs
from functools import lru_cache
from tangents import curve
fps=30
beats=[80,100,121,164,234,258,283,310]
contacts=[(k/fps,a,b)for k,(a,b)in zip(beats,[(0,'block'),(1,'bash'),(1,'steel'),(0,'low'),(1,'block'),(0,'bash'),(0,'steel'),(0,'armor')])]
R=spin(pi)
def span(t,a,b):return smooth(clamp((t-a)/(b-a)))
def pulse(dt,dur):return 0 if dt<0 else dt/dur*math.exp(1.-dt/dur)
def soft(t,rows,r):
 u=curve(t,rows);l=curve(t-r,rows);h=curve(t+r,rows)
 return tuple(.56*x+.22*(a+b) for x,a,b in zip(u,l,h))
@lru_cache(None)
def gait(t,red):
 x,h,yaw,lean,bank,pitch=soft(t,body[red],.054)
 return stance(t,red,x,h,yaw)
@lru_cache(None)
def core(t,red):
 x,h,yaw,lean,bank,pitch=soft(t,body[red],.054)
 # The pelvis drives the movement. The thorax and the helm catch up later.
 yaw=soft(t-.016,body[red],.058)[2]*.91
 pts,root,hips=gait(t,red);root=root.copy()
 if not red or t<11.34:
  z=root.z
  filtered=.34*z+sum(weight*gait(t+k,red)[1].z for offset,weight in [(.038,.225),(.076,.105)]for k in (-offset,offset))
  root.z+=min(.005,filtered-z)*(1.-red*span(t,10.74,11.34))
 push=0
 for hit,owner,k in contacts:
  dt=t-hit
  if not 0<=dt<.58:continue
  f=pulse(dt,.073)
  if k=='steel':
   bank+=1.8*f;lean-=2*f
  elif red==owner:
   lean+=1.9*f;yaw+=2.8*f
  else:
   m=(1.08 if k=='bash' else 1.42 if k=='armor' else .78)
   lean-=3.7*m*f;bank+=2.7*m*f
   pitch-=5.3*m*pulse(dt,.106)
   push+=.052*m*pulse(dt,.038)
 # Breathing, balance and counterturn in the guard.
 st=4.02*t+.95*red
 lean+=1.04*sin(st)
 U=spin(rad(yaw))@tilt(rad(lean))@roll(rad(bank))
 palm=soft(t,shields[red],.047)
 sh=V((root.x+palm[0]-push, palm[1]+root.y*.5, palm[2]+.009*cos(st)-.40*push))
 S=spin(rad(palm[3]+1.35*sin(st)))@tilt(rad(palm[4]-push*87))@roll(rad(palm[5]+push*60))@basis(Y,Z,X)
 return pts,root,U,yaw,lean,bank,pitch,hips,sh,S
def guard(t,red):
 a=core(t,red)
 sh=a[8].copy();S=a[9]
 for hit,owner,k in contacts:
  dt=t-hit
  if k!='bash' or not -.235<dt<.243:continue
  # Both bosses share one moving point. The shoulder follows the checked shield.
  center=(a[1].x-core(t,1-red)[1].x)*.5
  side=1. if owner==red else -1.
  goal=V((center+side*(.071+.043*pulse(dt,.058)),side*.009,1.283-.053*pulse(dt,.072)))
  goal-=S@Z*.118
  if dt<0:
   w=span(dt,-.235,0.)
   goal.x-=(-dt)*(.96 if owner==red else .33)
  else:w=1.-span(dt,.017,.243)
  sh=sh.lerp(goal,w)
 return sh,S
# Sword grip relative to pelvis in plan. Height is measured from the ground.
# Vectors specify blade direction. The last component is pronation in degrees.
low=(.334,-.378,1.021,.945,.082,-.17,6)
ready=(.368,-.344,1.159,.612,.22,.77,4)
rise=(.296,-.396,1.435,.19,.124,.955,3)
high=(.084,-.394,1.83,-.72,-.018,.692,1)
brace=(.432,-.31,1.346,.59,.374,.832,4)
reset=(.259,-.412,1.16,.666,-.257,.774,21)
guards=[
 [(0,*low),(.62,.376,-.365,1.08,.983,.144,.025,2),(1.29,*ready),(1.80,.268,-.362,1.205,.427,.06,.901,1),
 (2.15,*rise),(2.38,*high),(2.78,.432,-.345,1.576,.743,.177,.649,-3),(3.12,*ready),
 (3.37,.234,-.446,1.16,.39,-.194,.904,14),(3.54,.155,-.435,1.164,.725,-.14,.723,24),
 (3.81,.361,-.363,1.096,.94,.188,.382,12),(4.05,*brace),(4.56,*brace),
 (4.90,.282,-.448,1.207,.678,-.337,.69,31),(5.215,.09,-.57,1.098,.008,-.973,.149,50),
 (5.53,.479,-.335,.955,.963,.142,.032,47),(5.89,.348,-.429,1.112,.935,-.206,.286,24),
 (6.4,*low),(6.97,*ready),(7.31,*ready),(7.82,.167,-.451,.925,.812,-.358,-.256,16),
 (8.23,.235,-.418,.989,.973,-.329,-.088,22),(8.56,.091,-.423,1.072,.726,-.392,.467,19),
 (8.85,*rise),(9.12,*high),(9.48,*brace),(9.77,.226,-.472,1.388,.30,-.651,.744,39),
 (10.016,.123,-.49,1.172,.687,-.671,.246,47),(10.244,.418,-.35,1.201,.962,.123,.151,26),
 (10.36,.523,-.218,1.211,.955,.167,.173,24),(10.61,.369,-.335,1.208,.804,.344,.406,21),
 (10.986,.354,-.368,1.337,.829,.266,.463,15),(11.61,.485,-.228,1.147,.968,.202,-.03,11),
 (12.14,.491,-.22,1.116,.984,.19,-.088,13),(12.50,.455,-.214,1.121,.977,.18,-.061,14)],
 [(0,*ready),(.79,*low),(1.33,.37,-.361,1.147,.872,.114,.51,8),(1.94,*ready),
 (2.29,.312,-.395,1.125,.9,-.144,.514,5),(2.64,.21,-.429,1.052,.769,-.226,.584,12),
 (2.87,.135,-.433,1.121,.722,-.411,.611,20),(3.25,.132,-.45,1.17,.355,-.53,.796,15),
 (3.56,*rise),(3.775,*high),(4.075,*brace),(4.54,*brace),(4.87,.377,-.413,1.44,.597,-.09,.803,12),
 (5.27,*ready),(5.57,.156,-.439,1.282,.471,-.279,.83,11),(6.08,*low),
 (6.53,.332,-.381,1.209,.73,.081,.696,6),(7.042,*rise),(7.46,.021,-.387,1.761,-.843,.08,.517,1),
 (7.578,*high),(7.96,.424,-.352,1.567,.929,.105,.257,-2),(8.27,.341,-.386,1.36,.667,-.117,.746,7),
 (8.55,.232,-.46,1.103,.52,-.17,.84,6),(8.81,.281,-.497,1.174,.624,-.433,.659,18),(9.184,.399,-.35,1.105,.866,.107,.423,17),
 (9.46,*brace),(9.716,.386,-.412,1.52,.774,.043,.722,17),(10.026,.162,-.483,1.628,.163,-.264,.952,11),
 (10.322,.052,-.41,1.731,-.548,-.138,.812,6),(10.586,.105,-.526,1.496,-.29,-.59,.788,18),
 (10.941,.255,-.486,.906,.671,-.479,.114,28),(11.291,.491,-.313,.533,.842,-.156,-.436,20),
 (11.426,.543,-.282,.442,.883,-.168,-.454,19),(11.84,.475,-.281,.512,.891,-.294,-.35,24),
 (12.5,.419,-.318,.502,.9,-.269,-.404,24)]]
def free(t,red):
 grip=curve(t,guards[red]);root=core(t,red)[1]
 st=3.49*t+red
 w=V(grip[:3])+V((root.x,root.y*.66+.012*cos(st),.014*sin(st)+.018*math.sin(7.7*t)*math.exp(-t*.6)))
 return w,V(grip[3:6]).normalized(),grip[-1]
def mixdir(a,b,w):
 return Q((1.,0.,0.,0.)).slerp(a.rotation_difference(b),clamp(w))@a
def startpose(t,red,hit,owner,kind):
 r=core(t,red)[1]
 target=core(t,1-red)
 if kind=='steel':
  dt=max(0,t-hit)
  amt=(1 if owner==red else -1)
  # Slide on the bind, visibly yield, then press back.
  slide=.074*sin(dt*7.1)*math.exp(-dt*1.32)
  lift=.065*pulse(dt,.118)
  w=V((r.x+.47+amt*slide*.34,-.253+amt*.036*sin(dt*8),1.342+.047*amt-lift+.055*sin(dt*9+.5)))
  cross=V(((r.x-target[1].x)*.5+slide*amt,-.037*amt*sin(dt*7), (1.698 if hit<6 else 1.607)-lift+.036*sin(dt*12)))
  return w,(cross-w).normalized(),10.
 if kind=='armor':
  dst=R@(target[1]+target[2]@V((.212,.013,.337)))
  wz=1.228;wy=-.249;tw=25.
 else:
  sh,S=guard(t,1-red)
  dst=R@(sh+S@V((.078,.188 if kind=='block' else -.17,.027)))
  wz=1.756 if kind=='block' else .944
  wy=-.426 if kind=='block' else -.495
  tw=1. if kind=='block' else 49.
 x=dst.x-sqrt(max(.13,.86**2-(wz-dst.z)**2-(wy-dst.y)**2))
 w=V((x,wy,wz))
 return w,(dst-w).normalized(),tw
def intent(t,red):
 w,d,tw=free(t,red)
 for hit,owner,k in contacts:
  dt=t-hit
  if k=='bash' or (k!='steel' and owner!=red):continue
  lock=(.438 if hit<6 else .052) if k=='steel' else (.019 if k=='armor' else 0.)
  lead=.284 if k!='armor' else .175
  if not -lead<dt<lock+.244:continue
  if dt<0:
   # The sword follows a lagging circular arc, carrying speed to contact.
   a,b,c=free(hit-lead,red)
   h,g,z=startpose(hit,red,hit,owner,k)
   f=1.+dt/lead
   u=f*f*(1.88-.88*f)
   v=f*f*(1.73-.73*f)
   if k=='steel' and red!=owner:v=f*f*(1.65-.65*f)
   w=a.lerp(h,u)
   if k=='block' or (k=='steel' and owner==red):w.z+=.083*sin(pi*f)**2
   if k in ('armor','low'):w.y-=.047*sin(pi*f)**2
   d=mixdir(b,g,v)
   tw=ls(c,z,smooth(f))
  else:
   a,b,c=startpose(hit+min(dt,lock),red,hit,owner,k)
   dt-=lock
   if dt>0:
    # Follow the impact briefly. Shield and blade then separate.
    f=pulse(dt,.062)
    if k=='block':
     a+=V((.061,-.017,-.092))*f
     b=tilt(-.19*f)@b
    elif k=='low':
     a+=V((.057,.063,-.021))*f
     b=spin(.057*f)@b
    elif k=='armor':
     a+=V((-.066,-.017,.021))*f
     b=tilt(-.075*f)@b
   u=span(dt,0,.244)
   w=a.lerp(w,u);d=mixdir(b,d,u);tw=ls(c,tw,u)
 return w,d.normalized(),tw


@lru_cache(None)
def hands(t,red):
 wrist,d,tw= intent(t,red)
 # Short filter at recoveries. Do not filter across the actual contacts.
 distance=min(abs(t-a) for a,b,c in contacts)
 radius=.035*span(distance,.025,.105)
 if radius>0:
  l,a,f=intent(t-radius,red);r,b,g=intent(t+radius,red)
  wrist=wrist*.5+(l+r)*.25
  d=(d*2+a+b).normalized()
  tw=tw*.5+.25*(f+g)
 return wrist,d,tw
def posed(t,red):
 points,root,U,yaw,lean,bank,pitch,hips,_,_=core(t,red)
 wrist,d,tw=hands(t,red);sh,S=guard(t,red)
 # A springy extension limit keeps the elbow from ever locking.
 def reach(j,p):
  shoulder=root+U@V((.001,.21*j,.468))
  delta=p-shoulder
  r=delta.length
  dist=.5*(r+.647-sqrt((r-.647)**2+.00015))
  return shoulder,shoulder+delta.normalized()*dist
 arm,wrist=reach(-1,wrist);other,hand=reach(1,sh-S@Z*.088)
 sh=hand+S@Z*.088
 return points,root,U,yaw,lean,bank,pitch,hips,wrist,d,tw,sh,S,arm,other
def pose(bits,t,red,plans):
 W=spin(pi*red)
 points,root,U,yaw,lean,bank,pitch,hips,wrist,d,tw,sh,S,arm,other=plans[red]
 def put(key,p,r):place(bits[key],W@p,W@r)
 put('chest',root,U)
 # Aim the visor across the guard. Neck rotation absorbs the thorax turn.
 enemy=plans[1-red]
 ht=root+U@V((.028,0,.657))
 aim=R@(enemy[1]+enemy[2]@V((.028,0,.645)))-ht
 focus=math.degrees(atan2(aim.y,aim.x))
 turn=clamp(focus*.81+yaw*.131+1.6*sin(t*4+red),-20,20)
 put('head',ht,spin(rad(turn))@tilt(rad(pitch+2+.88*sin(4*t+red)))@roll(rad(bank*.39)))
 cloth=spin(rad(yaw*.65))@tilt(rad(10+lean*.36+34*red*span(t,10.75,11.34)))@roll(rad(bank*.38))
 put('cape',root+U@V((-.101,0,.488)),cloth)
 # Test the last segment against the shield face before solving the elbow.
 face=R@enemy[11];normal=R@enemy[12]@Z;axis=d.dot(normal)
 if axis<-.08:
  near=(wrist-face).dot(normal)
  q=wrist+d*clamp((near-.023)/(-axis),.1,.86)-face
  r=(q-normal*q.dot(normal)).length
  shell=.024+.094*(1-span(r,.049,.129))
  extra=max(0.,shell-(near+.86*axis))*(1-span(r,.36,.45))
  if near>0:wrist=wrist+normal*min(.21,extra)
 # The hilt follows the plane of the cut without changing reference axes.
 ref=roll(rad(tw))@(-Y)
 dd=d.cross(ref).normalized()
 swordR=basis(dd,d.cross(dd),d)
 put('sword',wrist,swordR);put('shield',sh,S)
 legs(bits,t,red,points,root,hips)
 for j in [1,-1]:
  shoulder=arm if j<0 else other
  end=wrist if j<0 else sh-S@Z*.088
  vec=(end-shoulder).normalized()
  # Parallel transport of the elbow hinge from a neutral guard.
  pole=X.rotation_difference(vec)@V((0,.59*j,-1.))
  c=skeleton(shoulder,end,pole,.328,.329)
  hinge=(end-c).cross(c-shoulder).normalized()
  for name,p,q,l in [('upper',shoulder,c,.328),('lower',c,end,.329)]:
   z=(q-p).normalized()
   B=basis(hinge.cross(z),hinge,z)
   put(name+str(j),p,B)
   bits[name+str(j)].scale.z=(q-p).length/l
def stage(A,B,t):
 p=[posed(t,i)for i in (0,1)]
 pose(A,t,0,p);pose(B,t,1,p)
 return p

# A quiet camera keeps foot placement visible through the exchanges.
shots=[
 [[0,-2.15,-5.43,.848,-.12,0,1.02,32],[1.91,-.653,-4.63,1.18,-.06,0,1.024,34]],
 [[1.91,.221,-1.78,1.37,-.796,-.021,1.47,49],[2.356,.135,-1.935,1.286,-.74,.01,1.459,45]],
 [[2.356,.562,-4.41,1.345,-.009,0,1.095,34],[3.33,-.058,-4.276,1.101,-.07,0,1.07,34],[3.83,-.538,-4.132,1.092,-.095,0,1.127,35]],
 [[3.83,-.77,-3.46,1.01,-.047,0,1.429,42],[4.61,-.143,-3.114,1.263,-.09,.02,1.422,42]],
 [[4.61,.81,-4.71,1.56,-.026,0,.995,32],[5.47,.348,-4.586,1.269,.091,.01,1.01,34],[6.49,-.576,-4.712,.935,.11,0,1.023,35]],
 [[6.49,-.648,-1.721,1.408,1.138,.01,1.505,57],[7.321,-.381,-1.936,1.512,.872,.049,1.548,54]],
 [[7.321,-.991,-4.355,1.017,.069,.01,1.132,34],[8.181,-.267,-4.106,.952,-.03,0,1.098,35],[8.979,.515,-4.015,1.105,.032,0,1.105,35]],
 [[8.979,1.075,-3.87,1.49,.122,-.037,1.296,37],[9.99,-.461,-3.729,1.218,.241,.01,1.293,38]],
 [[9.99,-1.469,-2.885,2.781,.384,0,1.234,41],[10.39,-1.232,-2.786,2.626,.471,0,1.237,41],[10.879,-.692,-3.207,2.111,.518,0,1.165,38]],
 [[10.879,-.84,-4.493,1.16,.514,.02,.956,34],[12.50,.229,-4.171,.955,.52,.018,.989,34]]]
def lens(t):
 seq=next((s for s in reversed(shots) if t>=s[0][0]),shots[0])
 a=curve(t,seq)
 p=V(a[:3]);q=V(a[3:6])
 for hit,owner,k in contacts+[(11.34,0,'fall')]:
  dt=t-hit
  if 0<dt<.32:
   f=(.013 if k in ('bash','fall','armor') else .007)*math.exp(-12*dt)
   q+=V((sin(37*dt)*f*(1-2*owner),0,sin(48*dt)*f))
 return p,q,a[-1]

