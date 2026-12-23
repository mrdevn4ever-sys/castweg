"""Small, single-threaded headless EGL + OpenGL ES 3 renderer.

The only Python dependency is NumPy. Create a Context before GPU objects. All
objects belong to that context and all operations must stay on its owning thread.
Target(depth=False) is a color-only finishing pass. Target(shadow=True) is a
depth-only, hardware comparison texture. The default has both color and plain
sampleable depth. All buffers use a bottom-left origin until Target.read().
"""
import os
import ctypes as C

os.environ.setdefault("EGL_PLATFORM", "surfaceless")
os.environ.setdefault("LIBGL_ALWAYS_SOFTWARE", "1")
os.environ.setdefault("GALLIUM_DRIVER", "llvmpipe")
import numpy as np

_egl=C.CDLL("libEGL.so.1")
_gl=C.CDLL("libGLESv2.so.2")
I,U,F,B=C.c_int,C.c_uint,C.c_float,C.c_ubyte
P,S,N=C.c_void_p,C.c_char_p,C.c_ssize_t
ref=C.byref

def _bind(lib,name,ret,*args):
    f=getattr(lib,name)
    f.argtypes=args
    f.restype=ret
    return f

def _e(name,ret,*args):
    return _bind(_egl,'egl'+name,ret,*args)

def _g(name,ret,*args):
    return _bind(_gl,'gl'+name,ret,*args)

_get_display=_e('GetDisplay',P,P)
_egl_error=_e('GetError',I)
_initialize=_e('Initialize',U,P,P,P)
_bind_api=_e('BindAPI',U,U)
_choose=_e('ChooseConfig',U,P,P,P,I,P)
_pbuffer=_e('CreatePbufferSurface',P,P,P,P)
_create=_e('CreateContext',P,P,P,P,P)
_make_current=_e('MakeCurrent',U,P,P,P,P)
_destroy_surface=_e('DestroySurface',U,P,P)
_destroy_context=_e('DestroyContext',U,P,P)
_terminate=_e('Terminate',U,P)
_get_string=_g('GetString',S,U)
_get_error=_g('GetError',U)
_enable=_g('Enable',None,U)
_disable=_g('Disable',None,U)
_depth_mask=_g('DepthMask',None,B)
_depth_func=_g('DepthFunc',None,U)
_offset=_g('PolygonOffset',None,F,F)
_cull=_g('CullFace',None,U)
_viewport=_g('Viewport',None,I,I,I,I)
_clear_color=_g('ClearColor',None,F,F,F,F)
_clear_depth=_g('ClearDepthf',None,F)
_clear=_g('Clear',None,U)
_clear_color_buffer=_g('ClearBufferfv',None,U,I,P)
_read_pixels=_g('ReadPixels',None,I,I,I,I,U,U,P)
_pixel_store=_g('PixelStorei',None,U,I)
finish=_g('Finish',None)
_create_shader=_g('CreateShader',U,U)
_source=_g('ShaderSource',None,U,I,P,P)
_compile=_g('CompileShader',None,U)
_get_shader=_g('GetShaderiv',None,U,U,P)
_shader_log=_g('GetShaderInfoLog',None,U,I,P,P)
_delete_shader=_g('DeleteShader',None,U)
_create_program=_g('CreateProgram',U)
_attach=_g('AttachShader',None,U,U)
_link=_g('LinkProgram',None,U)
_get_program=_g('GetProgramiv',None,U,U,P)
_program_log=_g('GetProgramInfoLog',None,U,I,P,P)
_delete_program=_g('DeleteProgram',None,U)
_use=_g('UseProgram',None,U)
_location=_g('GetUniformLocation',I,U,S)
_u1i=_g('Uniform1i',None,I,I)
_u1f=_g('Uniform1f',None,I,F)
_vec={i:_g('Uniform%dfv'%i,None,I,I,P) for i in range(1,5)}
_mat={i:_g('UniformMatrix%dfv'%i,None,I,I,B,P) for i in range(2,5)}
_gen_vao=_g('GenVertexArrays',None,I,P)
_vao=_g('BindVertexArray',None,U)
_gen_buffer=_g('GenBuffers',None,I,P)
_buffer=_g('BindBuffer',None,U,U)
_upload=_g('BufferData',None,U,N,P,U)
_update=_g('BufferSubData',None,U,N,N,P)
_attribute=_g('EnableVertexAttribArray',None,U)
_layout=_g('VertexAttribPointer',None,U,I,U,B,I,P)
_draw=_g('DrawArrays',None,U,I,I)
_draw_index=_g('DrawElements',None,U,I,U,P)
_gen_tex=_g('GenTextures',None,I,P)
_tex=_g('BindTexture',None,U,U)
_active=_g('ActiveTexture',None,U)
_parameter=_g('TexParameteri',None,U,U,I)
_tex_alloc=_g('TexImage2D',None,U,I,I,I,I,I,U,U,P)
_gen_fbo=_g('GenFramebuffers',None,I,P)
_fbo=_g('BindFramebuffer',None,U,U)
_texture_fbo=_g('FramebufferTexture2D',None,U,U,U,U,I)
_status=_g('CheckFramebufferStatus',U,U)
_draw_buffers=_g('DrawBuffers',None,I,P)
_read_buffer=_g('ReadBuffer',None,U)
_delete_tex=_g('DeleteTextures',None,I,P)
_delete_fbo=_g('DeleteFramebuffers',None,I,P)
_delete_vao=_g('DeleteVertexArrays',None,I,P)
_delete_buffer=_g('DeleteBuffers',None,I,P)

