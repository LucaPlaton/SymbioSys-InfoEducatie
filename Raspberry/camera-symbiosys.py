#!/usr/bin/env python3
from flask import Flask, Response, jsonify
from flask_cors import CORS
import io
import time
import cv2
import serial
import numpy as np

app = Flask(__name__)
CORS(app)

# ── INIȚIALIZARE WEBCAM ──
cap = cv2.VideoCapture(0)
cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

# ── INIȚIALIZARE ARDUINO ──
ser = None
ports = ['/dev/ttyUSB1', '/dev/ttyUSB0', '/dev/ttyACM0']
for p in ports:
    try:
        ser = serial.Serial(p, 9600, timeout=0.5)
        time.sleep(2)
        print(f"[OK] Arduino conectat pe {p}")
        break
    except:
        continue

# ── ENDPOINT COMPUTER VISION (ANALIZĂ CHLORELLA) ──
@app.route('/api/health')
def get_algae_health():
    try:
        ret, frame_cv = cap.read()
        if not ret or frame_cv is None:
            return jsonify({"health_index": "0", "status": "Eroare Cameră"})

        # 1. Convertim imaginea din BGR în HSV (mai stabil pentru culori)
        hsv = cv2.cvtColor(frame_cv, cv2.COLOR_BGR2HSV)

        # 2. Definim limitele pentru culoarea VERDE (ajustabile ulterior)
        # HSV: Hue (35-85 acoperă spectrul de verde), Saturation, Value
        lower_green = np.array([35, 40, 40])
        upper_green = np.array([85, 255, 255])

        # 3. Creăm o mască: pixelii verzi devin Albi (255), restul Negri (0)
        mask = cv2.inRange(hsv, lower_green, upper_green)

        # 4. Calculăm procentul de pixeli verzi din imagine
        total_pixels = frame_cv.shape[0] * frame_cv.shape[1]
        green_pixels = cv2.countNonZero(mask)
        procent_verde = (green_pixels / total_pixels) * 100

        # 5. Transformăm procentul într-un scor de Sănătate (0 - 100%)
        # Presupunem că dacă 30% din cadru e verde plin, cultura e maxim de sănătoasă
        health_score = min(int((procent_verde / 30.0) * 100), 100)

        # Stabilim un status text în funcție de scor
        if health_score > 75:
            status = "OPTIMAL (Densitate Mare)"
        elif health_score > 40:
            status = "STABIL (Creștere Normală)"
        else:
            status = "ALERTĂ (Apă prea limpede / Cultură slabă)"

        return jsonify({
            "health_index": str(health_score),
            "status": status,
            "green_percent": f"{procent_verde:.1f}"
        })

    except Exception as e:
        return jsonify({"health_index": "0", "status": f"Eroare CV: {e}"})

# ── ENDPOINTS EXISTENTE (SENZORI ȘI STREAM) ──
@app.route('/api/senzori')
def get_senzori():
    global ser
    date_finale = {"temperatura": "0.0", "umiditate": "0.0", "sol": "0", "aer": "0"}
    if ser and ser.is_open:
        try:
            ser.reset_input_buffer()
            time.sleep(0.05)
            line = ser.readline().decode('utf-8', errors='ignore').strip()
            parts = [p.strip() for p in line.split(',') if p.strip()]
            if len(parts) >= 4:
                date_finale = {"temperatura": parts[0], "umiditate": parts[1], "sol": parts[2], "aer": parts[3]}
        except:
            pass
    return jsonify(date_finale)

def generate_frames():
    while True:
        try:
            ret, frame_cv = cap.read()
            if not ret or frame_cv is None:
                time.sleep(0.1)
                continue
            _, buffer = cv2.imencode('.jpg', frame_cv, [cv2.IMWRITE_JPEG_QUALITY, 75])
            yield (b'--frame\r\n' b'Content-Type: image/jpeg\r\n\r\n' + buffer.tobytes() + b'\r\n')
            time.sleep(0.06)
        except:
            time.sleep(0.5)

@app.route('/stream')
def stream():
    return Response(generate_frames(), mimetype='multipart/x-mixed-replace; boundary=frame')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8080, threaded=True, debug=False)
