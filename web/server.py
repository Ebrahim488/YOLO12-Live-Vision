from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Lock
import os,json,sys,webbrowser
import cv2,numpy as np,torch
from ultralytics import YOLO
base=Path(__file__).resolve().parent
os.chdir(base)
model=YOLO(str(base.parent/'yolo12n.pt'))
gpu=torch.cuda.is_available()
lock=Lock()
def detect(frame):
    with lock:
        r=model.predict(frame,imgsz=960,device=0 if gpu else 'cpu',conf=.4,verbose=False,save=False)[0]
        return dict(device=torch.cuda.get_device_name(0) if gpu else 'CPU',ms=round(r.speed['inference'],1),
            boxes=[dict(label=r.names[int(k)],score=round(s*100),xy=[x/r.orig_shape[1],y/r.orig_shape[0],a/r.orig_shape[1],b/r.orig_shape[0]]) for x,y,a,b,s,k in r.boxes.data.cpu().tolist()])
sample=detect(cv2.imread('public/bus.jpg'))
print(sample,flush=True)
addr='http://127.0.0.1:8765'
class Handler(SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(base/'dist'),**kwargs)
    def log_message(self,*args):pass
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        super().end_headers()
    def reply(self,data):
        body=json.dumps(data).encode()
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        if self.path=='/sample':return self.reply(sample)
        super().do_GET()
    def do_POST(self):
        if self.path!='/detect' or self.headers.get('Origin')!=addr or self.headers.get('Host')!='127.0.0.1:8765':return self.send_error(403)
        size=int(self.headers.get('Content-Length',0))
        if not 0<size<3000000:return self.send_error(413)
        frame=cv2.imdecode(np.frombuffer(self.rfile.read(size),np.uint8),1)
        if frame is None:return self.send_error(400)
        self.reply(detect(frame))
server=ThreadingHTTPServer(('127.0.0.1',8765),Handler)
if '--open' in sys.argv:webbrowser.open(addr)
server.serve_forever()