_TEXTURE=0x0DE1
_FRAMEBUFFER=0x8D40
_COLOR_ATTACHMENT=0x8CE0
_DEPTH_ATTACHMENT=0x8D00
_DEPTH_TEST=0x0B71
_RGBA=0x1908
_UNSIGNED_BYTE=0x1401
_UNSIGNED_INT=0x1405
_ARRAY=0x8892
_ELEMENTS=0x8893
_TRIANGLES=4
_NONE=0x3038   # EGL_NONE terminates attribute lists
_context=None
_current=0

def _require(value,operation):
    if not value:
        raise RuntimeError('%s failed, EGL error 0x%04x'%(operation,_egl_error()))
    return value

def _attrs(*data):
    return (I*(len(data)+1))(*data,_NONE)

def _new(fn):
    obj=U()
    fn(1,ref(obj))
    if not obj.value:raise RuntimeError('Could not allocate GL object')
    return obj.value

def _delete(fn,obj):
    if obj:fn(1,ref(U(obj)))

def check(label='OpenGL ES'):
    """Check outside hot loops, for example after setting up a new draw pass."""
    code=_get_error()
    if code:raise RuntimeError('%s: GL error 0x%04x'%(label,code))

class Context:
    def __init__(self):
        global _context,_current
        if _context is not None:raise RuntimeError('Close the current Context first')
        self.surface=self.handle=self.display=None
        try:
            self.display=d=_require(_get_display(None),'eglGetDisplay')
            _require(_initialize(d,None,None),'eglInitialize')
            _require(_bind_api(0x30A0),'eglBindAPI')
            cfg=P()
            count=I()
            attrs=_attrs(0x3033,1,0x3040,0x0040,0x3024,8,0x3023,8,0x3022,8,0x3021,8)
            _require(_choose(d,attrs,ref(cfg),1,ref(count)),'eglChooseConfig')
            if not count.value:raise RuntimeError('No EGL pbuffer config for OpenGL ES 3')
            self.surface=s=_require(_pbuffer(d,cfg,_attrs(0x3057,1,0x3056,1)),'eglCreatePbufferSurface')
            self.handle=h=_require(_create(d,cfg,None,_attrs(0x3098,3,0x30fb,1)),'eglCreateContext ES 3.1')
            _require(_make_current(d,s,s,h),'eglMakeCurrent')
            self.renderer=_get_string(0x1F01).decode()
            self.version=_get_string(0x1F02).decode()
            self.vendor=_get_string(0x1F00).decode()
            _depth_func(0x0203)   # LEQUAL
            _clear_depth(1.)
            _pixel_store(0x0D05,1)
            _pixel_store(0x0CF5,1)
            _disable(0x0BD0)    # DITHER, deterministic color writes
            check('context initialization')
            _context=self
            _current=0
        except Exception:
            self.close()
            raise

    def close(self):
        global _context,_current
        d=self.display
        if d:
            _make_current(d,None,None,None)
            if self.handle:_destroy_context(d,self.handle)
            if self.surface:_destroy_surface(d,self.surface)
            _terminate(d)
            self.surface=self.handle=self.display=None
        if _context is self:
            _context=None
            _current=0

    def __enter__(self):return self
    def __exit__(self,*args):self.close()

def _ready():
    if _context is None:raise RuntimeError('Create engine.Context() first')

def _validate(obj,get,log,flag,stage):
    n=I()
    get(obj,flag,ref(n))
    if n.value:return
    get(obj,0x8B84,ref(n))
    out=C.create_string_buffer(max(512,n.value))
    log(obj,len(out),None,out)
    raise RuntimeError('%s failed:\n%s'%(stage,out.value.decode('utf8','replace')))

