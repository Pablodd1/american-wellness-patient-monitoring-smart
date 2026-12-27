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
    result = detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB,
        data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)))
    poses = result.pose_landmarks
    status = "No pose" if not poses else "Multiple poses - tracking paused"
    if len(poses) == 1:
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
    label = ("FIXTURE" if fixture else "BENCH") + " | " + status
    cv2.rectangle(frame,(0,0),(w,32),(35,35,35),-1)
    cv2.putText(frame,label,(8,22),cv2.FONT_HERSHEY_SIMPLEX,.52,(255,255,255),1,cv2.LINE_AA)
    ok, data = cv2.imencode(".jpg",frame,[cv2.IMWRITE_JPEG_QUALITY,82])
    if not ok or data.size > 2000000:
        raise ValueError()
    return data.tobytes(), captured, label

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
            data, stamp, label = capture()
            self.send_response(200)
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
