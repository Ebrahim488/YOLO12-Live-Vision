import time
from pathlib import Path
import sys
import subprocess

# VS Code's Run button can use the global interpreter.
env_python = Path(__file__).resolve().parent / "env" / "Scripts" / "python.exe"
if __name__ == "__main__" and env_python.exists() and Path(sys.prefix).resolve() != env_python.parent.parent:
    sys.exit(subprocess.call([str(env_python), __file__, *sys.argv[1:]]))

import cv2
import torch
from ultralytics import YOLO

if __name__ == "__main__" and "--check" in sys.argv:
    print(sys.executable, cv2.__version__, torch.cuda.is_available())
    sys.exit(0)

model = YOLO(str(Path(__file__).with_name("yolo12n.pt")))
device = 0 if torch.cuda.is_available() else "cpu"
title = "YOLO12 - Laptop Camera | Q / Esc to close"

from threading import Thread, Event
from collections import deque

frames = deque(maxlen=1)
stop = Event()
log = Path(__file__).with_name("performance.log")

def report(message):
    print(message, flush=True)
    log.write_text(message, encoding="utf8")

def capture():
    for backend in (cv2.CAP_MSMF, cv2.CAP_DSHOW):
        cap = cv2.VideoCapture(0, backend)
        try:
            if not cap.isOpened():
                continue
            cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1920)
            cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 1080)
            cap.set(cv2.CAP_PROP_FPS, 30)
            while not stop.is_set():
                ok, image = cap.read()
                if not ok:
                    break
                frames.append((image, cap.getBackendName()))
        finally:
            cap.release()
        if stop.is_set():
            return

worker = Thread(target=capture, daemon=True)
worker.start()
try:
    cv2.namedWindow(title,cv2.WINDOW_AUTOSIZE)

    count = 0
    fps = 0
    start = time.perf_counter()
    while True:
        if frames:
            frame, backend = frames.pop()
            frame = cv2.flip(frame, 1)
            dark = frame[::8,::8].mean() < 2
            result = model.predict(frame, device=device, imgsz=960, conf=.4, verbose=False, save=False)[0]
            view = result.plot()
            count += 1
            now = time.perf_counter()
            if now-start >= 3:
                fps = count/(now-start)
                report(f"Live imgsz=960 {frame.shape[1]}x{frame.shape[0]} {backend} {result.boxes.data.device} {fps:.1f} FPS | inference {result.speed['inference']:.1f} ms | dark={dark} | objects={len(result.boxes)}")
                start, count = now, 0
            cv2.putText(view, f"{frame.shape[1]}x{frame.shape[0]} | FPS: {fps:.1f}" if fps else "Starting...", (15,35), 0, 1, (0,255,0), 2)
            if dark:
                cv2.putText(view,"Dark camera feed - check shutter and camera access",(15,85),0,.75,(0,190,255),2)
            cv2.imshow(title,view)
        elif not worker.is_alive():
            report("Camera unavailable. Close other camera apps and check Windows permissions.")
            break
        if not frames:
            time.sleep(0.001)
        if cv2.pollKey() & 255 in (27,81,113) or cv2.getWindowProperty(title,cv2.WND_PROP_VISIBLE)<1:
            break
finally:
    stop.set()
    worker.join(timeout=3)
    cv2.destroyAllWindows()