class Program:
    """GLES shaders with cached locations and row-major matrix uniforms.
    Scalars: int → GLint and float → GLfloat. Vectors are float arrays.
    Square 2x2 through 4x4 arrays are matrices; N×D×D uploads N matrices.
    For uniform arrays of vectors use vectors() to disambiguate square inputs.
    """
    def __init__(self,vertex_source,fragment_source):
        _ready()
        self.id=_create_program()
        self.locations={}
        shaders=[]
        try:
            for kind,text,stage in [(0x8B31,vertex_source,'Vertex shader'),(0x8B30,fragment_source,'Fragment shader')]:
                sh=_create_shader(kind)
                shaders.append(sh)
                raw=S(text.encode('utf8') if isinstance(text,str) else text)
                _source(sh,1,ref(raw),None)
                _compile(sh)
                _validate(sh,_get_shader,_shader_log,0x8B81,stage)
                _attach(self.id,sh)
            _link(self.id)
            _validate(self.id,_get_program,_program_log,0x8B82,'Program link')
        except Exception:
            self.close()
            raise
        finally:
            for sh in shaders:_delete_shader(sh)

    def use(self):
        global _current
        if _current!=self.id:
            _use(self.id)
            _current=self.id
        return self

    def location(self,name):
        if name not in self.locations:
            self.locations[name]=_location(self.id,name.encode('utf8'))
        return self.locations[name]

    def set(self,name,value):
        self.use()
        loc=self.location(name)
        if loc<0:return self
        if isinstance(value,(int,np.integer,bool,np.bool_)):
            _u1i(loc,int(value))
        elif isinstance(value,(float,np.floating)):
            _u1f(loc,float(value))
        else:
            a=np.asarray(value,dtype=np.float32)
            if a.ndim==0:_u1f(loc,float(a))
            elif a.ndim in (2,3) and a.shape[-2]==a.shape[-1] and a.shape[-1] in _mat:
                # OpenGL ES requires transpose=GL_FALSE. NumPy changes storage
                # order here so users can supply the usual column-vector matrix.
                t=np.ascontiguousarray(a.swapaxes(-1,-2))
                _mat[t.shape[-1]](loc,1 if t.ndim==2 else t.shape[0],0,t.ctypes.data)
            else:return self.vectors(name,a)
        return self

    def vectors(self,name,values):
        self.use()
        loc=self.location(name)
        if loc<0:return self
        a=np.ascontiguousarray(values,dtype=np.float32)
        if a.ndim==1:a=a.reshape(1,-1)
        if a.ndim!=2 or a.shape[1] not in _vec:raise ValueError('Expected N rows of 1–4 floats for '+name)
        _vec[a.shape[1]](loc,a.shape[0],a.ctypes.data)
        return self

    def uniforms(self,**values):
        self.use()
        for name,value in values.items():self.set(name,value)
        return self

    def texture(self,name,texture,unit):
        self.use()
        loc=self.location(name)
        if loc<0:return self
        if not texture:raise ValueError('No texture supplied for '+name)
        _active(0x84C0+unit)
        _tex(_TEXTURE,texture)
        _u1i(loc,unit)
        return self

    def close(self):
        global _current
        if self.id:
            if self.id==_current:
                _use(0)
                _current=0
            _delete_program(self.id)
            self.id=0

class Mesh:
    """Interleaved XYZ, normal XYZ, linear RGB, metallic/roughness/category.
    Attribute locations 0 through 3 are vec3. Optional indices are uint32.
    One draw per call, with the current shader and currently bound draw target.
    """
    def __init__(self,vertices,indices=None):
        _ready()
        a=self._array(vertices)
        self.n=a.size//12
        self.count=self.n
        self.ebo=0
        self.vao=_new(_gen_vao)
        self.vbo=_new(_gen_buffer)
        _vao(self.vao)
        _buffer(_ARRAY,self.vbo)
        _upload(_ARRAY,a.nbytes,a.ctypes.data,0x88E4)
        for loc in range(4):
            _attribute(loc)
            _layout(loc,3,0x1406,0,48,12*loc)
        if indices is not None:
            idx=np.ascontiguousarray(indices,dtype=np.uint32)
            if idx.size and int(idx.max())>=self.n:raise ValueError('Vertex index out of bounds')
            self.ebo=_new(_gen_buffer)
            _buffer(_ELEMENTS,self.ebo)
            _upload(_ELEMENTS,idx.nbytes,idx.ctypes.data,0x88E4)
            self.count=idx.size
        if self.count%3:raise ValueError('Mesh requires complete triangles')
        _vao(0)
        check('Mesh')

    @staticmethod
    def _array(v):
        a=np.ascontiguousarray(v,dtype=np.float32)
        if not a.size or a.size%12:raise ValueError('Expected 12 floats per vertex')
        return a

    def update(self,vertices):
        a=self._array(vertices)
        if a.size!=12*self.n:raise ValueError('Mesh.update requires the original vertex count')
        _buffer(_ARRAY,self.vbo)
        _update(_ARRAY,0,a.nbytes,a.ctypes.data)
        return self

    def draw(self):
        _vao(self.vao)
        if self.ebo:_draw_index(_TRIANGLES,self.count,_UNSIGNED_INT,None)
        else:_draw(_TRIANGLES,0,self.count)

    def close(self):
        _delete(_delete_vao,self.vao)
        _delete(_delete_buffer,self.ebo)
        _delete(_delete_buffer,self.vbo)
        self.vao=self.ebo=self.vbo=0

