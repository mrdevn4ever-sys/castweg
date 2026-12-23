"""Ground contacts and constant-length, pole-guided lower-body rig."""
from first import *

_THIGH=.456
_SHIN=.450
_STRETCH=_THIGH+_SHIN-.010
_SIDES=(1,-1)

def _ramp(t,a,b):
    return smooth(clamp((t-a)/(b-a)))

def _base(t,red,j):
    # Stride from the choreographed marks. Only the airborne shoe can
    # translate. Footfall is a heel contact, followed by a short heel rocker.
    marks=steps[red][int(j<0)]
    x=marks[0][1]
    pitch=lift=air=0.
    for at,dest in marks[1:]:
        delta=dest-x
        amount=clamp(abs(delta)/.40,.22,1)
        dt=clamp(.6*abs(delta)+.115,.22,.425)
        if t<at-dt: break
        a=clamp((t-at+dt)/dt)
        if t<=at:
            air=sin(pi*a)**2
            # Pitch forward on toe-off and present the heel on landing.
            sign=1 if delta>=0 else -1
            pitch=sign*(12+7*amount)*(_ramp(a,0,.28)-_ramp(a,.28,.73))
            pitch-=sign*(4+4*amount)*_ramp(a,.58,.92)
            lift=(.033+.047*amount)*air
            x+=delta*smooth(a)
            break
        x=dest
        pitch=-(1 if delta>=0 else -1)*(4+4*amount)*(1-_ramp(t,at,at+.106))
    return x,air,lift,pitch

def _shoe(x,j,air,lift,pitch,heading):
    # Profile follows smith.foot. The active sole point remains fixed in
    # world space during the roll. Positive pitch rotates about the toe.
    yaw=spin(rad(heading))
    basis3=yaw@tilt(rad(pitch))
    pivot=V((.219 if pitch>0 else -.0885,0,-.091))
    axle=V((x,j*(.172+.021*air),.092+lift))+yaw@pivot-basis3@pivot
    return axle,basis3

def _hip(root,j,hipsYaw):
    return root+spin(rad(hipsYaw))@V((.008,.103*j,.006))

def _resting_knee(ankle):
    # Patella guard projects a little over 10 cm. Keep the rear greave
    # sloping back to a raised heel instead of stretching down to the sand.
    z=.113
    return V((ankle.x+sqrt(max(0,_SHIN**2-(ankle.z-z)**2)),ankle.y,z))

def stance(t,red,x,h,yaw):
    raw=[_base(t,red,j) for j in _SIDES]
    front,back=(r[0] for r in raw)
    # Spread the momentum of each advancing boot over adjacent frames.
    # These same marks drive the wrist targets, so do not add rocker offsets.
    center=(front+back)*.5
    centers=[sum(footat(t+s,red,j)[0].x for j in _SIDES)*.5 for s in (-.083,.083)]
    shift=clamp(.24*(centers[0]+centers[1]-2*center),-.024,.024)
    load=sum(-j*footat(t+.035,red,j)[1] for j in _SIDES)
    width=front-back
    advance=_ramp(width,.50,.91)
    kneel=_ramp(t,10.74,11.34) if red else 0.
    # The pelvis remains open over a stable base, with a delayed fraction
    # of the shoulder twist. Transfer weight toward the planted leg.
    prior=track(max(0,t-.075),body[red])[2]
    hipsYaw=-15.-10.*advance+.16*prior+.085*yaw-3.2*load
    hipsYaw=ls(hipsYaw,-10.,kneel)
    lateral=ls(.034*load+.012*sin(3.31*t+red)+.064*x,-.022,kneel)
    rx=center+x+shift+(.036*_ramp(t,10.7,11.2) if red else 0)
    points=[]
    for j,(ax,air,lift,pitch) in zip(_SIDES,raw):
        if j<0:
            # The rear foot pushes into a lunge, rolling about its toe.
            push=_ramp(rx-ax,.262,.542)
            pitch+=push*(25.+12.*_ramp(rx-ax,.49,.69)-pitch)*(1-air)
            pitch=ls(pitch,28.,kneel)
            heading=-26.
            heading=ls(heading,-8.,kneel)
        else:
            heading=8.+3.*air
            # Brace the extended lead leg on its toe before a hard recoil.
            recoil=_ramp(ax-rx,.322,.444)*_ramp(t,2.,2.4)*(1.-kneel)
            pitch+=recoil*(27.-pitch)*(1.-air)
        points.append(_shoe(ax,j,air,lift,pitch,heading))
    # The shorter reach of the supporting leg determines hip height.
    # A smooth minimum prevents locking and a snap at support exchanges.
    z=h+.019*max(r[1] for r in raw)+.004*sin(t*3.65+red)
    root=V((rx,lateral,0))
    for j,(ankle,_) in zip(_SIDES,points):
        delta=_hip(root,j,hipsYaw)-ankle
        limit=sqrt(max(0,_STRETCH**2-delta.x**2-delta.y**2))-delta.z
        z=.5*(z+limit-sqrt((z-limit)**2+.00019))
    if kneel:
        target=_resting_knee(points[1][0])
        delta=_hip(root,-1,hipsYaw)-target
        seated=sqrt(max(0,_THIGH**2-delta.x**2-delta.y**2))-delta.z
        z=ls(z,seated,kneel)
    root.z=z
    return points,root,hipsYaw

def _joint(hip,ankle,pole):
    axis=ankle-hip
    d=max(.001,axis.length)
    axis/=d
    reach=(_THIGH**2-_SHIN**2+d*d)/(2*d)
    out=(pole-axis*axis.dot(pole)).normalized()
    return hip+axis*reach+out*sqrt(max(0,_THIGH**2-reach**2))

def legs(bits,t,red,points,root,hipsYaw):
    W=spin(pi*red)
    for j,(ankle,boot) in zip(_SIDES,points):
        suffix=str(j)
        place(bits['boot'+suffix],W@ankle,W@boot)
        hip=_hip(root,j,hipsYaw)
        pole=V((1,.255 if j>0 else -.39,0))
        if red and j<0:
            pole=pole.lerp((_resting_knee(ankle)-hip).normalized(),_ramp(t,10.76,11.34))
        knee=_joint(hip,ankle,pole)
        # Shared hinge axis prevents a greave flipping at deep knee flexion.
        hinge=(ankle-knee).cross(knee-hip).normalized()
        for name,a,b in [('thigh',hip,knee),('calf',knee,ankle)]:
            axis=(b-a).normalized()
            orient=basis(hinge.cross(axis),hinge,axis)
            place(bits[name+suffix],W@a,W@orient)
