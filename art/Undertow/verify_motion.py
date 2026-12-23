"""Audit joints and points of contact in the 30 fps Blender cache."""
import numpy as np
from pathlib import Path
d=np.load(Path(__file__).with_name('duel.npz'))
m,p,rate,events=d['matrices'],d['points'],int(d['fps']),d['beats']
assert m.shape==(375,35,4,4) and rate==30
assert np.isfinite(m).all() and np.isfinite(p).all()
def dot(a,b):return (a*b).sum(axis=-1)
def lengths(a):return np.linalg.norm(a,axis=-1)
for a in (0,15):
    # Per-frame change measured on SO(3). A quaternion sign change is harmless.
    idx=np.asarray([7,8,12,13])+a
    q=m[:,idx,:3,:3]
    q=q/np.linalg.norm(q,axis=2,keepdims=True)
    turn=np.degrees(np.arccos(np.clip(((q[:-1]*q[1:]).sum(axis=(2,3))-1)*.5,-1.,1.)))
    print('Peak arm rotation in degrees per frame',turn.max(axis=0).round(2))
    assert turn.max()<30
    for k in [6,11]:
        shoe=d['geo'+str(a+k)][:,:3]
        sole=np.min(m[:,a+k,2,:3]@shoe.T+m[:,a+k,2,3,None])
        print('Minimum boot clearance in mm',round(sole*1000,2))
        assert sole>=-.001
    for k in [4,5,7,8,9,10,12,13]:
        assert np.max(abs(lengths(m[:,a+k,:3,2])-1))<.001
    # Test the sword centreline, from the guard to the point, against both shield discs.
    u,v=[m[:,a+1,:3,3]+m[:,a+1,:3,2]*q for q in (.09,.86)]
    for b in (0,15):
        center,normal=m[:,b+2,:3,3],m[:,b+2,:3,2]
        den=dot(v-u,normal)
        t=dot(center-u,normal)/np.where(abs(den)<1e-8,1e-8,den)
        r=lengths(u+(v-u)*t[:,None]-center)
        assert not np.any((t>0)&(t<1)&(r<.362))
    idx=a+3
    cloth=d['cape'+str(idx)]
    assert np.isfinite(cloth).all()
    lowest=(np.einsum('fi,fki->fk',m[:,idx,2,:3],cloth[:,:,:3])+m[:,idx,2,3,None]).min()
    print('Hem clearance in metres',round(float(lowest),3))
    assert lowest>.001
for i,f in enumerate(events):
    if i in (0,3,4):
        sh=2 if i==4 else 17
        tip=8 if i==4 else 1
        rel=m[f,sh,:3,:3].T@(p[f,tip]-m[f,sh,:3,3])
        assert abs(rel[2]-.027)<.004 and .13<lengths(rel[:2])<.34
    if i in (1,5):
        bp=[m[f,b,:3,3]+.118*m[f,b,:3,2] for b in (2,17)]
        assert lengths(bp[0]-bp[1])<.003
    if i in (2,6):
        a,b,c,e=p[f,[0,1,7,8]]
        u,v=np.linalg.lstsq(np.column_stack((b-a,c-e)),c-a,rcond=None)[0]
        gap=lengths(a+u*(b-a)-c-v*(e-c))
        print('Crossing',int(f+1),'gap in mm',round(float(gap)*1000,3))
        assert 0<u<1 and 0<v<1 and gap<.003
    if i==7:
        assert lengths(p[f,1]-p[f,10])<.05
print('Frame and contact checks passed.')

