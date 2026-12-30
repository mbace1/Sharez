import numpy as np,subprocess
R=48000;N=int(30*R);L=np.zeros((N,2));rs=np.random.default_rng(4);A='../../audio/radio/'
def put(x,t,v=1,p=0):
    i=int(t*R);x=x[:max(0,N-i)];L[i:i+len(x),0]+=x*v*np.sqrt((1-p)/2)*1.414;L[i:i+len(x),1]+=x*v*np.sqrt((1+p)/2)*1.414
tt=lambda d:np.arange(int(d*R))/R
def env(t,a,r):return np.minimum(t/a,1)*np.exp(-t/r)
def lp(x,f):
    X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/R);return np.fft.irfft(X/(1+(q/f)**4),len(x))
def bp(x,a,b):
    X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/R)+1e-9;return np.fft.irfft(X/(1+(q/b)**4)/(1+(a/q)**4),len(x))
T=tt(30);sw=lambda a,b,c,d:np.clip((T-a)/(b-a),0,1)*np.clip((d-T)/(d-c),0,1)
def add(x,v,w=0):
    L[:,0]+=x*v;L[:,1]+=np.roll(x,int(w*R))*v
# rooms: a quiet hum, then air conditioning, then wind over a forest, then paper
n=rs.normal(size=N);add(bp(n,60,190),1.5*sw(0,.8,13,14.6),.011);add(bp(n,300,1500),.05*sw(6,9,12.6,14.6),.017);add(bp(n,180,900)*(1+.5*np.sin(T*1.3)),.24*sw(13.4,15,20.6,22.3),.023);add(bp(n,2500,7000),.012*sw(22.3,23,29,30),.013)
# the sweep: one soft ping a turn; a drier one for the dot
def ping(f,d=1.6):t=tt(d);return np.sin(6.2832*f*t)*env(t,.004,.32)+.3*np.sin(6.2832*f*2.01*t)*env(t,.004,.12)
for i,t in enumerate([.3,2.1,3.9,5.7,7.6]):put(ping(1318),t,.09*(1 if i<4 else .5),.2)
for t in [3.62,5.92]:
    for k in range(2):put(ping(740,.4),t+k*.13,.10,-.2)
put(ping(740,.5),10.35,.07,.2);put(ping(740,.5),10.48,.07,.2)
# low swell under each change of world
for a,b,f in ((6.0,9.4,55),(12.2,15.0,49),(20.6,22.9,65)):
    t=tt(b-a);e=np.sin(np.pi*(t/(b-a))**1.6);put((np.sin(6.2832*f*t)+.4*np.sin(6.2832*f*1.5*t))*e,a,.16);put(bp(rs.normal(size=len(t)),200,2600)*e**3,a,.22 if a>12 else .08)
# felt piano, very few notes
def felt(m,d=4):
    f=440*2**((m-69)/12);t=tt(d);x=sum(np.sin(6.2832*f*k*(1+.0004*k*k)*t)*g*np.exp(-t*(.7+.55*k)) for k,g in((1,1),(2,.32),(3,.12),(4,.05)));x*=np.minimum(t/.012,1);x[:2400]+=lp(rs.normal(size=2400),500)*np.exp(-np.arange(2400)/500)*.12;return x
for t,m,v in ((6.6,45,.5),(7.3,57,.25),(9.0,60,.3),(10.4,64,.25),(12.4,41,.5),(14.0,53,.4),(14.0,60,.3),(15.3,69,.28),(16.6,67,.24),(17.1,48,.45),(17.1,64,.34),(18.3,67,.24),(19.6,55,.34),(20.9,43,.5),(20.9,59,.3),(23.1,48,.42),(23.1,64,.3),(23.9,67,.26),(24.7,72,.26),(25.5,71,.22),(26.3,67,.24),(27.9,60,.34),(27.9,64,.24),(28.0,48,.38)):put(felt(m),t,v*.42,(m-58)/40)
# sparks of the scan as the wave runs out, then the points falling into a line
for t0,d,c in ((13.5,3.6,420),(20.9,1.6,520)):
    for _ in range(c):
        t=tt(.05);put(np.sin(6.2832*rs.uniform(2200,7800)*t)*env(t,.001,.011),t0+d*rs.random()**1.5,.017,rs.uniform(-.9,.9))
# the missile passes, small; the pen writes
t=tt(9);put(bp(rs.normal(size=len(t)),70,420)*np.sin(np.pi*t/9),13.4,.5,-.1)
t=tt(3.9);pen=bp(rs.normal(size=len(t)),1800,6200)*(.35+.65*np.abs(np.sin(t*7.3)+.4*np.sin(t*17))/1.4)*np.minimum(1,np.minimum(t/.1,(3.9-t)/.15));put(pen,23.05,.055,.1)
# one room for all of it
ir=rs.normal(size=(int(1.9*R),2))*np.exp(-np.arange(int(1.9*R))/R*3.6)[:,None]
for c in(0,1):
    m=1<<21;w=np.fft.irfft(np.fft.rfft(L[:,c],m)*np.fft.rfft(lp(ir[:,c],3800),m),m)[:N];L[:,c]+=w*.010
duck=np.ones(N)
V=np.zeros(N)
for k,a in (('line',.9),('fi1',14.9),('sorryshort',26.4),('fiok',27.8)):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',A+k+'.mp3','-f','f32le','-ac','1','-ar',str(R),'-'],capture_output=True,check=True).stdout,dtype='<f4').astype(float);i=int(a*R);V[i:i+len(x)]+=x[:N-i]
e=lp(np.abs(V),4);duck=1-.4*np.clip(e/.05,0,1);L=L*duck[:,None]+V[:,None]*.95;L*=np.minimum(1,(30-T)/.9)[:,None]
L=np.tanh(L*.9);import wave;w=wave.open('s.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((L*32000).astype('<i2').tobytes());w.close()
