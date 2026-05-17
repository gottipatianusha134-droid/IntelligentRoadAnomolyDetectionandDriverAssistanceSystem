import os
import cv2
import random
from ultralytics import YOLO

def test_model():
    print("🧠 Initializing Neural Engine...")
    
    # 1. Load the custom trained model
    model_path = 'c:/Intelligent_road_Anomoly_Detection/ml-model/train_results/road_anomaly_model/weights/best.pt'
    if not os.path.exists(model_path):
        print(f"❌ Error: Model not found at {model_path}")
        return
        
    model = YOLO(model_path)
    
    # 2. Pick a random test image
    test_dir = 'c:/Intelligent_road_Anomoly_Detection/processed_subset/test/images'
    test_images = [f for f in os.listdir(test_dir) if f.endswith(('.jpg', '.png'))]
    
    if not test_images:
        print("❌ Error: No test images found.")
        return
        
    random_image_name = random.choice(test_images)
    image_path = os.path.join(test_dir, random_image_name)
    print(f"📸 Selected Test Image: {random_image_name}")
    
    # 3. Run Inference
    print("🔍 Running Neural Scan...")
    results = model(image_path, conf=0.25)[0] # Confidence threshold 25%
    
    # 4. Save the result
    output_path = 'c:/Intelligent_road_Anomoly_Detection/test_result.jpg'
    
    # Plot adds the bounding boxes and labels to the image matrix
    annotated_frame = results.plot()
    
    # Save to disk
    cv2.imwrite(output_path, annotated_frame)
    
    print(f"\n✅ SUCCESS! The AI found {len(results.boxes)} anomalies.")
    for box in results.boxes:
        label = results.names[int(box.cls[0])]
        conf = float(box.conf[0]) * 100
        print(f"   -> Detected: {label.upper()} (Confidence: {conf:.1f}%)")
        
    print(f"\n🖼️ I have saved the image with bounding boxes to: {output_path}")
    print("Double-click 'test_result.jpg' in your file explorer to see the AI's vision!")

if __name__ == "__main__":
    test_model()
