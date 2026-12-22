"""render.py stills t1,t2 | render.py video out.mp4 fps [k/m]"""
import sys,os,subprocess,threading,http.server,socketserver
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=D,**k)
    def log_message(s,*a):pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),H);port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
kind=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':1080,'height':1920});pg.on('pageerror',lambda e:print('ERR',e,flush=True))
    pg.on('console',lambda m:print('JS',m.text,flush=True) if m.type in('error','warning') else None)
    pg.goto(f'http://127.0.0.1:{port}/'+os.environ.get('PAGE','main.html')+os.environ.get('Q',''));pg.wait_for_function('window.ready===true',timeout=600000)
    if kind=='stills':
        os.makedirs('st',exist_ok=True)
        for t in sys.argv[2].split(','):
            pg.evaluate(f'window.render({t})');pg.screenshot(path=f'st/{os.environ.get("TAG","")}{t}.jpg',quality=88)
    else:
        out=sys.argv[2];fps=int(sys.argv[3]);dur=pg.evaluate('window.DUR');n=int(dur*fps);i0,i1=0,n
        if len(sys.argv)>4:k,m=map(int,sys.argv[4].split('/'));i0,i1=n*k//m,n*(k+1)//m
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
        for i in range(i0,i1):
            pg.evaluate(f'window.render({i/fps})');ff.stdin.write(pg.screenshot(type='jpeg',quality=90))
            if (i-i0)%150==0:print(out,i-i0,'/',i1-i0,flush=True)
        ff.stdin.close();ff.wait();print('done',out,flush=True)
    b.close()
