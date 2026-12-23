from first import *

def plan(t,red):
  points=[footat(t,red,j) for j in (1,-1)]
  x,h,yaw,lean,bank,pitch=track(t,body[red])
  mid=(points[0][0].x+points[1][0].x)*.5;step=points[0][1]+points[1][1]
  st=t*3.65+red
  h+=.026*step+.007*sin(st)
  # shift weight through hips while preserving the planted support foot 
  if red and t>10.7: x+=.036*smooth(clamp((t-10.7)*2))
  root=V((mid+x,.019*sin(t*3.4)-.042*(points[0][1]-points[1][1]),h))
  upper=spin(rad(yaw))*1.0 @tilt(rad(lean))@roll(rad(bank))
  blade=track(t,swords[red],.42);guard=track(t,shields[red],.6)
  wrist=V(blade[:3])+V((root.x,.009*cos(st),.015*sin(4*t+red)))
  direction=V(blade[3:6]).normalized()
  origin=V(guard[:3])+V((root.x,0,.012*cos(st)))
  shieldR=spin(rad(guard[3]))@tilt(rad(guard[4]))@roll(rad(guard[5]))@basis(Y,Z,X)
  return points,root,upper,yaw,lean,bank,pitch,wrist,direction,blade[6],origin,shieldR
contacts=[(2.6667,0,'block'),(3.33333,1,'bash'),(4.04167,1,'steel'),(5.45833,0,'low'),(7.79167,1,'block'),(8.58333,0,'bash'),(9.41667,0,'steel'),(10.33333,0,'armor')]
def pose(bits,t,red,plans):
 W=spin(pi*red)
 points,root,U,yaw,lean,bank,pitch,wrist,d,twist,sh,S=plans[red]
 def put(key,p,r):place(bits[key],W@p,W@r)
 put('chest',root,U)
 ht=root+U@V((.028,0,.657))
 put('head',ht,spin(rad(yaw*.29+4*sin(t*2.67+red)))@tilt(rad(pitch+3+1.75*sin(t*4+red)))@roll(rad(bank*.44)))
 cloak=spin(rad(yaw*.71+6*sin(4*t)))@tilt(rad(11+3*sin(t*5+red)+max(0,lean)*.22))@roll(rad(4*cos(t*6+red)+bank*.31))
 if red and t>10.7:cloak=cloak@tilt(rad(smooth(clamp((t-10.7)*1.7))*35))
 put('cape',root+U@V((-.101,0,.488)),cloak)
 # match contact on specific pieces of armour
 for hit,owner,kind in contacts:
  dt=t-hit
  if not -.24<dt<(.68 if kind=='steel' and hit<6 else .41):continue
  target=plans[1-red]
  if kind=='steel':
   lock= .53 if hit<6 else .032
   factor=smooth(clamp(1+min(0,dt+.017,lock-dt)/.20))
   # both wrists must remain below the crossing, one raised slightly higher
   goal=V((root.x+.486,-.252,1.39 if red==owner else 1.285))
   wrist=wrist.lerp(goal,factor)
   cross=V(((root.x-target[1].x)*.5,0,1.672 if hit<6 else 1.558))
   d=d.lerp((cross-wrist).normalized(),factor).normalized()
  elif kind=='bash':
   factor=smooth(clamp(1-abs(dt)/.192))
   sx=(root.x-target[1].x)*.5+(.103 if red==owner else -.103)-.114
   sh.x=ls(sh.x,sx,factor)
   sh.y=ls(sh.y,.006,factor)
   sh.z=ls(sh.z,1.287,factor)
  elif red==owner:
   w=smooth(clamp(1+min(dt,.045-dt)/(.206 if dt<0 else .188)))
   if kind=='armor':
    dst=-(target[1]+target[2]@V((.197,0,.339)));dst.z=-dst.z
    wz=1.23;wy=-.23
   else:
    dst=target[10]+target[11]@V((.07,.175 if kind=='block' else -.16,.042))
    dst=V((-dst.x,-dst.y,dst.z))
    wz=1.809 if kind=='block' else .969
    wy=-.432 if kind=='block' else -.554
   goal=V((dst.x-sqrt(max(.125,.86**2-(wz-dst.z)**2-(wy-dst.y)**2)),wy,wz))
   wrist=wrist.lerp(goal,w)
   d=d.lerp((dst-goal).normalized(),w).normalized()
   if kind!='armor':
    # Blade must meet the face or the boss rather than travel through it.
    own=spin(pi)@target[10]
    S2=spin(pi)@target[11]
    near=S2.transposed()@(wrist-own)
    axis=S2.transposed()@d
    if axis.z<-.14:
     h=near+axis*clamp((near.z-.04)/(-axis.z),0,.86)
     rho=sqrt(h.x*h.x+h.y*h.y)
     edge=(1-smooth(clamp((rho-.35)/.08)))
     shell=.045+.074*(1-smooth(clamp((rho-.04)/.09)))
     wrist+=S2@Z*max(0.,shell-near.z-.86*axis.z)*edge
 # orient fist to ensure unobstructed grip and natural blade edge
 ref=V((0,-1,0)) if abs(d.y)<.88 else V((0,-.3,-1))
 dd=d.cross(ref).normalized()
 swordR=basis(dd,d.cross(dd),d)@spin(rad(twist))
 put('sword',wrist,swordR);put('shield',sh,S)
 for j in [1,-1]:
  s=str(j)
  a,up=points[j==-1]
  orient=spin(rad(8 if j==1 else -36))
  if red and t>10.76 and j<0:orient=orient@tilt(rad(smooth(clamp((t-10.76)*1.55))*34))
  put('boot'+s,a+Z*.001,orient@tilt(.17*up))
  hip=root+V((.008,j*.103,.011))
  knee=(1,j*.35,0)
  if red and j<0 and t>10.73:
   frac=smooth(clamp((t-10.73)/.63))
   c=skeleton(hip,a,V(knee),.455,.452)
   c=c.lerp(V((a.x+.455,-.173,.083)),frac)
   for k,p,q in [('thigh',hip,c),('calf',c,a)]:
    put(k+s,p,along(p,q,X+Z*.13))
    bits[k+s].scale.z=(q-p).length/.45
  else:limb(bits,W@hip,W@a,W@V(knee),.456,.45,'thigh'+s,'calf'+s,W@X)
  shoulder=root+U@V((.001,.21*j,.468))
  end=wrist if j<0 else sh-S@Z*.088
  delta=(end-shoulder)
  if j==-1:
   pole=V((-.45,-.76,-.89))
   if delta.y<-.38:pole.z-=.3
  else:pole=V((-.35,.95,-.9))
  limb(bits,W@shoulder,W@end,W@pole,.328,.329,'upper'+s,'lower'+s,W@Y)
