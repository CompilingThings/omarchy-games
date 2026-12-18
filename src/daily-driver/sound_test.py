"""Renders a scripted 44 s ride of the game's sound to a wav and measures it.  python3 sound_test.py out.wav [engine|music [bar to start at]]"""
import http.server, os, subprocess, sys, tempfile, threading, shutil
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.abspath(sys.argv[1]); done=threading.Event()
import base64,re
SRC=re.sub(r' *// BAND.*?// END BAND\n','',open(HERE+'/sound.js').read(),flags=re.S).replace('SONG_OGG',"'"+base64.b64encode(open(HERE+'/song.ogg','rb').read()).decode()+"'"); only=sys.argv[2] if len(sys.argv)>2 else ''
if only=='engine': SRC=SRC.replace('const music = gain(taping ? 1 : 0, master)','const music = gain(0, gain(0, master))').replace('fx = gain(0.9, master), far = gain(0.5, room)','fx = gain(0, master), far = gain(0, room)')
if only=='music': SRC=SRC.replace('const bikes = gain(0.5, master)','const bikes = gain(0, master)').replace('fx = gain(0.9, master), far = gain(0.5, room)','fx = gain(0, master), far = gain(0, room)')
if len(sys.argv)>3: SRC=SRC.replace('step = 0; next = t','step = 16 * %d; next = t'%int(sys.argv[3]))
PAGE="""<script>const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
%s
const T=44,A=new OfflineAudioContext(2,48000*T,48000),snd=makeSound(A);
// 0-3 title, 3-22 gears up to full speed, 22-26 braking down, 26-30 a corner on the kerb with sliding tyres, 30-34 rain, 34-38 pit stop, 38 finish
const G=[0,17,29,42,56,71,200],TOPS=[0,19,31,44,58,73,92];let gear=1,rpm=.2;const plan=[[12,()=>snd.pass()],[18,()=>snd.touch(1)],[26.5,()=>snd.wall(8)],[29,()=>snd.lap(true)],[33,()=>snd.low()],[34,()=>snd.pit()],[34.5,()=>snd.work()],[38,()=>snd.win()]];
let k=0;const at=t=>{const state=t<3?'title':t<38?'playing':'won',v=t<3?30:t<22?88*(1-Math.exp(-(t-3)/8)):t<26?80-13*(t-22):t<30?28+6*(t-26):t<34?55+5*(t-30):1,gas=t>22&&t<26||t>34?0:1;if(v>G[gear]&&gear<6)gear++;else if(gear>1&&v<G[gear-1]-3)gear--;rpm=damp(rpm,Math.max(.16,.98*v/TOPS[gear]),14,1/30);
 snd.tick({on:true,state,rpm,load:gas,v,kerb:t>27&&t<28,squeal:t>26&&t<30?.9:0,wet:t>30&&t<34?1:0,other:t>10&&t<14?{near:1-Math.abs(t-12)/2,pan:(t-12)/2,rpm:.8,bend:t<12?1.06:.94}:null,cheer:t<8?.5:0});while(k<plan.length&&plan[k][0]<=t)plan[k++][1]();};
(async()=>{const t0=performance.now();while(!snd.ready)await new Promise(r=>setTimeout(r,10));fetch('/note',{method:'POST',body:'unpacking the song took '+(performance.now()-t0).toFixed(0)+' ms'});
for(let t=0.016;t<T-0.1;t+=1/30)A.suspend(t).then(()=>{try{at(A.currentTime)}catch(e){fetch('/err',{method:'POST',body:String(e.stack)})}A.resume()});
A.startRendering().then(b=>{const n=b.length,o=new Float32Array(n*2),l=b.getChannelData(0),r=b.getChannelData(1);for(let i=0;i<n;i++){o[i*2]=l[i];o[i*2+1]=r[i]}return fetch('/wav',{method:'POST',body:o.buffer})});})().catch(e=>fetch('/err',{method:'POST',body:String(e.stack)}));
</script>"""%SRC
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self): self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers();self.wfile.write(PAGE.encode() if self.path=='/' else b'')
    def do_POST(self):
        d=self.rfile.read(int(self.headers['Content-Length']));self.send_response(200);self.end_headers()
        if self.path=='/note': print(d.decode());return
        if self.path=='/err': print('ERROR',d.decode()[:400]);done.set();return
        open(OUT+'.raw','wb').write(d);done.set()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
prof=tempfile.mkdtemp();p=subprocess.Popen(['chromium','--headless=new','--disable-gpu','--user-data-dir='+prof,f'http://127.0.0.1:{srv.server_port}/'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
ok=done.wait(50);p.terminate();p.wait();shutil.rmtree(prof,ignore_errors=True)
if not ok or not os.path.exists(OUT+'.raw'): sys.exit('no sound came back')
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar','48000','-ac','2','-i',OUT+'.raw',OUT],check=True)
import array,math
a=array.array('f',open(OUT+'.raw','rb').read());os.remove(OUT+'.raw')
print('peak %.2f  samples over 1.0: %d'%(max(map(abs,a)),sum(abs(x)>1 for x in a)))
w=96000*2
print('loudness dB each 2 s:',' '.join('%.0f'%(10*math.log10(sum(x*x for x in a[i:i+w:7])/len(a[i:i+w:7])+1e-12)) for i in range(0,len(a),w)))
