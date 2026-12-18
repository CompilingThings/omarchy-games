"""Renders a scripted 44 s ride of the game's sound to a wav and measures it.  python3 sound_test.py out.wav [engine|music [bar to start at]]"""
import http.server, os, subprocess, sys, tempfile, threading, shutil
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.abspath(sys.argv[1]); done=threading.Event()
import base64,re
SRC=re.sub(r' *// BAND.*?// END BAND\n','',open(HERE+'/sound.js').read(),flags=re.S).replace('SONG_OGG',"'"+base64.b64encode(open(HERE+'/song.ogg','rb').read()).decode()+"'"); only=sys.argv[2] if len(sys.argv)>2 else ''
if only=='engine': SRC=SRC.replace('const music = gain(0, master)','const music = gain(0, gain(0, master))').replace('fx = gain(0.9, master), far = gain(0.5, room)','fx = gain(0, master), far = gain(0, room)')
if only=='music': SRC=SRC.replace('const bikes = gain(0.5, master)','const bikes = gain(0, master)').replace('fx = gain(0.9, master), far = gain(0.5, room)','fx = gain(0, master), far = gain(0, room)')
if len(sys.argv)>3: SRC=SRC.replace('step = 0; next = t','step = 16 * %d; next = t'%int(sys.argv[3]))
PAGE="""<script>const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
%s
const T=44,A=new OfflineAudioContext(2,48000*T,48000),snd=makeSound(A);
// 0-4 title, 4-38 riding (gears, jumps, tricks, a gate, low fuel, a crash), 38 finish
const G=[0,8,14,21,28,60];let gear=1;const plan=[[9,()=>snd.jump(25)],[10.4,()=>snd.land(.7)],[12,()=>snd.jump(28)],[13.8,()=>{snd.land(1);snd.trick(1)}],[16,()=>snd.gate(1)],[19,()=>snd.pass()],[21,()=>snd.smooth()],[24,()=>snd.crash(false)],[28,()=>snd.low()],[31,()=>snd.crash(true)],[35,()=>snd.dry()],[38,()=>snd.win()]];
let k=0;const at=t=>{const state=t<4?'title':t<38?'playing':'won',v=t<4?14:Math.min(30,(t-4)*5),air=(t>9&&t<10.4)||(t>12&&t<13.8),down=(t>24&&t<25.5)||(t>31&&t<32.5);if(v>G[gear]&&gear<5)gear++;else if(gear>1&&v<G[gear-1]-1.5)gear--;
 const r=down||t>35&&t<38?0:air?1:.2+.72*clamp((v-G[gear-1]*.55)/(Math.min(36,G[gear])-G[gear-1]*.55),0,1);snd.tick({on:true,state,land:'mesa',rpm:r,load:down||(t>7&&t<7.6)||(t>26&&t<27)?0:1,v,ground:!air,boost:t>14&&t<16,low:t>28&&t<31,slow:down?.4:1,other:t>18&&t<20?{near:.8,pan:Math.sin(t*3),rpm:.6}:null,cheer:t>16&&t<18?1:0});while(k<plan.length&&plan[k][0]<=t)plan[k++][1]();};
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
