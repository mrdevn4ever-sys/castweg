"""Castaway • low tide. Deterministic coastal set, metres, +Z up and +Y seaward.
Call build() after clearing the file. The caller owns the camera, sky, lights and mist.
All textures and silhouettes are generated locally by the construction below.
"""
import bpy
import math
import random
from mathutils import Vector as V
from math import cos, sin, pi, exp

TAU = pi * 2
Z = V((0, 0, 1))
X = V((1, 0, 0))
Y = V((0, 1, 0))
SEA = -.247

def ease(x):
    u = min(1., max(0., x))
    return u*u*(3.-2.*u)

def shore(x):
    return 5.38 + .53*sin(.77*x) + .29*sin(2.14*x+.26) + .66*sin(.29*x)

def ground(x, y):
    # Broad mineral flats stay within six millimetres of the soles.
    edge = ease(max(abs(x)-2.95, abs(y)-1.93)/1.21)
    r = (.45*sin(1.53*x+2.19*y)*cos(1.73*y-.67*x) +
         .26*sin(3.72*x+1.47*y)*sin(4.3*y-2.52*x) +
         .21*cos(8.73*y+x*6.27) + .08*sin(12.16*x-13.7*y))
    bank = .035+.155*ease((abs(x)-3.39)/3.)
    low = -.005 + .0051*r + edge*(r*bank+.023*cos(3*x+y))
    delta = y-shore(x)
    return low*(1-.81*ease((delta+2.7)/2.9)) - .248*ease((delta+2.9)/3.2) - .115*max(0.,delta)

class Shader:
    """Object coordinates on the terrain, real length along the grain on timbers."""
    def __init__(self, name, color, rough=.61, metal=0.):
        m=self.m=bpy.data.materials.new('Tidemark · '+name)
        m.diffuse_color=(*color,1.)
        m.use_nodes=True
        self.nt=m.node_tree
        self.bs=self.nt.nodes.get('Principled BSDF')
        self.bs.inputs['Base Color'].default_value=(*color,1.)
        self.bs.inputs['Metallic'].default_value=metal
        self.bs.inputs['Roughness'].default_value=rough
        self.layout=0
        self.coord=self.node('TexCoord',-1100)
        self.p=self.coord.outputs['Object']

    def node(self, kind, x):
        n=self.nt.nodes.new('ShaderNode'+kind)
        n.location=(x,200-(self.layout%4)*280)
        self.layout+=1
        return n

    def put(self, src, target, name):
        dest=target.inputs[name]
        if isinstance(src,(int,float,tuple,list)):dest.default_value=src
        else:self.nt.links.new(src,dest)
        return target

    def vec(self, src, v):
        n=self.node('VectorMath',-940)
        n.operation='MULTIPLY'
        self.put(src,n,0);self.put(v,n,1)
        return n.outputs[0]

    def noise(self, scale, detail, pos=None, distortion=.0):
        n=self.node('TexNoise',-700)
        self.put(self.p if pos is None else pos,n,'Vector')
        for k,v in [('Scale',scale),('Detail',detail),('Roughness',.644),('Distortion',distortion)]:
            self.put(v,n,k)
        return n.outputs['Fac']

    def calc(self, op, a,b):
        n=self.node('Math',-594)
        n.operation=op
        self.put(a,n,0);self.put(b,n,1)
        return n.outputs[0]

    def ramp(self, src, stops):
        n=self.node('ValToRGB',-398)
        r=n.color_ramp
        r.elements.remove(r.elements[-1])
        for i,(q,c) in enumerate(stops):
            e=r.elements[0] if i==0 else r.elements.new(q)
            e.position=q
            if isinstance(c,float):c=(c,c,c)
            e.color=(*c,1.)
        self.put(src,n,'Fac')
        return n.outputs[0]

    def mix(self,f,a,b):
        n=self.node('MixRGB',-235)
        for i,c in enumerate([f,a,b]):self.put(c,n,i)
        return n.outputs[0]

    def bump(self, height, dist, amount, previous=None):
        n=self.node('Bump',-284)
        self.put(height,n,'Height');self.put(dist,n,'Distance');self.put(amount,n,'Strength')
        if previous is not None:self.put(previous,n,'Normal')
        self.put(n.outputs[0],self.bs,'Normal')
        return n.outputs[0]

