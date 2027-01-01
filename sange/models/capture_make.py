import sys, numpy as np, time; import solve, ronin; from motion import *
t0=time.time(); n=sys.argv[1]
if n=='cut': T=hilt(take('02_07',4.2,6.5,face=4.3))
if n=='walk': T=take('136_09',1.4,6.,face='path'); print(T.n); T,d,i=loop(T); print(d,i); G=solve.solve({k:None if v is None else np.array(v,float) for k,v in ronin.G0.items()}); T=hilt(carry(T,G))
if n=='rise': T=take('140_01',.8,5.5,face=5.4,lay=True)
if n=='shamble': T,d,i=loop(take('120_22',1.6,8,face='path'),(1.,2.6)); print(d,i)
names=list(J); fr=T.frames(); C=solve.Cloth()
out=[]
for X,R in fr: C.step(X,R,1/60); out.append((X,R))
np.savez(f'try_{n}.npz',X=np.array([[x[b] for b in names] for x,_ in out]),R=np.array([[r[b] for b in names] for _,r in out])); print(n,T.n,'frames',round(time.time()-t0,1),'s', 'elbow/knee reach', {k:round(v*1000) for k,v in solve.over.items() if v>.02}, 'planted', {q:round(float(T.hold[q].mean()),2) for q in 'LR'}, 'finite', all(np.isfinite(x).all() for x in T.X.values()))
