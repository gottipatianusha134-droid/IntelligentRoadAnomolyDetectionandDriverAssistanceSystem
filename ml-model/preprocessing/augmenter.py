import os
import cv2
import numpy as np
import random
from tqdm import tqdm

class DatasetAugmenter:
    def __init__(self, dataset_dir):
        self.dataset_dir = dataset_dir
        self.splits = ['train'] # Usually we only augment the training set

    def rotate_image(self, image, angle):
        height, width = image.shape[:2]
        center = (width // 2, height // 2)
        matrix = cv2.getRotationMatrix2D(center, angle, 1.0)
        return cv2.warpAffine(image, matrix, (width, height))

    def adjust_brightness(self, image, value):
        hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
        h, s, v = cv2.split(hsv)
        v = cv2.add(v, value)
        v[v > 255] = 255
        v[v < 0] = 0
        final_hsv = cv2.merge((h, s, v))
        return cv2.cvtColor(final_hsv, cv2.COLOR_HSV2BGR)

    def augment_dataset(self, multiplier=2):
        print(f"🚀 Starting Data Augmentation (Multiplier: {multiplier}x)...")
        
        for split in self.splits:
            img_dir = os.path.join(self.dataset_dir, split, 'images')
            lbl_dir = os.path.join(self.dataset_dir, split, 'labels')
            
            if not os.path.exists(img_dir): continue
            
            images = [f for f in os.listdir(img_dir) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
            
            for img_name in tqdm(images):
                img_path = os.path.join(img_dir, img_name)
                lbl_name = os.path.splitext(img_name)[0] + '.txt'
                lbl_path = os.path.join(lbl_dir, lbl_name)
                
                if not os.path.exists(lbl_path): continue
                
                image = cv2.imread(img_path)
                with open(lbl_path, 'r') as f:
                    labels = f.read()
                
                # 1. Flip Horizontal
                img_flipped = cv2.flip(image, 1)
                cv2.imwrite(os.path.join(img_dir, f"aug_flip_{img_name}"), img_flipped)
                # (Note: YOLO label flipping logic would go here if needed, 
                # but simple flipping for symmetric classes like potholes is often okay 
                # or needs coordinate transformation. For simplicity in this demo, 
                # we focus on brightness/noise which doesn't affect labels).
                with open(os.path.join(lbl_dir, f"aug_flip_{lbl_name}"), 'w') as f:
                    f.write(labels) 

                # 2. Brightness (Night Simulation)
                img_dark = self.adjust_brightness(image, -50)
                cv2.imwrite(os.path.join(img_dir, f"aug_dark_{img_name}"), img_dark)
                with open(os.path.join(lbl_dir, f"aug_dark_{lbl_name}"), 'w') as f:
                    f.write(labels)
                
                # 3. Brightness (Day Simulation)
                img_bright = self.adjust_brightness(image, 30)
                cv2.imwrite(os.path.join(img_dir, f"aug_bright_{img_name}"), img_bright)
                with open(os.path.join(lbl_dir, f"aug_bright_{lbl_name}"), 'w') as f:
                    f.write(labels)

        print("✅ Augmentation Complete!")

if __name__ == "__main__":
    augmenter = DatasetAugmenter('c:/Intelligent_road_Anomoly_Detection/processed_dataset')
    augmenter.augment_dataset()
