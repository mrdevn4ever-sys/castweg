"""Hand-built millimetre profiles for the Breakwater duel.
The origin is the wearer's ear line. +X faces forward and +Y is left.
"""
import bpy
from math import pi,sin,cos,sqrt
from mathutils import Vector
from random import Random

def _material(name,hexcolor,metal=0,rough=.52):
    label='Helm | '+name
    m=bpy.data.materials.get(label)
    if m:return m
    m=bpy.data.materials.new(label)
    srgb=tuple((int(hexcolor[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1.,)
    m.diffuse_color=srgb
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=srgb
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    return m

def _mix(a,b,f):return a+(b-a)*f
def _arc(t,rx,ry,z,cx=0):return (cx+rx*cos(t),ry*sin(t),z)
def _samples(a,b,n):return [_mix(a,b,i/n) for i in range(n+1)]
def _curve(pts,count):
    """Cubic interpolating spline over pins on an embossed wire."""
    out=[]
    for i in range(len(pts)-1):
        a,b,c,d=[Vector(pts[max(0,min(len(pts)-1,i+k))]) for k in (-1,0,1,2)]
        for u in _samples(0,1,count)[:-1]:
            out.append((b*2+(c-a)*u+(a*2-b*5+c*4-d)*(u*u)+(b*3-a-c*3+d)*(u**3))*.5)
    out.append(Vector(pts[-1]))
    return out

class _Smith:
    def __init__(self,mats):
        self.v=[];self.f=[];self.slots=[];self.smooth=[]
        self.materials=mats
        self.names=list(mats)
    def verts(self,row):
        begin=len(self.v)
        self.v.extend(tuple(p) for p in row)
        return list(range(begin,len(self.v)))
    def face(self,ids,key,smooth=True):
        self.f.append(tuple(ids));self.slots.append(self.names.index(key));self.smooth.append(smooth)
    def bridge(self,a,b,key,wrap=True,smooth=True):
        for j in range(len(a)-(0 if wrap else 1)):
            k=(j+1)%len(a)
            self.face((a[j],a[k],b[k],b[j]),key,smooth)
    def grid(self,rows,key,wrap=False,smooth=True,rev=False):
        last=None
        for i,row in enumerate(rows):
            ring=self.verts(row[::-1] if rev else row)
            if last is not None:self.bridge(last,ring,key[i-1] if isinstance(key,list) else key,wrap,smooth)
            last=ring
    def loft(self,profiles,key,n=40,limits=None,cap=False,smooth=True):
        ts=_samples(*(limits or (0,2*pi)),n)
        if not limits:ts.pop()
        rows=[[_arc(t,rx,ry,z,cx) for t in ts] for z,rx,ry,cx in profiles]
        first=len(self.v)
        self.grid(rows,key,not limits,smooth)
        if cap:
            self.face(range(first+n-1,first-1,-1),key[0] if isinstance(key,list) else key,False)
            self.face(range(len(self.v)-n,len(self.v)),key[-1] if isinstance(key,list) else key,False)
    def bead(self,p,r,key,n=7,m=4):
        x,y,z=p
        a,b,c=r if isinstance(r,tuple) else (r,r,r)
        ts=_samples(0,2*pi,n)[:-1]
        rows=[[(x+a*cos(t)*cos(v),y+b*sin(t)*cos(v),z+c*sin(v)) for t in ts] for v in _samples(-pi/2,pi/2,m)[1:-1]]
        first=len(self.v)
        self.grid(rows,key,True)
        end=len(self.v)-n
        bot,top=self.verts([(x,y,z-c),(x,y,z+c)])
        for j in range(n):
            k=(j+1)%n
            self.face((bot,first+k,first+j),key)
            self.face((top,end+j,end+k),key)
    def wire(self,pts,r,key,n=5,loop=False,rounds=1):
        if rounds>1:pts=_curve(pts,rounds)
        else:pts=list(map(Vector,pts))
        ts=[(cos(t),sin(t)) for t in _samples(0,2*pi,n)[:-1]]
        last=None;perp=None
        for i,p in enumerate(pts):
            prev=pts[i-1] if i or loop else p
            nex=pts[(i+1)%len(pts)] if loop or i<len(pts)-1 else p
            axis=(nex-prev).normalized()
            if perp is None:perp=axis.orthogonal().normalized()
            perp=(perp-axis*perp.dot(axis)).normalized()
            up=axis.cross(perp)
            rad=r(i/(len(pts)-1)) if callable(r) else r
            ring=self.verts([p+(perp*u+up*v)*rad for u,v in ts])
            if last is not None:self.bridge(last,ring,key)
            else:first=ring
            last=ring
        if loop:self.bridge(last,first,key)
        else:
            self.face(first[::-1],key,False);self.face(last,key,False)
    def assembly(self,parent,label):
        mesh=bpy.data.meshes.new(label)
        mesh.from_pydata([tuple(x*.001 for x in p) for p in self.v],[],self.f)
        for mat in self.materials.values():mesh.materials.append(mat)
        mesh.polygons.foreach_set('material_index',self.slots)
        mesh.polygons.foreach_set('use_smooth',self.smooth)
        mesh.update()
        ob=bpy.data.objects.new(label,mesh)
        bpy.context.collection.objects.link(ob)
        ob.parent=parent
        return ob

def _eyes(g,red):
    # A real, narrow lid opening and the warm edge of the skin behind the mask.
    g.loft([(-123,65,62,-5),(-76,83,78,-4),(-12,99,87,-3),(21,102,88,-3),
        (53,104,87,-3),(79,97,82,-5),(110,63,60,-9)],'hide',36,cap=True)
    g.bead((97,0,13),(20,19,44),'skin',12,7)
    for d in (-1,1):
        g.bead((92,d*34,32),(11.8,31,20),'skin',16,8)
        g.bead((98,d*34,32),(8.7,23.3,12.4),'lid',14,6)
        # Front surfaces of eyes, with profile following the dome of the cornea.
        def lid(u,top):
            y=35+18.2*u
            z=31.5+2*u+(5.4 if top else -3.92)*(1-u*u)
            return (109.5-5.35*u*u-1.75*u,d*y,z)
        us=_samples(-1,1,12)
        for u,v in zip(us,us[1:]):
            a,b,c,e=lid(u,False),lid(v,False),lid(v,True),lid(u,True)
            vs=g.verts(list(dict.fromkeys([a,b,c,e] if d>0 else [a,e,c,b])))
            g.face(vs,'white')
        g.bead((109.1,d*34,32.15),(1.27,5.56,5.38),'iris',12,6)
        g.bead((110.26,d*34,32.1),(.54,2.94,3.69),'pupil',10,5)
        g.bead((110.74,d*34-1,33.7),.466,'glint',6,3)
        for upper in (False,True):
            pts=[lid(u,upper) for u in us]
            g.wire(pts,1.413 if upper else 1.093,'lid' if upper else 'skin',6)
            rows=[]
            for i in range(4):
                rows.append([(x+sin(i*pi/3)*1.42-i*1.74,y,z+i*(3.5 if upper else -3.3)) for x,y,z in pts])
            g.grid(rows,'skin',rev=(d<0)==upper)
        g.wire([(109,d*13,41),(111,d*24,43),(109,d*40,47),(101,d*56,49),(89,d*69,46)],
            lambda u:2.49+2.17*sin(pi*u),'hair',6,rounds=3)

def _coif(g,red):
    # Articulated mail. Every link is a small torus with alternating plane
    # and stagger, sitting on an underlayer of dark wool.
    def pos(t,z,h=0):
        v=max(0,min(1,(z+146)/159))
        bulge=sin(v*pi)**.8
        rx=102+14*v+17*bulge
        ry=96-6*v+2*bulge
        return _arc(t,rx+h,ry+h,z,-5)
    g.grid([[pos(t,z,-4) for t in _samples(-pi,pi,40)[:-1]] for z in _samples(-147,13,8)],'shadow',True)
    def link(t,z,odd,small):
        pts=[]
        a=4.57 if small else 6.27
        for u in _samples(0,2*pi,8)[:-1]:
            pts.append(pos(t+cos(u)*a/94,z+sin(u)*a*1.09,(-1 if odd else 1)*cos(u)*a*.36))
        g.wire(pts,1.068 if small else 1.29,'steel' if odd else 'silver',3,True)
    for j in range(19):
        z=8.3-j*8.26
        lim=.49 if j<9 else .49+.068*(j-8)
        for i in range(-11,12):
            t=(i+.5*(j%2))*.097
            if abs(t)>lim or (red and abs(t)<.46 and j<11):continue
            link(t,z,j%2,True)
    for j in range(5):
        for i in range(31):
            t=.946+(i+(j%2)*.5)*.141
            link(t,-96-10.1*j-(1+cos(t))*3,j%2,False)

def _crown(g,red):
    # Segmented forged bowl and front-to-back ridge. The two head shapes
    # differ in crown, cap, brow silhouette, skirt and mask.
    keys='steel' if red else 'dark'
    profile=[(48,130,106,-9),(65,130,106,-9),(84,125,102,-10),
     (108,114,93,-11),(132,95,78,-12),(150,69,57,-13),(163,40,34,-15),(169,13,12,-16),(169.3,1,1,-16)]
    if red:profile=[(z+max(0,z-73)*.188,a,b,x-2) for z,a,b,x in profile]
    g.loft(profile,keys,56,cap=True)
    for t in ([0,pi,pi/2,-pi/2] if red else [i*pi/3 for i in range(6)]):
        strip=[]
        for z,a,b,x in profile[:-1]:
            w=min(1.13,(12.8 if red else 8.5)/b)
            strip.append([_arc(t+k*w,a+h,b+h,z+h*.51,x) for k,h in [(-1,1),(-.77,3.6),(0,5),(.77,3.6),(1,1)]])
        g.grid(strip,'gold' if red and abs(sin(t))<.05 else 'steel')
        for c in (1,3):g.wire([row[c] for row in strip],1.03,'gold' if not red else 'silver',4)
        for i in (2,4,6):g.bead(strip[i][2],2.55,'gold' if not red else 'dark',7,3)
    g.loft([(46,130,107,-9),(49,135,111,-9),(52,135,111,-9),(68,134,110,-9),
            (72,132,108,-9),(73,127,104,-9)],['dark','gold','dark','gold','steel'],64,smooth=False)
    for z in (51.6,68.6):
        g.wire([_arc(t,135,111,z,-9) for t in _samples(0,2*pi,56)[:-1]],1.57,'gold',5,True)
    # Repoussé brow band. Twisted wires cross on alternate faces.
    for sign in (-1,1):
        g.wire([_arc(t,136+sign*.51*cos(t*21),112+sign*.51*cos(t*21),60+sign*4.108*sin(t*21),-9)
                for t in _samples(0,2*pi,168)[:-1]],1.046,'gold' if sign>0 else 'silver',4,True)
    for t in _samples(0,2*pi,21)[:-1]:
        g.bead(_arc(t,137,113,60,-9),3.09,'gold',6,3)
    if not red:
        g.loft([(165,29,27,-16),(172,30,28,-16),(175,22,20,-16),(179,15,14,-16),
            (183,6,5,-16),(184,1,1,-16)],['steel','gold','dark','gold','silver'],18,cap=True)
    # Articulated neck lames curve out in the rear.
    g.loft([(-89,118,94,-11),(-34,117,95,-10),(17,123,98,-8),(49,128,104,-9)],
           'black',30,(1.065,2*pi-1.065))
    for i in range(3):
        row=[]
        for dz,h in ((-33,7),(-30,9),(-27,6),(39 if i==0 else 11,0)):
            row.append([_arc(t,128+i*1.7+h,99+h,-i*31+dz+29+cos(t)*18,-10)
                    for t in _samples(1.727,2*pi-1.727,24)])
        g.grid(row,['gold','dark','steel'])
        for j in (0,-1):g.wire([r[j] for r in row],1.948,'dark',5)
    for j in range(4):
        t=1.86+j*.85
        for i in range(3):g.bead(_arc(t,134+i*1.7,106,-i*31+12+cos(t)*18,-10),2.896,'gold',6,3)
def _guard(g,d,red):
    # Pierced guard joined to the cheek plates by a hinge below the brow.
    # Annular skirt tapers towards the jaw, giving the mail room to move.
    profiles=[(-102,.74,1.115),(-93,.532,1.31),(-71,.417,1.493),
      (-33,.391,1.681),(-8,.383,1.737),(15,.487,1.809),(36,.746,1.759),(48,.911,1.619)]
    def p(t,z,h=0):
        return _arc(d*t,134+h+min(0,z+49)*.207,107+h+min(0,z+33)*.161,z,-3)
    rows=[[p(t,z) for t in _samples(a,b,10)] for z,a,b in profiles]
    g.grid(rows,'dark' if red else 'steel',rev=d<0)
    border=rows[0][:-1]+[r[-1] for r in rows[:-1]]+rows[-1][1:][::-1]+[r[0] for r in rows[1:][::-1]]
    g.wire(border,3.693,'dark',6,True)
    g.wire([(x*1.024,y*1.024,z+.73) for x,y,z in border],1.84,'gold',5,True)
    for j in range(5):
        t=1.036+j*.138
        g.bead(p(t,39,1.7),(7.25,5.3,5.65),'gold' if j%2 else 'silver',8,4)
    # Hammered bosses, inset on raised escutcheons.
    for x,z,r,material in [(1.12,3,15,'dark'),(1.12,3,13,'gold'),(1.12,3,10,'steel')]:
        g.wire([p(x+.009*r*cos(t),z+r*sin(t),3.1) for t in _samples(0,2*pi,14)[:-1]],1.48,material,5,True)
    g.bead(p(1.12,3,3),7.45,'gold',9,4)
    g.bead(p(1.12,3,9),3.9,'dark',8,4)
    # Twin looping serpents curve around a shield boss, meeting over a rivet.
    for dir in (-1,1):
        path=[(.013,-78),(.218,-53),(.183,-33),(.118,-45),
          (.28,-34),(.326,-9),(.292,12),(.212,21),(.071,19)]
        pts=[p(1.10+dir*u,z,2.93) for u,z in path]
        g.wire(pts,lambda f:1.1+.461*sin(f*pi),'gold' if red else 'patina',5,rounds=3)
    for j in range(3):
        z=-24-j*12
        g.wire([p(.86,z,2),p(.795,z-4,2),p(.941,z-13,2)],1.336,'silver' if red else 'dark',5)
    for u,z in ((.833,-82),(1.324,-49),(1.578,-9),(.502,-19),(.741,14)):
        g.bead(p(u,z,3),2.8,'gold',6,3)
    # Curved brow wings, rolled lower edge and inflected eye surround.
    path=[(132,6,44),(128,18,43),(121,36,46),(113,55,51),(96,73,52),(76,90,47)]
    lower=[(x,y*d,z) for x,y,z in path]
    upper=[(x-3,d*y,z+13+(j%3)*1.23) for j,(x,y,z) in enumerate(path)]
    crest=[(x+3,d*y,z+4.16) for x,y,z in path]
    g.grid([lower,crest,upper],['gold','steel'] if red else ['silver','dark'],rev=d<0)
    g.wire(lower,2.64,'gold',6,rounds=3)
    g.wire(upper,1.64,'gold',5,rounds=3)
    for i in (1,2,4):g.bead(crest[i],2.63,'silver' if red else 'gold',6,3)
    for j in range(8):
        f=j/8
        u=14+59*f
        xx=133-39*(f*.78+.22)**2
        zz=49+11*f
        g.wire([(xx,d*u,zz),(xx-1,d*(u+3),zz+5)],1.02,'gold',4)
    if red:
        arc=[(134,7,9),(122,26,13),(114,49,19),(98,69,29),(77,85,48)]
        bottom=[(x+1,d*y,z-11) for x,y,z in arc]
        top=[(x,d*y,z) for x,y,z in arc]
        g.grid([bottom,top],'steel',rev=d<0)
        g.wire(top,2.493,'silver',5,rounds=3)
        g.wire(bottom,2.63,'gold',5,rounds=3)
    else:
        # Broad spectacle loop with hollow orbital opening.
        arc=[(129,9,19),(127,20,12),(121,41,12),(113,56,19),(92,74,33),(82,82,48)]
        top=[(x,d*y,z) for x,y,z in arc]
        bottom=[(x+1,d*(y+1),z-12) for x,y,z in arc]
        middle=[(x+3,d*y,z-6) for x,y,z in arc]
        g.grid([bottom,middle,top],['steel','dark'],rev=d<0)
        g.wire(top,2.216,'silver',5,rounds=3)
        g.wire(bottom,2.297,'gold',5,rounds=3)
        g.bead(middle[2],2.72,'gold',7,3)

def _mask(g,red):
    if red:
        # Folded central plate with shadowed vents beneath overhanging lips.
        def p(u,z,h=0):
            t=abs(u)
            return (143-21*t**1.42+min(z+40,0)*.421+h,u*54,z)
        g.grid([[p(u,z) for u in _samples(-1,1,14)] for z in [-87,-76,-49,-21,-4,8]],'steel')
        for d in (1,-1):
            g.grid([[p(d,z),(_arc(d*.536,132,104,z,-4))] for z in (-87,-72,-49,-21,8)],'dark')
            g.wire([p(d*.977,z,1) for z in [-87,-76,-49,-23,9]],2.343,'gold',5)
            for j in range(5):
                z=-21-j*11.37
                section=_samples(.189,.829,6)
                rows=[[p(d*u,z+6.36*u+k,h) for u in section] for k,h in ((-3,1.1),(.95,1.93),(2.38,3.11),(4.4,.625))]
                g.grid(rows,['shadow','dark','silver'],rev=d<0)
            g.bead(p(.628*d,-74,2),2.789,'gold',7,3)
        g.wire([p(u,-87,1) for u in _samples(-1,1,16)],2.39,'gold',5)
        g.wire([p(0,z,2) for z in (-86,-67,-48,-18,0)],2.827,'gold',5)
    profiles=[(-32,146,9),(-24,151,15),(-13,149,17),(10,141,12),
        (36,135,8.34),(49,135,14),(60,133,19),(72,126,10),(79,120,4)]
    rows=[[(x-13,-w,z),(x-4,-w*.743,z),(x,0,z),(x-4,w*.743,z),(x-13,w,z)] for z,x,w in profiles]
    g.grid(rows,'dark' if not red else 'steel')
    for i in (0,4):g.wire([a[i] for a in rows],2.14,'gold',5)
    g.wire([a[2] for a in rows],1.968,'silver',5)
    g.wire(rows[0],2.64,'gold',5)
    g.bead((133.75,0,59),10.3,'gold',10,5)
    g.bead((140.19,0,59),6.08,'dark',9,5)
    g.bead((145.49,0,59),2.871,'gold',8,4)
    g.bead((151,0,-22),3.647,'gold',7,3)

def _horsehair(g):
    # A short brush, combed backward and bound in a slotted brass shoe.
    g.loft([(176,48,17,-26),(188,41,16,-24),(193,39,14,-24)],['dark','gold'],20,cap=True)
    rnd=Random(277)
    for j in range(87):
        q=(j%61)/60
        x=13-71*q
        y=rnd.uniform(-11,11)
        h=rnd.uniform(-6,6);a=rnd.uniform(-9,9)
        pts=[(x,y,187),(x-7,y*1.16,208+h*.47),(x-29,y*1.32,223-11*q+h),
             (x-58,y*1.46,225-17*q+h),(x-88,y*1.381+a*.37,218-32*q+h),
             (x-115-a,y*1.288+a,191-44*q+h)]
        thick=3.31 if j<61 else 1.01
        g.wire(pts,lambda f:(thick if f<.63 else max(.146,thick*(1-f)/.37)),rnd.choice(['oxblood','russet','scarlet','oxblood']),5 if j<61 else 3,rounds=2)

def build(parent,red,mats):
    materials={k:mats[k] for k in ('steel','silver','dark','gold','leather','black','cloth','shadow')}
    for key,shade,metal,rough in [
      ('skin','754534',0,.582),('hide','4c3025',0,.614),('lid','3a2017',0,.59),
      ('white','8d7768',0,.351),('iris','443f36',0,.292),('pupil','0a0807',0,.144),
      ('glint','eee8d7',.1,.083),('hair','271812',0,.7),('patina','caa153',.77,.38),
      ('oxblood','5e1114',.07,.47),('russet','801619',.056,.412),('scarlet','ae2b1c',.06,.452)]:
        materials[key]=_material(key,shade,metal,rough)
    g=_Smith(materials)
    _eyes(g,red)
    _coif(g,red)
    _crown(g,red)
    for d in (-1,1):_guard(g,d,red)
    _mask(g,red)
    if red:_horsehair(g)
    return g.assembly(parent,'Ash guard | crest and ventail' if red else 'Tide guard | spectacle and coif')
