"""Surfaceless GLES 3 shader runner for preview.mjs. No browser or image library."""
import ctypes as c
import json
import os
import sys

os.environ.setdefault('EGL_PLATFORM','surfaceless')
os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1')
egl=c.CDLL('libEGL.so.1')
gl=c.CDLL('libGLESv2.so.2')
P,I,U,F,B,S=c.c_void_p,c.c_int,c.c_uint,c.c_float,c.c_ubyte,c.c_char_p
ref=c.byref
def ints(*v):return (I*len(v))(*v)
def floats(v):return (F*len(v))(*v)
def bind(lib,name,result,*args):
    f=getattr(lib,name)
    f.argtypes=args
    f.restype=result
    return f
def E(name,result,*args):
    func=bind(egl,'egl'+name,result,*args)
    def perform(*a):
        r=func(*a)
        if not r:raise RuntimeError('egl'+name+' failed, EGL '+hex(egl.eglGetError()))
        return r
    return perform
def G(name,*args,result=None):
    return bind(gl,'gl'+name,result,*args)
def checked(stage):
    err=gl.glGetError()
    if err:raise RuntimeError(stage+' GL error '+hex(err))
def obj(kind):
    x=U()
    G('Gen'+kind,I,P)(1,ref(x))
    return x.value
def take(size):
    buf=sys.stdin.buffer.read(size)
    if len(buf)!=size:raise ValueError('Truncated geometry stream')
    return buf
meta=json.loads(sys.stdin.buffer.readline())
W,H=meta['size']
A=meta['shadow']
display=E('GetDisplay',P,P)(None)
E('Initialize',U,P,P,P)(display,None,None)
E('BindAPI',U,U)(0x30A0)
config=P()
n=I()
# RGBA8, 24-bit depth, pbuffer and GLES 3 renderability.
attrs=ints(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,
           0x3021,8,0x3025,24,0x3031,0,0x3038)
E('ChooseConfig',U,P,P,P,I,P)(display,attrs,ref(config),1,ref(n))
if not n.value:raise RuntimeError('No matching RGB8 GLES3 pbuffer configuration')
surface=E('CreatePbufferSurface',P,P,P,P)(display,config,ints(0x3057,W,0x3056,H,0x3038))
ctx=E('CreateContext',P,P,P,P,P)(display,config,None,ints(0x3098,3,0x3038))
current=E('MakeCurrent',U,P,P,P,P)
current(display,surface,surface,ctx)
max_samples=I()
G('GetIntegerv',U,P)(0x8D57,ref(max_samples))
sample_count=min(4,max_samples.value)
print(G('GetString',U,result=S)(0x1F01).decode(),'MSAA',sample_count,file=sys.stderr)
def verify(handle,kind,status):
    success=I()
    G('Get'+kind+'iv',U,U,P)(handle,status,ref(success))
    if not success.value:
        log=c.create_string_buffer(16384)
        G('Get'+kind+'InfoLog',U,I,P,P)(handle,len(log),None,log)
        raise RuntimeError(log.value.decode())
def shader(source,stage):
    obj=G('CreateShader',U,result=U)(stage)
    text=S(source.encode())
    G('ShaderSource',U,I,P,P)(obj,1,ref(text),None)
    G('CompileShader',U)(obj)
    verify(obj,'Shader',0x8B81)
    return obj
def program(fragment):
    p=G('CreateProgram',result=U)()
    for sh in (vertex,shader(fragment,0x8B30)):G('AttachShader',U,U)(p,sh)
    G('LinkProgram',U)(p)
    verify(p,'Program',0x8B82)
    return p
vertex=shader(meta['vert'],0x8B31)
zprog=program(meta['depth'])
main=program(meta['frag'])
use=G('UseProgram',U)
loc=G('GetUniformLocation',U,S,result=I)
def matrix(program,name,source):
    G('UniformMatrix4fv',I,I,B,P)(loc(program,name.encode()),1,0,floats(source))