def stage(A,B,t):
 p=[plan(t,i)for i in (0,1)]
 pose(A,t,0,p);pose(B,t,1,p)
 return p
# time, position x y z / target x y z / lens
shots=[
 [[0,-2.28,-5.11,.79,-.12,0,1.08,32],[1.86,-.71,-4.42,1.17,-.05,0,1.10,34]],
 [[1.86,.27,-1.57,1.56,-.85,-.05,1.509,53],[2.38,.197,-1.78,1.23,-.707,.025,1.471,47]],
 [[2.38,1.18,-3.5,1.56,.06,0,1.22,36],[2.983,.23,-3.47,1.393,.049,0,1.228,38],[3.642,-.48,-3.633,1.083,-.084,0,1.146,37]],
 [[3.642,-1.28,-3.625,.865,-.097,0,1.40,44],[4.15,-.473,-3.24,1.18,-.087,0,1.36,46],[4.77,.463,-2.66,1.34,-.092,.02,1.42,42]],
 [[4.77,1.285,-4.33,1.87,-.017,0,1.002,31],[5.48,.299,-4.222,1.217,.11,.01,1.043,33],[6.255,-.75,-4.61,.775,.111,0,1.078,34]],
 [[6.255,-.674,-1.558,1.44,1.11,.02,1.546,57],[7.375,-.487,-1.893,1.499,.851,.071,1.558,54]],
 [[7.375,-1.518,-3.984,1.037,0,0,1.254,36],[7.886,-.54,-3.485,.881,-.10,.02,1.222,38],[8.847,.684,-3.628,1.365,.03,0,1.268,41]],
 [[8.847,1.46,-3.813,2.057,.10,-.07,1.24,35],[9.61,-.359,-3.875,1.61,.24,0,1.31,40],[10.03,-.916,-3.21,1.48,.26,0,1.274,36]],
 [[10.03,-1.755,-2.56,3.219,.41,0,1.255,43],[10.38,-1.427,-2.421,3.125,.51,0,1.254,43],[10.883,-.407,-3.219,2.235,.532,0,1.205,36]],
 [[10.883,-1.051,-4.462,1.175,.498,.026,1.018,36],[12.5,.155,-3.962,.874,.53,0,1.023,35]]]
def lens(t):
 seq=next((s for s in reversed(shots)if t>=s[0][0]),shots[0])
 a=track(t,seq,.23)
 p=V(a[:3]);q=V(a[3:6])
 for hit,owner,k in contacts+[(11.34,0,'fall')]:
  dt=t-hit
  if 0<dt<.33:
   f=.043*math.exp(-10*dt)
   q+=V((sin(74*dt)*f,0,sin(61*dt)*f*.74))
 q+=V((.006*sin(12*t),.003*cos(t*8),.006*sin(7*t)))
 return p,q,a[-1]

