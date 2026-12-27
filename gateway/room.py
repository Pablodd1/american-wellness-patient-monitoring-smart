"""Loopback camera adapter. One process per empty test room, behind authenticated HTTPS."""
import hashlib
import hmac
import os
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

os.environ["OPENCV_FFMPEG_CAPTURE_OPTIONS"] = "rtsp_transport;tcp"
os.environ["OPENCV_LOG_LEVEL"] = "SILENT"
import cv2
import mediapipe as mp
import numpy as np

weights = Path(__file__).resolve().parents[1] / "artifacts/yolox.onnx"
if hashlib.sha256(weights.read_bytes()).hexdigest() != "c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063":
    sys.exit("Unexpected YOLOX model")
net = cv2.dnn.readNetFromONNX(str(weights))
anchors = np.array([(x,y,s) for s in (8,16,32) for y in range(640//s)
                    for x in range(640//s)], dtype=np.float32)

def people(frame):
    h,w = frame.shape[:2]
    ratio = 640/max(h,w)
    ph,pw = int(h*ratio),int(w*ratio)
    padded = np.full((640,640,3),114,np.uint8)
    padded[:ph,:pw] = cv2.resize(frame,(pw,ph))
    net.setInput(cv2.dnn.blobFromImage(padded,swapRB=True))
    pred = net.forward().reshape(-1,85)
    if len(pred) != len(anchors) or not np.isfinite(pred).all():
        raise ValueError()
    scores = pred[:,4]*pred[:,5]
    mask = (scores > .5) & (pred[:,5:].argmax(axis=1)==0)
    p,a = pred[mask],anchors[mask]
    center = (p[:,:2]+a[:,:2])*a[:,2:]/ratio
    size = np.exp(p[:,2:4])*a[:,2:]/ratio
    boxes = np.column_stack((center-size/2,size)).tolist()
    return [tuple(map(round,boxes[i])) for i in cv2.dnn.NMSBoxes(boxes,scores[mask].tolist(),.5,.45)]


model = Path(__file__).resolve().parents[1] / "public/vision/pose_landmarker_lite.task"
if hashlib.sha256(model.read_bytes()).hexdigest() != "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a":
    sys.exit("Unexpected pose model")
vision = mp.tasks.vision
detector = vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path=str(model)), num_poses=2,
    min_pose_detection_confidence=.65))
lock = threading.Lock()
source = os.getenv("ROOM_SOURCE", "")
fixture = os.getenv("ROOM_FIXTURE") == "1"
if not fixture and not (source.startswith("rtsp://127.0.0.1:") or source.isdecimal()):
    sys.exit("Choose a local USB index or a credential-free loopback RTSP relay")
if fixture and not Path(source).is_file():
    sys.exit("Expected local fictional still")
token = os.getenv("ROOM_TOKEN", "")
if len(token) < 32 or not token.isascii():
    sys.exit("Missing room secret")
edges = [(11,12),(11,13),(13,15),(12,14),(14,16),(11,23),(12,24),(23,24),(23,25),(25,27),(24,26),(26,28)]

def capture():
    if fixture:
        frame = cv2.imread(source)
    else:
        if source.isdecimal():
            camera = cv2.VideoCapture(int(source))
        else:
            camera = cv2.VideoCapture(source, cv2.CAP_FFMPEG, [
                cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 1800, cv2.CAP_PROP_READ_TIMEOUT_MSEC, 1500])
        try:
            ok, frame = camera.read()
            if not ok:
                raise ValueError()
        finally:
            camera.release()
    if frame is None:
        raise ValueError()
    captured = int(time.time()*1000)
    h, w = frame.shape[:2]
    scale = min(960/w, 720/h)
    frame = cv2.resize(frame, (int(w*scale), int(h*scale)))
    h, w = frame.shape[:2]
    boxes = people(frame)
    result = detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB,
        data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)))
    poses = result.pose_landmarks
    status = "No pose" if not poses else "Multiple poses - tracking paused"
    if len(boxes) != 1:
        status = "Tracking paused"
    elif len(poses) == 1:
        pts = {i:(int(p.x*w),int(p.y*h)) for i,p in enumerate(poses[0])
               if p.visibility >= .65 and p.presence >= .65 and 0 <= p.x < 1 and 0 <= p.y < 1}
        status = "Partial view"
        if all(i in pts for i in (11,12,23,24)):
            status = "Torso visible"
            for a,b in edges:
                if a in pts and b in pts:
                    cv2.line(frame,pts[a],pts[b],(80,255,150),3)
                    for i in (a,b):
                        cv2.circle(frame,pts[i],5,(0,180,255),-1)
    for x,y,bw,bh in boxes:
        cv2.rectangle(frame,(x,y),(x+bw,y+bh),(50,190,255),2)
    label = ("FIXTURE" if fixture else "BENCH") + f" | YOLOX {len(boxes)} | " + status
    cv2.rectangle(frame,(0,0),(w,32),(35,35,35),-1)
    cv2.putText(frame,label,(8,22),cv2.FONT_HERSHEY_SIMPLEX,.52,(255,255,255),1,cv2.LINE_AA)
    ok, data = cv2.imencode(".jpg",frame,[cv2.IMWRITE_JPEG_QUALITY,82])
    if not ok or data.size > 2000000:
        raise ValueError()
    return data.tobytes(), captured, label, min(len(boxes),2)

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        if self.path != "/snapshot" or not hmac.compare_digest(
            self.headers.get("Authorization","").encode(), ("Bearer "+token).encode()):
            return self.send_error(403)
        if not lock.acquire(False):
            return self.send_error(429)
        try:
            data, stamp, label, count = capture()
            self.send_response(200)
            self.send_header("X-AW-People",str(count))
            self.send_header("Content-Type","image/jpeg")
            self.send_header("Cache-Control","private, no-store")
            self.send_header("X-AW-Captured",str(stamp))
            self.send_header("X-AW-Pose",label)
            self.send_header("Content-Length",str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except Exception:
            self.send_error(503)
        finally:
            lock.release()

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1",int(os.getenv("ROOM_PORT","9471"))),Handler).serve_forever()