def _image(w,h,attachment,compare=False):
    t=_new(_gen_tex)
    _tex(_TEXTURE,t)
    color=attachment==_COLOR_ATTACHMENT
    filt=0x2601 if color or compare else 0x2600
    for pname,val in ((0x2801,filt),(0x2800,filt),(0x2802,0x812F),(0x2803,0x812F)):
        _parameter(_TEXTURE,pname,val)
    if color:
        _tex_alloc(_TEXTURE,0,0x8058,w,h,0,_RGBA,_UNSIGNED_BYTE,None)
    elif attachment==_COLOR_ATTACHMENT+1:
        # Nearest prevents interpolation of unrelated motion across silhouettes.
        _tex_alloc(_TEXTURE,0,0x822B,w,h,0,0x8227,_UNSIGNED_BYTE,None)  # RG8
    else:
        _parameter(_TEXTURE,0x884C,0x884E if compare else 0)
        if compare:_parameter(_TEXTURE,0x884D,0x0203)
        _tex_alloc(_TEXTURE,0,0x81A6,w,h,0,0x1902,_UNSIGNED_INT,None)
    _texture_fbo(_FRAMEBUFFER,attachment,_TEXTURE,t,0)
    _tex(_TEXTURE,0)
    return t

class Target:
    """Depth-only comparison FBO, ordinary RGBA8 + depth24 FBO, or color-only FBO."""
    def __init__(self,width,height,shadow=False,depth=True,motion=False):
        _ready()
        if motion and shadow:raise ValueError('Motion requires a color attachment')
        self.width=w=int(width)
        self.height=h=int(height)
        if w<=0 or h<=0:raise ValueError('Positive target size required')
        self.id=_new(_gen_fbo)
        _fbo(_FRAMEBUFFER,self.id)
        self.color=None if shadow else _image(w,h,_COLOR_ATTACHMENT)
        self.motion=_image(w,h,_COLOR_ATTACHMENT+1) if motion else None
        self.depth=_image(w,h,_DEPTH_ATTACHMENT,shadow) if depth or shadow else None
        draw=U(0 if shadow else _COLOR_ATTACHMENT)
        if motion:_draw_buffers(2,(U*2)(_COLOR_ATTACHMENT,_COLOR_ATTACHMENT+1))
        else:_draw_buffers(1,ref(draw))
        _read_buffer(draw.value)
        check('Target allocation')
        status=_status(_FRAMEBUFFER)
        if status!=0x8CD5:raise RuntimeError('Incomplete framebuffer 0x%04x'%status)
        _fbo(_FRAMEBUFFER,0)

    def bind(self,clear=True,color=(0.,0.,0.,1.)):
        _fbo(_FRAMEBUFFER,self.id)
        _viewport(0,0,self.width,self.height)
        if self.depth:_enable(_DEPTH_TEST)
        else:_disable(_DEPTH_TEST)
        _depth_mask(1)
        if clear:
            _clear_color(*color)
            _clear((0x4000 if self.color else 0)|(0x0100 if self.depth else 0))
            if self.motion:_clear_color_buffer(0x1800,1,(F*4)(128/255.,128/255.,0.,0.))
        return self

    def read(self,flip=True):
        """RGBA8 C-contiguous (height, width, 4), top row first by default."""
        if not self.color:raise ValueError('A shadow target has no color attachment')
        _fbo(0x8CA8,self.id)
        _read_buffer(_COLOR_ATTACHMENT)
        a=np.empty((self.height,self.width,4),dtype=np.uint8)
        _read_pixels(0,0,self.width,self.height,_RGBA,_UNSIGNED_BYTE,a.ctypes.data)
        check('Target.read')
        return a[::-1].copy() if flip else a

    def close(self):
        _delete(_delete_tex,self.color)
        _delete(_delete_tex,self.motion)
        _delete(_delete_tex,self.depth)
        _delete(_delete_fbo,self.id)
        self.id=self.color=self.depth=self.motion=0

def fullscreen():
    """Draw one fullscreen triangle. The vertex shader generates its three
    positions from gl_VertexID, so no vertex buffer or fixed layout is needed.
    """
    _vao(0)
    _draw(_TRIANGLES,0,3)

def cull(face=None):
    if face is None:_disable(0x0B44)
    else:
        _enable(0x0B44)
        _cull({'front':0x0404,'back':0x0405}[face])

def polygon_offset(factor=0.,units=0.):
    if factor or units:
        _enable(0x8037)
        _offset(factor,units)
    else:_disable(0x8037)
