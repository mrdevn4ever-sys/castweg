"""Frame render from baked scene. All command-line frame indices are zero based."""
import film,sys,time,os
from pathlib import Path
w=int(os.getenv("WIDTH","1600"))
h=round(w*.45)
d=Path(os.getenv("DEST","raw"))
d.mkdir(parents=True,exist_ok=True)
idx=list(map(int,sys.argv[1:])) or [j for j in range(375) if not (d/f"{j:03}.rgba").is_file()]
if idx:
 film.setup(w,h,int(os.getenv("MAP","2048")))
 t0=time.monotonic()
 for i,j in enumerate(idx):
  im,vp,point,t,k=film.render(j,w,h)
  f=d/f"{j:03}.rgba"
  temp=f.with_suffix(".part")
  temp.write_bytes(im.tobytes())
  temp.replace(f)
  dt=time.monotonic()-t0
  if i<4 or (i+1)%8==0 or i==len(idx)-1:
   print(f"frame {j}, {i+1}/{len(idx)} at {dt/(i+1):.3f} s / frame",flush=True)
 film.ctx.close()
