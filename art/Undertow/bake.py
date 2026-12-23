import os,sys,bpy,math,time
root=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0,root)
from motion import *
import numpy as np
import isle
os.chdir(root)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=32;s.cycles.max_bounces=3;s.cycles.use_denoising=False
s.render.resolution_percentage=100;s.render.resolution_x=1600;s.render.resolution_y=720;s.render.fps=30;s.frame_start=1;s.frame_end=375
s.render.film_transparent=False
s.view_settings.view_transform='AgX'
try:s.view_settings.look='AgX - Medium High Contrast'
except:pass
s.world=bpy.data.worlds.new('Sea mist')
s.world.color=(.15,.213,.265)
isle.build()
A=knight(False);B=knight(True)
def lamp(name,p,col,watts,r):
 l=bpy.data.lights.new(name,'AREA')
 l.energy=watts;l.size=r;l.color=col;l.shape='DISK'
 h=obj(name,None,l);h.location=p;h.rotation_quaternion=(V((0,0,1))-h.location).to_track_quat('-Z','Y')
lamp('Breach',(-4,-4,6),(1,.82,.6),825,3.9)
lamp('Sunset',(2,4,4.8),(1,.712,.429),1820,2.75)
lamp('Sky',(4.3,-2,3.7),(.548,.773,1.),632,3.35)
lamp('Swell',(-2,2,1.555),(.4,.735,1.),254,1.76)
cam=bpy.data.cameras.new('35 mm');s.camera=C=obj('On the beach',None,cam);cam.clip_start=.03;cam.clip_end=150
cam.dof.use_dof=True;cam.dof.aperture_fstop=3.2
for num,shot in enumerate(shots):
 s.timeline_markers.new(['Strangers','Tide','First strike','Bind','Sweep','The broken bell','Brace','Parry','Riposte','Mercy'][num],frame=math.ceil(30*shot[0][0])+1)
things=[o for o in s.objects if o.type=='MESH']
moving=list(A.values())+list(B.values())+[C]
out={'names':[o.name for o in things]}
for i,o in enumerate(things):
 mesh=o.data;mesh.calc_loop_triangles()
 mesh.calc_smooth_groups()
 def pick(els,name,w,tp):
  z=np.empty(len(els)*w,dtype=tp);els.foreach_get(name,z)
  return z.reshape(-1,w) if w>1 else z
 verts=pick(mesh.vertices,'co',3,'f')
 indices=pick(mesh.loop_triangles,'vertices',3,'i')
 mi=pick(mesh.loop_triangles,'material_index',1,'i')
 smooth=pick(mesh.loop_triangles,'use_smooth',1,'bool')
 vn=pick(mesh.vertices,'normal',3,'f')[indices]
 fn=pick(mesh.loop_triangles,'normal',3,'f')
 vn[~smooth]=fn[~smooth,None,:]
 mats=[]
 for m in mesh.materials:
  g=m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
  flags=0
  if 'Tidemark' in m.name:flags= 2 if 'Iron sand' in m.name else 3 if 'Rip current' in m.name else 4 if 'Adze grain' in m.name else 5 if 'Sea stack' in m.name else 6
  elif any(k in m.name for k in ['cloth','paint','wool']):flags=7
  elif 'blade' in m.name:flags=9
  elif 'shadow' in m.name:flags=10
  elif 'leather' in m.name or 'black' in m.name:flags=11
  mats.append([*m.diffuse_color[:3],g.inputs['Metallic'].default_value if g else m.metallic,g.inputs['Roughness'].default_value if g else m.roughness,flags])
 a=np.array(mats,dtype='f')[mi]
 arr=np.concatenate([verts[indices],vn,np.broadcast_to(a[:,None,:],vn.shape[:2]+(6,))],axis=2)
 out['geo'+str(i)]=np.ascontiguousarray(arr.reshape(-1,12))
print('ANIMATION',len(things),'meshes',sum(len(out['geo'+str(i)])//3 for i in range(len(things))),'triangles',flush=True)
matrices=[];cams=[];points=[]
old={}
for j in range(375):
 t=j/30
 poses=stage(A,B,t)
 p,q,mm=lens(t)
 place(C,p,(q-p).to_track_quat('-Z','Y').to_matrix());cam.lens=mm;cam.dof.focus_distance=(q-p).length
 cams.append([*p,*q,mm])
 for o in moving:
  quat=o.rotation_quaternion.copy()
  if o.name in old and old[o.name].dot(quat)<0:
   quat.negate()
   o.rotation_quaternion=quat
  old[o.name]=quat
  for k in ('location','rotation_quaternion','scale'):o.keyframe_insert(k,frame=j+1)
 cam.keyframe_insert('lens',frame=j+1);cam.dof.keyframe_insert('focus_distance',frame=j+1)
 bpy.context.view_layer.update()
 matrices.append(np.array([np.asarray(o.matrix_world).copy()for o in things],dtype='f'))
 pts=[]
 for b in [A,B]:
  pts.extend([b[k].matrix_world@V(v) for k,v in (('sword',(0,0,.12)),('sword',(0,0,.86)),('shield',(0,0,.055)),('chest',(.176,0,.32)),('head',(0.,0.,0.)),('boot1',(0,0,-.082)),('boot-1',(0,0,-.082)))])
 points.append(np.array(pts,dtype='f'))
for ob in moving+[cam]:
 for fc in ob.animation_data.action.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
out['matrices']=np.stack(matrices)
out['cams']=np.array(cams,dtype='f')
out['points']=np.stack(points)
import mantles
out['fps']=30
out['beats']=np.array(beats)
mantles.animate(A,B,out['matrices'],things,30,out)
np.savez('duel.npz',**out)
for hit,owner,kind in contacts:
 j=round(hit*30)
 pts=points[j]
 print('Impact',j,kind,'attacker',pts[owner*7:owner*7+2].round(2).tolist(),'defender',pts[(1-owner)*7:(1-owner)*7+4].round(2).tolist())
s.frame_set(122)
s.render.use_motion_blur=False
s.render.image_settings.file_format='PNG'
s.render.filepath='//stills/duel-'
if os.path.isfile('mist.wav'):
 seq=s.sequence_editor_create().sequences.new_sound('Castaway • Undertow',bpy.path.abspath(os.path.join(root,'mist.wav')),1,1)
 seq.sound.pack()
 s.render.use_sequencer=False
for screen in bpy.data.screens:
 for ar in screen.areas:
  if ar.type=='VIEW_3D':
   ar.spaces.active.region_3d.view_perspective='CAMERA'
   ar.spaces.active.overlay.show_overlays=False
   ar.spaces.active.shading.color_type='MATERIAL'
s['Title']='CASTAWAY / Undertow'
s['Production']='Theatrical duel study. Contact poses baked to 30 fps. The film uses additional grading, shadows, lens effects and contact sparks.'
s.render.use_persistent_data=True
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(root,'Undertow.blend'),compress=True)
if os.getenv('STILL'):
 s.frame_set(int(os.getenv('STILL')));s.cycles.samples=3;s.render.resolution_percentage=68;s.render.filepath=os.path.join(root,'preview.png')
 bpy.ops.render.render(write_still=True)

