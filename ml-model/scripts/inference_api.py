from flask import Flask, request, jsonify
from flask_cors import CORS
from ultralytics import YOLO
import cv2
import numpy as np
import base64
import os

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MODEL_PATH = os.path.join(
    PROJECT_ROOT, 'ml-model', 'train_results', 'road_anomaly_model', 'weights', 'best.pt'
)
FALLBACK_MODEL = os.path.join(PROJECT_ROOT, 'ml-model', 'train_results', 'road_anomaly_model', 'weights', 'last.pt')

ALLOWED_CLASSES = {'pothole', 'crack', 'speed_bump'}
CLASS_ALIASES = {
    'pothole': 'pothole',
    'crack': 'crack',
    'cracks': 'crack',
    'speed_bump': 'speed_bump',
    'speedbump': 'speed_bump',
    'speed-bump': 'speed_bump',
    'speed bump': 'speed_bump',
}

DANGER_LEVEL = {
    'pothole': 'High',
    'crack': 'Low',
    'speed_bump': 'Medium',
}

DISPLAY_NAMES = {
    'pothole': 'Pothole',
    'crack': 'Crack',
    'speed_bump': 'Speed Bump',
}

app = Flask(__name__)
CORS(app)


def normalize_label(raw_name):
    key = raw_name.lower().strip().replace(' ', '_').replace('-', '_')
    return CLASS_ALIASES.get(key, key if key in ALLOWED_CLASSES else None)


def resolve_model_path():
    if os.path.exists(MODEL_PATH):
        return MODEL_PATH
    if os.path.exists(FALLBACK_MODEL):
        return FALLBACK_MODEL
    raise FileNotFoundError(
        f'No trained weights found. Run: python ml-model/scripts/train.py\n'
        f'Expected: {MODEL_PATH}'
    )


weights_path = resolve_model_path()
print(f'Loading model: {weights_path}')
model = YOLO(weights_path)
print(f'Classes: {model.names}')


@app.route('/predict', methods=['POST'])
def predict():
    if 'image' not in request.files:
        return jsonify({'error': 'No image provided'}), 400

    conf_threshold = float(request.form.get('conf', 0.25))
    conf_threshold = max(0.1, min(conf_threshold, 0.95))

    file = request.files['image']
    img_bytes = file.read()
    nparr = np.frombuffer(img_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        return jsonify({'error': 'Invalid image file'}), 400

    results = model.predict(
        source=img,
        conf=conf_threshold,
        iou=0.45,
        imgsz=640,
        max_det=20,
        verbose=False,
    )[0]

    detections = []
    for box in results.boxes:
        cls_id = int(box.cls[0])
        label = normalize_label(results.names[cls_id])
        if label not in ALLOWED_CLASSES:
            continue

        conf = float(box.conf[0])
        xyxy = box.xyxy[0].tolist()

        display = DISPLAY_NAMES[label]
        detections.append({
            'label': display,
            'confidence': conf,
            'bbox': xyxy,
            'danger_level': DANGER_LEVEL[label],
        })

        color = (0, 0, 255) if label == 'pothole' else (0, 165, 255) if label == 'speed_bump' else (0, 255, 255)
        cv2.rectangle(img, (int(xyxy[0]), int(xyxy[1])), (int(xyxy[2]), int(xyxy[3])), color, 2)
        text_y = max(int(xyxy[1]) - 10, 20)
        cv2.putText(
            img,
            f'{display} {conf:.0%}',
            (int(xyxy[0]), text_y),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            color,
            2,
        )

    detections.sort(key=lambda d: d['confidence'], reverse=True)

    _, buffer = cv2.imencode('.jpg', img, [int(cv2.IMWRITE_JPEG_QUALITY), 90])
    img_base64 = base64.b64encode(buffer).decode('utf-8')

    return jsonify({
        'detections': detections,
        'image': img_base64,
        'status': 'success',
        'count': len(detections),
    })


@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'model_loaded': True,
        'weights': os.path.basename(weights_path),
        'classes': list(model.names.values()),
    })


if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5001, debug=False, threaded=True)
