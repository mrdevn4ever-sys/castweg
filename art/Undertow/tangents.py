"""Time-aware cubic Hermite tracks. A shared tangent keeps velocity continuous through a pose."""
from bisect import bisect_right
def curve(t,rows,s=None):
 if t<=rows[0][0]:return rows[0][1:]
 if t>=rows[-1][0]:return rows[-1][1:]
 i=bisect_right([q[0] for q in rows],t)-1
 a,b=rows[i],rows[i+1];dt=b[0]-a[0];u=(t-a[0])/dt
 k=u*u*(3-2*u);w0=u*(u-1)**2*dt;w1=(u-1)*u*u*dt
 def tangent(i,j):
  if i<=0 or i>=len(rows)-1:return 0.
  r,s,t=rows[i-1:i+2];x=s[0]-r[0];y=t[0]-s[0]
  a,b=(s[j]-r[j])/x,(t[j]-s[j])/y
  if a*b<=0:return 0
  return (x+y)/(x/b+y/a)
 return tuple(a[j]+(b[j]-a[j])*k+w0*tangent(i,j)+w1*tangent(i+1,j)for j in range(1,len(a)))
