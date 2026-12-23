"""Deterministic wool motion bake. All distances in metres, time in seconds."""
import numpy as np


def smooth(x):
    q = np.clip(x, 0, 1)
    return q*q*(3-2*q)


def norm(v):
    return np.sqrt(np.sum(v*v, axis=-1, keepdims=True))


def drape(rest, poses, fps, red):
    # The pin rail follows the shoulders even as the hand-posed cape rotates.
    row = np.linspace(0, 1, len(rest))[:, None]
    side = np.linspace(-1, 1, rest.shape[1])[None, :]
    free = smooth(row/.43)
    attached = 1-smooth(row/.35)
    freq = (44-32*row)[..., None]
    lengths = norm(np.diff(rest, axis=0))
    phase = red*2.31
    face = 1-2*red
    steps = max(1, int(np.ceil(100/fps)))
    dt = 1/(steps*fps)
    velocity = np.zeros_like(rest)
    # Protect against a leg entering the cloth, even during the crouch. Sample
    # spheres along the bone axes, then resolve onto the rear of their envelope.
    samples = np.linspace(0, .45, 8)[:,None]
    for frame, pose in enumerate(poses):
        t = frame/fps
        cape, chest = pose[:2]
        rot, origin = cape[:3,:3], cape[:3,3]
        body, hip = chest[:3,:3], chest[:3,3]
        neutral = rest@rot.T + origin
        shoulder = (rest + [-.101, 0, .488])@body.T + hip
        target = neutral + attached[...,None]*(shoulder-neutral)
        # Swells travel to the hem. A shorter ripple breaks up the outer edges.
        wave = np.empty_like(rest)
        wave[:,:,0] = (-.025+.045*np.sin(5.8*t-6*row+phase+2.2*side)
                       +.015*side**2*np.sin(11*t-9*row-5*side))
        wave[:,:,1] = (.054*np.sin(4.1*t-4.9*row+phase)
                       +.023*np.sin(6.3*t-5.2*row+side*2))
        wave[:,:,2] = .022*np.sin(5.7*t-5.2*row+phase+side)
        target += (wave@rot.T)*row[...,None]**1.55
        if frame == 0:
            follow = target.copy()
            previous = target
        # Damped inertial follower in world space. The hem stores more momentum
        # than the neck. Substeps interpolate the driving pose at lower fps.
        for sub in range(1,steps+1):
            goal = previous + (target-previous)*(sub/steps)
            velocity += dt*freq*(freq*(goal-follow)-1.23*velocity)
            follow += dt*velocity
        previous = target
        delta = follow-target
        world = target + free[...,None]*delta/np.sqrt(1+(norm(delta)/.285)**2)
        # Project every warp strand back onto its original arc length.
        strand = np.diff(world,axis=0)
        world[1:] = world[0] + np.cumsum(strand*lengths/np.maximum(norm(strand),1e-8),axis=0)
        local = (world-hip)@body
        x,y,z = np.moveaxis(local,-1,0)
        # Leave room for the backplate, belt and embroidered rear skirt.
        radius = np.interp(z,[-.4,-.24,.02,.17,.34,.45,.50,.56],
                              [.234,.218,.168,.178,.205,.182,.155,.105])
        cover = smooth((z+.47)/.15)*smooth((.27-np.abs(y))/.095)
        limit = -radius + .062*(y/.22)**2
        x -= np.maximum(0,x-limit)*cover*smooth(row/.09)
        world = local@body.T + hip
        clearance = np.zeros(world.shape[:2])
        for n, bone in enumerate(pose[2:]):
            line = bone[:3,3] + samples*bone[:3,2]
            radius = .135 if n<2 else .121
            d = world[:,:,None,1:]-line[:,1:]
            d2 = (d*d).sum(axis=-1)
            push = face*(world[:,:,None,0]-line[:,0]) + np.sqrt(np.maximum(0, radius**2-d2))
            push *= smooth(((radius+.073)**2-d2)/((radius+.073)**2-radius**2))
            clearance = np.maximum(clearance, push.max(axis=-1))
        # Spread the contact force across neighbouring folds, keeping the
        # original contact depth as a minimum to prevent interpenetration.
        for _ in range(4):
            p = np.pad(clearance,1,mode='edge')
            clearance = np.maximum(clearance,.25*(p[1:-1,2:]+p[1:-1,:-2]+p[2:,1:-1]+p[:-2,1:-1]))
        world[:,:,0] -= face*clearance*free
        spill = np.maximum(.027-world[:,:,2],0)
        world[:,:,0] -= face*spill*.72
        world[:,:,2] += spill
        yield ((world-origin)@rot).reshape(-1,3)


def animate(A, B, matrices, things, fps, out):
    matrices = np.asarray(matrices)
    for red, bits in enumerate((A,B)):
        obj = bits['cape']
        mesh = obj.data
        ids = [things.index(bits[name]) for name in
               ('cape','chest','thigh1','thigh-1','calf1','calf-1')]
        poses = matrices[:,ids].astype(np.float64)
        mesh.calc_loop_triangles()
        indices = np.empty(len(mesh.loop_triangles)*3, dtype=np.int32)
        mesh.loop_triangles.foreach_get('vertices',indices)
        tris = indices.reshape(-1,3)
        coords = np.empty(3*len(mesh.vertices),dtype=np.float32)
        mesh.vertices.foreach_get('co',coords)
        rest = coords.reshape(25,41,3).astype(np.float64)
        buf = np.empty((len(poses),len(indices),6),dtype=np.float32)
        obj.shape_key_add(name='Basis',from_mix=False)
        keys = mesh.shape_keys
        keys.use_relative = False
        for j, xyz in enumerate(drape(rest, poses, fps, red)):
            key = obj.shape_key_add(name='Swell %03d'%(j+1),from_mix=False)
            key.interpolation = 'KEY_LINEAR'
            key.data.foreach_set('co',np.ascontiguousarray(xyz.ravel(),dtype=np.float32))
            keys.eval_time = key.frame
            keys.keyframe_insert(data_path='eval_time',frame=j+1)
            a,b,c = xyz[tris.T]
            fn = np.cross(b-a,c-a)
            normals = np.zeros_like(xyz)
            for corner in tris.T:
                np.add.at(normals,corner,fn)
            normals /= np.maximum(norm(normals),1e-12)
            buf[j,:,:3] = xyz[indices]
            buf[j,:,3:] = normals[indices]
        for fcurve in keys.animation_data.action.fcurves:
            for p in fcurve.keyframe_points:
                p.interpolation='LINEAR'
        out['cape'+str(ids[0])] = buf