def mul(c,v):return tuple(a*v for a in c)

def granular(name,base,rough,scale,dist,stretch=(1,1,1),uv=False):
    s=Shader(name,base,rough)
    p=s.vec(s.coord.outputs['UV'] if uv else s.p,stretch)
    a=s.noise(scale,2.75,p,.105)
    s.put(s.ramp(a,[(.21,mul(base,.285)),(.475,mul(base,.874)),(.621,mul(base,1.145)),(.81,mul(base,1.96))]),s.bs,'Base Color')
    s.put(s.ramp(a,[(.305,max(.11,rough-.16)),(.721,min(.95,rough+.19))]),s.bs,'Roughness')
    s.bump(a,dist,.45)
    return s.m

def coast_materials():
    s=Shader('Iron sand',(.129,.114,.091))
    grain=s.noise(157,2.)
    beach=s.noise(2.62,4,s.vec(s.p,(.69,1.39,1)))
    stone=s.noise(22.5,3)
    v=s.calc('ADD',s.calc('MULTIPLY',beach,.64),s.calc('MULTIPLY',grain,.36))
    color=s.ramp(v,[(.25,(.018,.019,.018)),(.407,(.047,.044,.039)),(.536,(.103,.087,.066)),(.699,(.203,.178,.144)),(.8,(.295,.284,.24))])
    wet=s.noise(.91,3,s.vec(s.p,(.826,1.53,.82)))
    film=s.ramp(wet,[(.329,.08),(.387,.32),(.41,.87),(.473,1.)])
    # Scattered shell chips and embedded shingle in the flat fight area. The
    # contact surface stays continuous, including at shallow camera angles.
    flecks=s.ramp(stone,[(.207,1.),(.267,.97),(.289,.0),(.662,.0),(.68,.96),(.74,1.)])
    mineral=s.ramp(stone,[(.226,(.345,.317,.269)),(.288,(.184,.136,.093)),(.626,(.042,.039,.035)),(.71,(.011,.012,.014))])
    color=s.mix(flecks,color,mineral)
    s.put(s.mix(film,(.026,.032,.033,1.),color),s.bs,'Base Color')
    s.put(s.ramp(wet,[(.25,.123),(.375,.178),(.441,.416),(.72,.786)]),s.bs,'Roughness')
    # The same shallow depressions that darken the sand flatten its granular normal.
    scale=s.calc('MULTIPLY',film,.595)
    a=s.bump(stone,.027,scale)
    s.bump(grain,.009,scale,a)
    sand=s.m

    s=Shader('Rip current',(.031,.077,.082),.238)
    stretch=s.vec(s.p,(.36,1.94,1))
    a=s.noise(1.616,3,stretch,.13)
    b=s.noise(7.18,2,stretch)
    s.put(s.ramp(a,[(.184,(.009,.027,.032)),(.486,(.018,.051,.055)),(.736,(.057,.113,.113)),(.849,(.174,.256,.244))]),s.bs,'Base Color')
    s.put(s.ramp(b,[(.254,.155),(.736,.316)]),s.bs,'Roughness')
    s.bump(b,.036,.3,s.bump(a,.085,.455))
    s.put(1.333,s.bs,'IOR')
    surf=s.m
    foam=granular('Spent breakers',(.295,.338,.319),.634,8,.013,(.651,2.1,1))
    slate=[granular('Shale '+str(i),color,.372 if i<3 else .52,5.4,.032,(1.13,1.4,3.7)) for i,color in enumerate([
        (.031,.035,.036),(.061,.059,.052),(.086,.091,.092),(.149,.125,.107),(.171,.166,.149)])]
    cliff=[granular('Sea stack '+str(i),color,.734,.63,.23,(1.1,.81,1.76)) for i,color in enumerate([
        (.037,.051,.056),(.061,.079,.082),(.094,.112,.119),(.082,.09,.074)])]
    planks=[granular('Adze grain '+str(i),color,.573,5.74,.017,(.173,3.93,1),True) for i,color in enumerate([
        (.082,.051,.029),(.117,.084,.054),(.156,.109,.067),(.07,.052,.039),(.2,.15,.105),(.047,.036,.027)])]
    rope=granular('Wet hemp',(.144,.111,.074),.78,24,.006,(1.7,.47,.84))
    sail=granular('Bleached flax',(.265,.224,.17),.824,15,.005,(1.7,.937,1.734))
    rust=granular('Oxide stripe',(.165,.059,.027),.83,12,.004)
    strap=granular('Iron fastenings',(.048,.039,.032),.488,8,.013)
    straw=[Shader('Sea oats '+str(i),color,.766).m for i,color in enumerate([
        (.051,.058,.029),(.096,.088,.036),(.173,.147,.067),(.255,.208,.108)])]
    return sand,surf,foam,slate,cliff,planks,rope,sail,rust,strap,straw

