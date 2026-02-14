from flask import Flask, Response, jsonify
from flask_cors import CORS
import cv2
from ultralytics import YOLO
from twilio.rest import Client
import time

app = Flask(__name__)
CORS(app)

# -----------------------------
# Twilio WhatsApp CONFIG (LOCAL ONLY)
# -----------------------------


# prevent spam alerts
last_alert_time = {}
ALERT_COOLDOWN = 120  # seconds

# -----------------------------
# Load YOLO model
# -----------------------------
model = YOLO("yolov8n.pt")

# -----------------------------
# Camera sources
# -----------------------------
CAMERAS = {
    "busstand": {
        "entry": r"C:\final yr\crowd-monitoring\backend\entry.mp4",
        "exit": r"C:\final yr\crowd-monitoring\backend\exit.mp4",
        "waiting": r"C:\final yr\crowd-monitoring\backend\wait.mp4",
        "busstop": r"C:\final yr\crowd-monitoring\backend\stop.mp4"
    }
}

# -----------------------------
# Store live status
# -----------------------------
status_data = {}

# -----------------------------
# Zone logic
# -----------------------------
def get_zone_status(count):
    if count <= 10:
        return "SAFE", "Area is safe"
    elif count <= 15:
        return "WARNING", "Crowd increasing"
    else:
        return "RED", "Overcrowded – Go to Waiting Hall"

# -----------------------------
# WhatsApp alert
# -----------------------------
def send_whatsapp_alert(location, area, count):
    key = f"{location}_{area}"
    now = time.time()

    if key in last_alert_time and now - last_alert_time[key] < ALERT_COOLDOWN:
        return

    message = (
        f"🚨 CROWD ALERT 🚨\n"
        f"Location: {location.upper()} - {area.upper()}\n"
        f"People Count: {count}\n"
        f"Status: OVERCROWDED\n"
        f"Please avoid this area and use alternate routes."
    )

    for num in WHATSAPP_NUMBERS:
        twilio_client.messages.create(
            from_=TWILIO_WHATSAPP_FROM,
            to=num,
            body=message
        )

    last_alert_time[key] = now

# -----------------------------
# Video generator
# -----------------------------
def generate_frames(location, area):
    cap = cv2.VideoCapture(CAMERAS[location][area])

    while True:
        success, frame = cap.read()
        if not success:
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            continue

        results = model(frame, classes=[0], conf=0.4)
        count = len(results[0].boxes)

        zone, msg = get_zone_status(count)

        key = f"{location}_{area}"
        status_data[key] = {
            "count": count,
            "zone": zone,
            "message": msg
        }

        if zone == "RED":
            send_whatsapp_alert(location, area, count)

        annotated = results[0].plot()
        cv2.putText(
            annotated,
            msg,
            (20, 40),
            cv2.FONT_HERSHEY_SIMPLEX,
            1,
            (0, 0, 255) if zone == "RED" else (0, 255, 0),
            2
        )

        _, buffer = cv2.imencode(".jpg", annotated)
        yield (
            b"--frame\r\n"
            b"Content-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n"
        )

# -----------------------------
# Routes
# -----------------------------
@app.route("/video/<location>/<area>")
def video_feed(location, area):
    if location in CAMERAS and area in CAMERAS[location]:
        return Response(
            generate_frames(location, area),
            mimetype="multipart/x-mixed-replace; boundary=frame"
        )
    return jsonify({"error": "Invalid location or area"}), 404

@app.route("/status")
def status():
    return jsonify(status_data)

if __name__ == "__main__":
    app.run(debug=True)