def uniform(name,value):
    at=loc(main,name.encode())
    if at<0:return
    if name in ('shadows','sight'):
        G('Uniform1i',I,I)(at,value)
    elif isinstance(value,list):
        if len(value)==2:G('Uniform2fv',I,I,P)(at,1,floats(value))
        else:G('Uniform3fv',I,I,P)(at,len(value)//3,floats(value))
    else:G('Uniform1f',I,F)(at,value)

draws=[]
buffers=[]
for size in meta['meshBytes']:
    raw=take(size)
    VAO=obj('VertexArrays')
    G('BindVertexArray',U)(VAO)
    buffers.append(obj('Buffers'))
    G('BindBuffer',U,U)(0x8892,buffers[-1])
    G('BufferData',U,c.c_ssize_t,P,U)(0x8892,size,raw,0x88E4)
    for idx,width,offset in ((0,3,0),(1,4,12)):
        G('EnableVertexAttribArray',U)(idx)
        G('VertexAttribPointer',U,I,U,B,I,P)(idx,width,0x1406,0,28,offset)
    if size%84:raise ValueError('Expected triangles with seven floats per vertex')
    draws.append((VAO,size//28))
def draw(index,start=0,count_override=None):
    vao,count=draws[index]
    G('BindVertexArray',U)(vao)
    G('DrawArrays',U,I,I)(4,start,count if count_override is None else count_override)
TEXTURE=0x0DE1
def texture(index,w,h,internal,fmt,dtype,pixels=None):
    handle=obj('Textures')
    G('ActiveTexture',U)(0x84C0+index)
    G('BindTexture',U,U)(TEXTURE,handle)
    G('TexImage2D',U,I,I,I,I,I,U,U,P)(TEXTURE,0,internal,w,h,0,fmt,dtype,pixels)
    for key,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:
        G('TexParameteri',U,U,I)(TEXTURE,key,v)
    return handle
# Linear filtered GLES depth comparison. No face culling in either pass.
depth=texture(0,A,A,0x81A6,0x1902,0x1405)
G('TexParameteri',U,U,I)(TEXTURE,0x884C,0x884E)
G('TexParameteri',U,U,I)(TEXTURE,0x884D,0x0203)
fw,fh=meta['fogSize']
texture(1,fw,fh,0x822B,0x8227,0x1401,take(fw*fh*2))
checked('resources')
frame=G('BindFramebuffer',U,U)
shadow_frame=obj('Framebuffers')
frame(0x8D40,shadow_frame)
G('FramebufferTexture2D',U,U,U,U,I)(0x8D40,0x8D00,TEXTURE,depth,0)
G('DrawBuffers',I,P)(1,ints(0))
G('ReadBuffer',U)(0)
status=G('CheckFramebufferStatus',U,result=U)(0x8D40)
if status!=0x8CD5:raise RuntimeError('Shadow target incomplete '+hex(status))
enable=G('Enable',U)
viewport=G('Viewport',I,I,I,I)
enable(0x0B71)
G("DepthFunc",U)(0x0203)
G('PolygonOffset',F,F)(2,3)
color_frame=0
if sample_count:
    color_frame=obj('Framebuffers')
    frame(0x8D40,color_frame)
    for fmt,attachment in [(0x8058,0x8CE0),(0x81A6,0x8D00)]:
        color_or_depth=obj('Renderbuffers')
        G('BindRenderbuffer',U,U)(0x8D41,color_or_depth)
        G('RenderbufferStorageMultisample',U,I,U,I,I)(0x8D41,sample_count,fmt,W,H)
        G('FramebufferRenderbuffer',U,U,U,U)(0x8D40,attachment,0x8D41,color_or_depth)
    if G('CheckFramebufferStatus',U,result=U)(0x8D40)!=0x8CD5:
        raise RuntimeError('MSAA target incomplete')
G('ClearColor',F,F,F,F)(.08,.17,.21,1)
buf=(B*(W*H*4))()
for index in range(meta.get('frames',1)):
    # The next pose only changes moving meshes and camera uniforms.
    if index:
        update=json.loads(sys.stdin.buffer.readline())
        meta.update(update)
        size=meta['dynamicBytes']
        if size%84:raise ValueError('Invalid frame geometry')
        G('BindBuffer',U,U)(0x8892,buffers[1])
        G('BufferData',U,c.c_ssize_t,P,U)(0x8892,size,take(size),0x88E8)
        draws[1]=(draws[1][0],size//28)
        G('ActiveTexture',U)(0x84C1)
        G('TexSubImage2D',U,I,I,I,I,I,U,U,P)(TEXTURE,0,0,0,fw,fh,0x8227,0x1401,take(fw*fh*2))
    frame(0x8D40,shadow_frame)
    enable(0x8037)
    viewport(0,0,A,A)
    use(zprog)
    matrix(zprog,'vp',meta['lightVP'])
    G('Clear',U)(0x100)
    draw(0);draw(1,0,meta["solid"])
    checked('shadow pass')
    frame(0x8D40,color_frame)
    G('Disable',U)(0x8037)
    viewport(0,0,W,H)
    G('Clear',U)(0x4100)
    use(main)
    matrix(main,'vp',meta['vp'])
    matrix(main,'lightVP',meta['lightVP'])
    for k,v in meta['uniforms'].items():uniform(k,v)
    draw(0);draw(2);draw(1,0,meta["solid"])
    smoke=draws[1][1]-meta["solid"]
    if smoke:
        enable(0x0BE2)
        G('BlendFunc',U,U)(0x0302,0x0303)
        G('DepthMask',B)(0)
        draw(1,meta["solid"],smoke)
        G('DepthMask',B)(1)
        G('Disable',U)(0x0BE2)
    checked('color pass')
    # Resolve the multisampled renderbuffers into the single-sample pbuffer.
    if sample_count:
        frame(0x8CA9,0)
        G('BlitFramebuffer',I,I,I,I,I,I,I,I,U,U)(0,0,W,H,0,0,W,H,0x4000,0x2600)
        frame(0x8D40,0)
        checked('sample resolve')
    G('ReadPixels',I,I,I,I,U,U,P)(0,0,W,H,0x1908,0x1401,buf)
    checked('readback')
    sys.stdout.buffer.write(buf)
current(display,None,None,None)
E('DestroyContext',U,P,P)(display,ctx)
E('DestroySurface',U,P,P)(display,surface)
E('Terminate',U,P)(display)
