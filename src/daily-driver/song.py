"""Plays Braap's song once and keeps it as song.ogg, which make.py puts in the game.  python3 song.py
Run it after changing the band or the score (the BAND parts of sound.js)."""
import http.server, os, subprocess, sys, tempfile, threading, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); done = threading.Event(); reels = {}
PAGE = """<script>const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
%s
(async()=>{const BAR=60/148*4;for(const [i,bars,first,playing] of [[0,8,0,false],[1,40,0,true],[2,40,40,true]]){const b=await makeSound(new OfflineAudioContext(2,Math.round(48000*(bars*BAR+1.6)),48000),true).record(bars,first,playing),n=b.length,o=new Float32Array(n*2),l=b.getChannelData(0),r=b.getChannelData(1);for(let k=0;k<n;k++){o[k*2]=l[k];o[k*2+1]=r[k]}await fetch('/'+i,{method:'POST',body:o.buffer})}fetch('/done',{method:'POST',body:''})})().catch(e=>fetch('/err',{method:'POST',body:String(e.stack)}));
</script>""" % open(HERE + '/sound.js').read().replace('SONG_OGG', "''")
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.end_headers(); self.wfile.write(PAGE.encode() if self.path == '/' else b'')
    def do_POST(self):
        d = self.rfile.read(int(self.headers['Content-Length'])); self.send_response(200); self.end_headers()
        if self.path == '/err': print('ERROR', d.decode()[:400])
        if self.path in ('/err', '/done'): done.set()
        else: reels[self.path[1:]] = d
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
prof = tempfile.mkdtemp(); p = subprocess.Popen(['chromium', '--headless=new', '--disable-gpu', '--user-data-dir=' + prof, f'http://127.0.0.1:{srv.server_port}/'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
done.wait(100); p.terminate(); p.wait(); shutil.rmtree(prof, ignore_errors=True)
if len(reels) != 3: sys.exit('no song came back')
import array
raw = b''.join(reels[k] for k in '012'); top = max(map(abs, array.array('f', raw)))
# the recording is kept a little under full, sound.js turns it back up by LOUD
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-af', f'volume={0.89 / top:.4f}', '-c:a', 'libopus', '-b:a', '96k', HERE + '/song.ogg'], input=raw, check=True)
print(f'{len(raw) / 8 / 48000:.1f} s, {os.path.getsize(HERE + "/song.ogg") / 1e6:.2f} MB, LOUD should be {top / 0.89:.3f}')
