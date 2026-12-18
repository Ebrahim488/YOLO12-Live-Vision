# YOLO12 Live Vision

A local webcam detector with an English dark interface, built with React, Tailwind CSS, Python and Ultralytics YOLO12n.

## Windows quick start

1. Extract the archive or clone the repository. Install Python 3.14 with pip on PATH.
2. Run Setup.cmd once to install dependencies and launch the browser. The first install needs internet. For NVIDIA acceleration install a compatible PyTorch and torchvision build into env before running Setup.cmd. The development laptop uses PyTorch 2.11 with CUDA 12.8. CPU inference is also supported.
3. Open http://127.0.0.1:8765 and click Start camera. Allow webcam access. Stop camera releases the webcam. Close the server terminal when finished.
4. On subsequent runs use web/Launch.cmd. To use the separate OpenCV desktop version instead, run Start.cmd and press Q to quit.

## Development

The compiled interface is included. To rebuild it, install Node.js, open web, run npm ci and npm run build. Start the Python server from the project root with env\Scripts\python.exe web\server.py.

The browser requests up to 30 FPS at 1080p, mirrors the preview and sends downscaled JPEG frames only to the local Python server. YOLO uses input size 960 and confidence threshold 0.4. Detection FPS depends on hardware and browser performance. No webcam frames are saved. The server binds only to localhost. GitHub Pages alone cannot run the Python backend.

## Credits

The YOLO12n weights and bus sample are from [Ultralytics](https://github.com/ultralytics/assets). See [Ultralytics licensing](https://www.ultralytics.com/license). The UI uses Space Grotesk and Lucide icons.