class Batch:
    def __init__(self,name):
        self.name=name
        self.verts=[];self.faces=[];self.colors=[];self.mats={}
        self.smooth=[];self.uv=[]
    def point(self,p,uv=(0.,0.)):
        i=len(self.verts)
        self.verts.append(tuple(p));self.uv.append(uv)
        return i
    def face(self,indices,mat,smooth=False):
        if mat not in self.mats:self.mats[mat]=len(self.mats)
        self.faces.append(indices);self.colors.append(self.mats[mat]);self.smooth.append(smooth)
    def bake(self,coll):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts,[],self.faces)
        for mat in self.mats:mesh.materials.append(mat)
        mesh.polygons.foreach_set('material_index',self.colors)
        mesh.polygons.foreach_set('use_smooth',self.smooth)
        if any(u or v for u,v in self.uv):
            layer=mesh.uv_layers.new(name='Board grain')
            layer.data.foreach_set('uv',[a for f in self.faces for i in f for a in self.uv[i]])
        mesh.update()
        obj=bpy.data.objects.new(self.name,mesh)
        coll.objects.link(obj)
        return sum(len(f)-2 for f in self.faces)
    def grid(self,xs,ys,sample,mat):
        prev=None
        for y in ys:
            row=[self.point((x,y,sample(x,y))) for x in xs]
            if prev:
                for i in range(1,len(row)):
                    self.face([prev[i-1],prev[i],row[i],row[i-1]],mat,True)
            prev=row

def wave(x,y):
    r=ease((y-4)/5.5)
    return SEA+(.28+.72*r)*(.066*sin(y*4.7+.616*x+sin(1.58*x))+.043*cos(1.61*y-.87*x)+.05*cos(2.14*y+.365*x))

def waters(batch,mat,foam,rng):
    # Most points are on the first three breakers. Distant ripples use normals.
    xs=[-145,-89,-61,-44,-36,-28]+[i*.42 for i in range(-49,50)]+[28,36,44,61,89,145]
    ys=[3.6+(.19*j+.0017*j*j) for j in range(46)]+[17,19,21,25,29,34,40,47,56,68,84,110,156]
    batch.grid(xs,ys,wave,mat)
    for _ in range(125):
        x=rng.uniform(-16,16);y=rng.uniform(6,18)
        w=rng.uniform(.37,2.56);a=rng.uniform(.012,.151)
        last=None
        for j in range(8):
            h=j/7;xx=x+h*w
            yy=y+.093*sin(xx*1.73)+.028*rng.random()
            rr=a*sin(pi*h)*rng.uniform(.46,1.1)
            r=[batch.point((xx,v,wave(xx,v)+.009)) for v in [yy-rr,yy+rr]]
            if last and rng.random()<.771:batch.face([last[0],r[0],r[1],last[1]],foam)
            last=r

