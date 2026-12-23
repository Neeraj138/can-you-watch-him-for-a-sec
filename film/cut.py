"""Join the filmed scenes and lay the sound: Jax's voice, soft jungle air, and a few thuds. cut.py WORK OUT.mp4 [scene ...]"""
import sys,json,wave,subprocess,os,numpy as np
W,OUT=sys.argv[1:3]; ORDER=sys.argv[3:] or ['hello','dance','banana','king','stunt','vine','held','bye']; SR=48000; rng=np.random.default_rng(4)
find=lambda f:next(p for p in (f'{W}/{f}',f'{W}/b/{f}') if os.path.exists(p))
def lp(x,fc):  # smooth low pass through the spectrum
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(f/fc)**4),len(x))
def voice(k):
    w=wave.open(find(k+'.wav')); a=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768; n=int(len(a)*SR/w.getframerate()); return np.interp(np.arange(n)*w.getframerate()/SR,np.arange(len(a)),a)
def fx(k):
    t=np.arange(int(.6*SR))/SR
    if k=='thump': return np.sin(2*np.pi*(62*t+9*(1-np.exp(-t*30))))*np.exp(-t*15)*.55+lp(rng.normal(size=len(t)),500)*np.exp(-t*24)*1.0
    if k=='bonk': return (np.sin(2*np.pi*430*t)*np.exp(-t*26)+.6*np.sin(2*np.pi*705*t)*np.exp(-t*38))*.55+lp(rng.normal(size=len(t)),1500)*np.exp(-t*80)*.6
    n=lp(rng.normal(size=len(t)),900); return n*np.sin(np.pi*np.clip(t/.5,0,1))**2*.8
info={n:json.load(open(find(n+'.json'))) for n in ORDER}; N=int(sum(i['frames'] for i in info.values())/60*SR)+SR; mix=np.zeros((N,2)); t0=0
def add(a,t,g=1,pan=0):
    i=int(t*SR); a=a[:N-i]; mix[i:i+len(a),0]+=a*g*(1-max(pan,0)); mix[i:i+len(a),1]+=a*g*(1+min(pan,0))
for n in ORDER:
    for e in info[n]['log']: add(fx(e[0][1:]),t0+e[1],.50*e[2]) if e[0][0]=='#' else add(voice(e[0]),t0+e[1],.85)
    t0+=info[n]['frames']/60
for c in (0,1): mix[:,c]+=lp(rng.normal(size=N),380)*.030*(1+.4*np.sin(np.arange(N)/SR*.7+c))
t=np.arange(N)/SR; mix+=(np.sin(2*np.pi*4300*t)*(.5+.5*np.sin(2*np.pi*31*t))*np.clip(np.sin(2*np.pi*.45*t)*3,0,1)*.0022)[:,None]
for _ in range(int(t0*.8)):  # birds
    f=rng.uniform(1900,3600); s=rng.uniform(0,t0-1.2); p=rng.uniform(-.8,.8); g=rng.uniform(.008,.022)
    for j in range(rng.integers(2,6)): u=np.arange(int(.10*SR))/SR; add(np.sin(2*np.pi*(f*u+rng.uniform(1500,5000)*u*u))*np.sin(np.pi*u/.10)**2,s+j*.15,g,p)
mix=mix[:int(t0*SR)]; f=int(.4*SR); mix[:f]*=np.linspace(0,1,f)[:,None]; mix[-f:]*=np.linspace(1,0,f)[:,None]; mix=np.tanh(mix*1.05); mix*=.89/np.abs(mix).max()
w=wave.open(f'{W}/sound.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes()); w.close()
open(f'{W}/list.txt','w').write(''.join(f"file '{os.path.abspath(find(n+'.mp4'))}'\n" for n in ORDER)); subprocess.check_call(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{W}/list.txt','-i',f'{W}/sound.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart',OUT]); print('cut',round(t0,1),'s')
