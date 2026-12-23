"""Jax's voice. Local only: Kokoro speech plus the exact time of every sound, for lip sync.
  serve:  python server.py            bake:  python server.py --bake lines.json outdir"""
import os,sys,json,base64,io,wave,re
os.environ.setdefault('HF_HUB_OFFLINE','1')
import numpy as np
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from threading import Lock
VOICE,PORT,PITCH,SPEED=os.environ.get('JAX_VOICE','af_heart'),int(os.environ.get('JAX_VOICE_PORT','8123')),1.45,.73   # PITCH>1: smaller, younger. Speaking slower first keeps the words clear once they are raised
TREBLE=5   # decibels added above 3.5 kHz, for a small bright voice
pipe=None; lock=Lock(); cache={}
def load():
    global pipe
    from kokoro import KPipeline
    pipe=KPipeline(lang_code='a',repo_id='hexgrad/Kokoro-82M',device='cpu')
def bright(a,sr):
    if not TREBLE: return a
    f=np.fft.rfftfreq(len(a),1/sr); k=1/(1+np.exp(-(f-3500)/500)); low=1/(1+np.exp(-(f-140)/25)); return np.fft.irfft(np.fft.rfft(a)*10**(TREBLE*k/20)*low,len(a))
def say(text):
    text=re.sub(r'\s+',' ',text).strip()[:600]
    if text in cache: return cache[text]
    with lock:
        aud=[]; ph=[]; t0=0
        for r in pipe(text,voice=VOICE,speed=SPEED):
            a=r.audio.numpy(); d=r.pred_dur.numpy().astype(float); t=np.r_[0,np.cumsum(d)]*600/24000        # one duration per sound, 25 ms frames
            for i,c in enumerate(r.phonemes): ph.append([round((t0+t[i+1])/PITCH,3),round((t0+t[i+2])/PITCH,3),c])
            aud.append(a); t0+=len(a)/24000
    a=np.concatenate(aud) if aud else np.zeros(2400); a=bright(a,24000*PITCH); a=np.clip(a/max(np.abs(a).max(),1e-4)*.89,-1,1); b=io.BytesIO(); w=wave.open(b,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(int(24000*PITCH)); w.writeframes((a*32767).astype('<i2').tobytes()); w.close()
    cache[text]=(b.getvalue(),dict(text=text,dur=round(len(a)/24000/PITCH,3),ph=ph)); return cache[text]
class H(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def out(self,c,o):
        b=json.dumps(o).encode(); self.send_response(c); self.send_header('content-type','application/json'); self.send_header('content-length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self): self.out(200,dict(ok=pipe is not None))
    def do_POST(self):
        try:
            n=int(self.headers.get('content-length',0)); t=json.loads(self.rfile.read(min(n,8192)))['text']; w,m=say(str(t)); self.out(200,dict(m,wav=base64.b64encode(w).decode()))
        except Exception as e: self.out(500,dict(error=str(e)))
if __name__=='__main__':
    load()
    if '--bake' in sys.argv:
        i=sys.argv.index('--bake'); L=json.load(open(sys.argv[i+1])); o={}
        for k,t in L.items(): w,m=say(t); open(f'{sys.argv[i+2]}/{k}.wav','wb').write(w); o[k]=m; print(k,m['dur'],''.join(p[2] for p in m['ph']))
        json.dump(o,open(f'{sys.argv[i+2]}/lines.json','w'))
    else: print('Jax voice on',PORT,flush=True); ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever()