def rock(b,rng,p,dims,mat,n=6,cliff=False,fine=False):
    x,y,z=p;w,d,h=dims
    a=rng.uniform(0,TAU);ca=cos(a);sa=sin(a)
    tilt=rng.uniform(.067,.36);lean=rng.uniform(-.29,.29)
    count=4 if cliff or fine else 2
    rads=[rng.uniform(.701,1.215) for _ in range(n)]
    prev=None
    for j in range(count+1):
        f=j/count
        radius=([1.,1.014,.811,.769,.472] if cliff else [.83,1.044,.934,.692,.301] if fine else [.764,1.,.447])[j]
        row=[]
        for i in range(n):
            ang=TAU*i/n+rng.uniform(-.212,.212)
            r=radius*rads[i]*rng.uniform(.847,1.175)
            u,v=r*cos(ang),r*sin(ang)
            a1=w*(u+f*lean);a2=d*(v+.193*f)
            sz=h*(f+tilt*u*.75+rng.uniform(-.128,.081))
            row.append(b.point((x+ca*a1-sa*a2,y+sa*a1+ca*a2,z+sz)))
        if prev:
            for i in range(n):
                k=(i+1)%n
                b.face([prev[i],prev[k],row[k],row[i]],mat,not cliff and fine)
        else:b.face(list(reversed(row)),mat)
        prev=row
    b.face(row,mat)

def headlands(b,mats,rng):
    # Receding, broken profiles surround the opening onto the horizon.
    for s,cx,cy,w,h,pal in [(-1,16,30,11,5.85,0),(1,26,41,18,6.3,1),(-1,39,63,26,11,1),(1,43,79,36,12,2),(-1,8,82,17,4.47,2)]:
        for i in range(9):
            x=s*(cx+w*(i/4-1));y=cy+rng.uniform(-3.1,3.17)
            height=h*(.16+.92*ease(i/5))*rng.uniform(.7,1.183)
            rock(b,rng,(x,y,-1),(w*.275,w*.21,height+.84),mats[pal],9,True)
            if i%3:
                rock(b,rng,(x+s*1.14,y-3,-1.15),(w*.178,w*.173,height*.64+.93),mats[pal],8,True)
    for s,x,y,z in [(1,8.24,27,1.78),(-1,6.24,18,1.38),(-1,8,19,2.46),(1,13.8,22,3.08)]:
        for j in range(4):
            rock(b,rng,(s*(x+j*.76),y+rng.random(),-.684),(1.39,1.028,z*rng.uniform(.48,1.22)+.42),mats[0],7,True)

def rocksand(b,stone,grass,rng):
    for s in [-1,1]:
        for j in range(11):
            x=s*rng.uniform(4.27,11.6);y=rng.uniform(1.43,7.87)
            w=rng.uniform(.49,1.72)
            if s==1:w*=.554
            rock(b,rng,(x,y,ground(x,y)-w*.179),(w,w*.74,w*rng.uniform(.52,1.29)),rng.choice(stone[:3]),9,fine=True)
    # Tide lines and little windrows of shell fragments. Keep the sand around
    # the actors firm and quiet, with all true stones outside the fight bounds.
    for i in range(1770):
        if i<540:
            x=rng.uniform(-6.1,6.1);y=rng.uniform(-4,5.9)
        else:
            x=rng.uniform(-8.29,8.29)
            y=rng.choice([-.714,2.652,3.937,4.827,-2.529])+.498*sin(x*1.336)+rng.gauss(0,.256)
        if abs(x)<3.061 and -2.12<y<2.119:continue
        a=rng.random()
        w=.009+.037*rng.random()**2 if a<.77 else rng.uniform(.063,.192) if a<.968 else rng.uniform(.22,.47)
        if abs(x)<3+w and -2-w<y<2+w:continue
        if y<-.72:w=min(w,.098)
        h=w*rng.uniform(.357,1.145)
        z=ground(x,y)
        if z<SEA-.25:continue
        mat=rng.choices(stone,[4,5,3,2,1])[0]
        if w<.048:
            r=[b.point((x+w*cos(j*TAU/5),y+w*.71*sin(j*TAU/5),z-h*.14)) for j in range(5)]
            p=b.point((x+w*.28,y-w*.094,z+h*.72))
            for j in range(5):b.face([r[j],r[(j+1)%5],p],mat)
        else:
            rock(b,rng,(x,y,z-h*.23),(w,w*rng.uniform(.45,.91),h),mat,5 if w<.2 else 7,fine=w>.2)
    for i in range(49):
        side=rng.choice([-1,1])
        x=side*rng.uniform(3.47,8.22);y=rng.uniform(.71,4.78)
        if i<7:x=side*rng.uniform(2.56,3.97);y=rng.uniform(2.83,3.86)
        z=ground(x,y)
        for j in range(rng.randint(14,29)):
            h=rng.uniform(.132,.562)
            root=V((x+rng.gauss(0,.09),y+rng.gauss(0,.077),z-.061))
            drift=V((rng.uniform(-.244,.447),rng.uniform(-.261,.286),0))
            dx=V((rng.uniform(.003,.011),rng.uniform(-.009,.009),0))
            p=root+Z*h+drift
            mid=root+drift*.31+Z*h*.67
            c=rng.choice(grass)
            a,d,e,f,k=[b.point(u) for u in [root-dx,root+dx,mid+dx*.68,mid-dx*.68,p]]
            b.face([a,d,e,f],c);b.face([f,e,k],c)

