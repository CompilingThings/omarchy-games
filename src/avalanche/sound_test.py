"""Renders a scripted 48 s run of the game's sound to a wav and measures it.  python3 sound_test.py out.wav"""
import http.server, os, subprocess, sys, tempfile, threading, shutil
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.abspath(sys.argv[1]); done=threading.Event()
PAGE="""<script>const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
%s
const T=48,A=new OfflineAudioContext(2,48000*T,48000),snd=makeSound(A);
// what happens when: 0-4 title, 4-40 play, 40 buried
const plan=[];for(let i=0;i<14;i++)plan.push([6+i*0.9,()=>snd.caught(i+1,Math.sin(i))]);
plan.push([9,()=>snd.hop()],[9.7,()=>snd.land(.6)],[12,()=>snd.ramp(25)],[12.5,()=>snd.whirl(0)],[13.2,()=>snd.whirl(1)],[14,()=>{snd.land(2);snd.trick(2)}],[17,()=>snd.close(.8)],[18,()=>snd.close(-.8)],[20.5,()=>snd.hut(12)],[25,()=>snd.snowball(-.5)],[26,()=>snd.crack(.4)],[28,()=>snd.crash(true)],[31,()=>snd.crash(false)],[33,()=>snd.lost(0)],[33.4,()=>snd.lost(.3)],[40,()=>snd.buried()]);
let k=0;const at=t=>{const state=t<4?'title':t<40?'playing':'over',near=t<24?.1:t<40?lerp(.1,1,(t-24)/16):1;
 snd.tick({on:true,state,near,v:t<28?25:t<29?5:22,inAir:t>12&&t<14,edge:Math.sin(t*1.7)*.8,chain:t<6?0:Math.min(14,Math.floor((t-6)/.9)),stage:t<20.5?1:2});while(k<plan.length&&plan[k][0]<=t)plan[k++][1]();};
for(let t=0.016;t<T-0.1;t+=1/30)A.suspend(t).then(()=>{try{at(A.currentTime)}catch(e){fetch('/err',{method:'POST',body:String(e.stack)})}A.resume()});
A.startRendering().then(b=>{const n=b.length,o=new Float32Array(n*2),l=b.getChannelData(0),r=b.getChannelData(1);for(let i=0;i<n;i++){o[i*2]=l[i];o[i*2+1]=r[i]}return fetch('/wav',{method:'POST',body:o.buffer})});
</script>"""%open(HERE+'/sound.js').read()
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self): self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers();self.wfile.write(PAGE.encode() if self.path=='/' else b'')
    def do_POST(self):
        d=self.rfile.read(int(self.headers['Content-Length']));self.send_response(200);self.end_headers()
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