def timber(b,start,end,w,h,mat,up=Z,rag=0.,rng=None,chamfer=True):
    a,d=V(start),V(end)
    axis=(d-a).normalized()
    if abs(axis.dot(up))>.984:up=X
    side=axis.cross(up).normalized()
    v=side.cross(axis).normalized()
    profile=[(-.46,-.5),(.46,-.5),(.5,-.403),(.5,.41),(.462,.5),(-.44,.5),(-.5,.382),(-.5,-.401)] if chamfer else [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]
    n=len(profile);rings=[]
    for j,origin in enumerate((a,d)):
        row=[]
        for i,(s,t) in enumerate(profile):
            splinter=rag*rng.uniform(-1,.54) if j and rag else 0
            q=origin+side*(s*w)+v*(h*t)+axis*splinter
            row.append(b.point(q,(float(j)*(d-a).length+splinter,(s*w+t*h))))
        rings.append(row)
    a,d=rings
    for i in range(n):
        j=(i+1)%n
        b.face([a[i],d[i],d[j],a[j]],mat)
    b.face(a,mat);b.face(d[::-1],mat)

def cable(b,points,r,mat,n=5):
    last=None
    for i,p in enumerate(points):
        axis=(points[min(len(points)-1,i+1)]-points[max(0,i-1)]).normalized()
        side=axis.cross(Y if abs(axis.y)<.9 else X).normalized()
        up=axis.cross(side)
        row=[b.point(p+(side*cos(k*TAU/n)+up*sin(k*TAU/n))*r) for k in range(n)]
        if last:
            for j in range(n):
                k=(j+1)%n
                b.face([last[j],last[k],row[k],row[j]],mat,True)
        last=row
    b.face(row,mat)

def rig(b,mats,rng):
    _,_,_,_,_,wood,cord,sail,red,iron,_=mats
    axis=V((.841,.541,0)).normalized();normal=V((-axis.y,axis.x,0))
    origin=V((2.61,5.906,-.674))
    def at(x,y,z):
        return origin+axis*x+normal*(y*.986+z*.169)+Z*(z*.986-y*.169+x*.013)
    def hull(u,v,s):
        # Bilge flares into the gunwale and rises sharply toward the stem.
        beam=(1.321+.224*sin(3.7*u))*(1-.996*max(0,u)**3.06)
        h=1.596+.163*cos(4.38*u)+1.071*max(0,u)**5
        return at(7.53*u+.49*v*u, s*beam*(.139+.876*sin(v*1.782)),.03+.282*u*u+h*v)
    def board(a,d,w,h,i=1,up=Z,rag=0,bevel=False):
        timber(b,a,d,w,h,wood[i],up,rag,rng,bevel)
    def rope(a,d,sag=.237,r=.014):
        cable(b,[a.lerp(d,j/10)-Z*(sag*4*(j/10)*(1-j/10)) for j in range(11)],r,cord)
    # Clinker strakes. Individual boards carry separate grain and broken ends.
    for sign in [-1,1]:
        for j in range(10):
            u=j/10;v=(j+1)/10
            end=rng.uniform(-.088,.12)
            if sign<0 and j in [5,6,7,8]:end+=.17
            prev=None
            for i in range(15):
                f=end+(1.-end)*i/14
                if sign<0 and j in (6,7) and i in (4,5):prev=None;continue
                lower=hull(f,u,sign);upper=hull(f,v+.008,sign)
                if i==0:
                    lower+=axis*rng.uniform(-.25,.14)
                    upper+=axis*rng.uniform(-.47,.09)
                points=[]
                for k,pt in enumerate([lower,upper,upper-normal*sign*.063,lower-normal*sign*.074]):
                    points.append(b.point(pt,(f*7.5,u*1.71+(.17 if k in (1,2) else 0))))
                if prev:
                    col=wood[(j*5+i//6+3)%5] if j<8 else wood[5 if j==8 else 2]
                    for k in range(4):
                        l=(k+1)%4
                        face=[prev[k],points[k],points[l],prev[l]]
                        b.face(face if sign<0 else face[::-1],wood[5] if k==1 else col)
                else:b.face(points,wood[4])
                prev=points
        for j in range(11):
            a=.005+.094*j
            peak=1.031+(.258 if j in (1,5,8) else rng.uniform(.04,.11))
            if j<=2:peak+=.15+rng.uniform(-.11,.27)
            inner=normal*(sign*.127)
            chain=[hull(a,v,sign)-inner for v in [0,.29,.569,.81,peak]]
            for k in range(4):
                board(chain[k],chain[k+1],.158,.172,3,axis,.163 if k==3 else 0,True)
            if j%3==1 or j==0:
                board(hull(a,.302,sign),hull(a,.912,sign),.087,.075,1,axis)
        for u in [.877,1.008]:
            for i in range(12):
                if i<2 and sign<0:continue
                board(hull(i/12,u,sign),hull((i+1)/12,u,sign),.139,.096,2 if u>1 else 5,Z,0,True)
    for j in range(9):
        x=1.626+.536*j;beam=1.22*(1-.846*(x/7.89)**3)
        board(at(x,-beam,1.301),at(x,beam,1.301),.173,.161,0)
    for j in range(10):
        y=-.884+j*.191
        board(at(5.596,y,1.435),at(rng.uniform(.074,2.26),y,1.435),.186,.092,j%5,Z,.191)
    for j in range(19):
        u=rng.uniform(-.16,.183)
        board(at(.688+u,-.53+u,.711),at(rng.uniform(-1.677,.25),rng.uniform(-1.14,1.037),rng.uniform(.43,.832)),rng.uniform(.038,.138),.067,j%4,Z,.19)
    # Stem, bowsprit and shattered mast with iron hoops and a fractured crosstree.
    prow=[at(7.08,0,.252),at(7.68,0,.761),at(8.017,0,2.721),at(8.173,0,3.246),at(8.563,0,3.38)]
    for i,(a,d) in enumerate(zip(prow,prow[1:])):board(a,d,.224,.28,3 if i<3 else 1,Y,0,True)
    mast=at(3.63,0,.278)
    top=at(1.05,-.81,5.984)
    yard=mast.lerp(top,.737)
    yardL=yard+V((-1.779,.317,-.232));yardR=yard+V((1.94,-.287,.402))
    board(mast,top,.269,.262,1,X,.14,True)
    board(yardL,yardR,.148,.141,3,Z,.227,True)
    for a,d in [(mast,top),(yardL,yardR)]:
        ab=(d-a).normalized()
        for frac in [.277,.488,.699,.761,.895]:
            c=a.lerp(d,frac)
            cable(b,[c-.045*ab,c+.045*ab],.194 if a==mast else .106,iron,9)
            cable(b,[c+.045*ab,c+.071*ab],.196 if a==mast else .109,cord,9)
    for q in [hull(.046,1.,1),hull(.172,.888,-1),hull(.769,.968,-1),prow[2]]:
        rope(mast.lerp(top,.906),q,rng.uniform(.286,.848),.018)
    rope(yardL,at(-.029,-.914,1.04),.714,.025)
    rope(yardR,at(4.399,1.026,1.737),.636)
    rope(yardL,mast.lerp(top,.927),.143)
    rope(yardR,mast.lerp(top,.927),.186)
    # Torn canvas hangs under gravity, blown sideways into distinct loose folds.
    for i in range(24):
        if i in (5,11,12,14,19,23):continue
        length=.815+.521*cos(i*.535)+rng.uniform(-.28,.458)
        if i>13:length+=.422
        last=None
        for j in range(7):
            q=j/6
            row=[]
            for k in range(3):
                u=(i+k*.496)/24
                r=yardL.lerp(yardR,u)
                fall=length*q+(rng.uniform(-.018,.19) if j==6 else 0.)
                r+=V((-.426*fall+.122*sin(5.*u+1.77*fall)*q,-.413*sin(q*2.12)-.105*sin(47*u+q*1.6)*q,-fall))
                row.append(b.point(r))
            if last:
                for k in range(2):
                    b.face([last[k],row[k],row[k+1],last[k+1]],red if i in (1,2,20) else sail,True)
            last=row
    # Salt-split flotsam and a few shattered piles at the far edge of the arena.
    for i in range(114):
        side=rng.choice([-1,1])
        x=side*rng.uniform(2.596,7.983);y=rng.uniform(2.937,6.027)
        a=rng.uniform(-.689,.726)
        w=rng.uniform(.18,1.211)
        start=V((x,y,ground(x,y)+.012))
        end=start+V((w*cos(a),w*sin(a),.013))
        end.z=max(SEA+.009,ground(end.x,end.y)+.017)
        board(start,end,rng.uniform(.036,.164),rng.uniform(.038,.083),i%5,Z,.135)
    for i,(x,y,h) in enumerate([(-3.97,3.691,.969),(-4.68,4.1,.467),(-5.59,4.23,1.462),(-6.2,5.4,.69),(3.01,3.779,.677)]):
        a=V((x,y,ground(x,y)-.271));d=V((x+rng.uniform(-.29,.32),y+.105,h))
        board(a,d,.133,.162,i,X,.22,True)
        for q in [.66,.72,.769]:
            cable(b,[a.lerp(d,q),a.lerp(d,q+.034)],.108,cord,8)
        if i in (1,2,3):rope(old,a.lerp(d,.68),.306,.024)
        old=a.lerp(d,.68)

def build():
    rng=random.Random(568713)
    mats=coast_materials()
    coll=bpy.data.collections.new('LOW TIDE • Environment')
    bpy.context.scene.collection.children.link(coll)
    beach,water,cliffs,stones,ship=[Batch(n) for n in ['Wet intertidal sand','Cold surge','Pillars beyond the inlet','Shingle and marram','The broken barque']]
    xs=[-48,-31,-19,-14,-11]+[i*.193 for i in range(-49,50)]+[11,14,19,31,48]
    ys=[-40,-18,-10,-7,-5]+[-4.5+.144*j for j in range(88)]+[10,13]
    beach.grid(xs,ys,ground,mats[0])
    waters(water,mats[1],mats[2],rng)
    headlands(cliffs,mats[4],rng)
    rocksand(stones,mats[3],mats[10],rng)
    rig(ship,mats,rng)
    totals={b.name:b.bake(coll) for b in [beach,water,cliffs,stones,ship]}
    print('Tidemark island',sum(totals.values()),'triangles',totals)
    return coll
