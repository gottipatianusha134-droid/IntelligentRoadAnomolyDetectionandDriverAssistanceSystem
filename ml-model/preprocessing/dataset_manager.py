import os
import shutil
import random
import cv2
import numpy as np
from tqdm import tqdm
import yaml
import psutil

class DatasetPipeline:
    def __init__(self, raw_data_dir, output_dir, img_size=640):
        self.raw_data_dir = raw_data_dir
        self.output_dir = output_dir
        self.img_size = img_size
        self.classes = ['pothole', 'crack', 'speed_bump']
        
        # Mapping folders to class IDs for remapping
        # Folder keyword -> Target Class ID
        self.class_map_keywords = {
            'pothole': 0,
            'crack': 1,
            'speed': 2,
            'bump': 2
        }

        self.dirs = {
            'train': os.path.join(output_dir, 'train'),
            'valid': os.path.join(output_dir, 'valid'),
            'test': os.path.join(output_dir, 'test')
        }
        
        for d in self.dirs.values():
            os.makedirs(os.path.join(d, 'images'), exist_ok=True)
            os.makedirs(os.path.join(d, 'labels'), exist_ok=True)
            
        os.makedirs(os.path.join(output_dir, 'preprocessing_logs'), exist_ok=True)
        os.makedirs(os.path.join(output_dir, 'removed_duplicates'), exist_ok=True)

    def hardware_safety_check(self):
        mem = psutil.virtual_memory()
        print(f"System Check: {mem.percent}% RAM used. {mem.available / (1024**3):.2f} GB available.")
        if mem.available / (1024**3) < 0.5:
            print("WARNING: Very low RAM. Preprocessing might be slow.")
        return True

    def preprocess_image(self, img_path):
        img = cv2.imread(img_path)
        if img is None: return None
        
        # 1. Resize
        img = cv2.resize(img, (self.img_size, self.img_size))
        
        # 2. Contrast Enhancement (CLAHE) - Excellent for Day/Night normalization
        lab = cv2.cvtColor(img, cv2.COLOR_BGR2Lab)
        l, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
        cl = clahe.apply(l)
        limg = cv2.merge((cl,a,b))
        return cv2.cvtColor(limg, cv2.COLOR_Lab2BGR)

    def remap_labels(self, label_path, folder_name):
        """
        Since each source dataset has its own indexing, we must remap based on folder keywords.
        """
        target_id = -1
        for kw, tid in self.class_map_keywords.items():
            if kw in folder_name.lower():
                target_id = tid
                break
        
        if target_id == -1: return None # Unknown class

        remapped_lines = []
        try:
            with open(label_path, 'r') as f:
                lines = f.readlines()
                for line in lines:
                    parts = line.strip().split()
                    if len(parts) >= 5:
                        # Replace the original class ID (index 0) with our target_id
                        parts[0] = str(target_id)
                        remapped_lines.append(" ".join(parts))
        except:
            return None
            
        return remapped_lines

    def process_all(self):
        self.hardware_safety_check()
        all_files = []
        
        # Scan datasets_raw subfolders
        subfolders = [f.path for f in os.scandir(self.raw_data_dir) if f.is_dir()]
        print(f"Found {len(subfolders)} dataset sources.")

        for folder in subfolders:
            folder_name = os.path.basename(folder)
            print(f"Scanning: {folder_name}")
            
            # Roboflow usually has train/valid/test subfolders
            for split in ['train', 'valid', 'test']:
                img_dir = os.path.join(folder, split, 'images')
                lbl_dir = os.path.join(folder, split, 'labels')
                
                if os.path.exists(img_dir) and os.path.exists(lbl_dir):
                    for file in os.listdir(img_dir):
                        if file.lower().endswith(('.jpg', '.jpeg', '.png')):
                            img_path = os.path.join(img_dir, file)
                            # Find matching label in the labels folder
                            lbl_name = os.path.splitext(file)[0] + '.txt'
                            lbl_path = os.path.join(lbl_dir, lbl_name)
                            
                            if os.path.exists(lbl_path):
                                all_files.append((img_path, lbl_path, folder_name))

        print(f"Total images found: {len(all_files)}")
        random.shuffle(all_files)

        # Split: 70% Train, 20% Valid, 10% Test
        n = len(all_files)
        train_data = all_files[:int(n*0.7)]
        valid_data = all_files[int(n*0.7):int(n*0.9)]
        test_data = all_files[int(n*0.9):]

        splits = {'train': train_data, 'valid': valid_data, 'test': test_data}

        for split, data in splits.items():
            print(f"Processing {split} set...")
            for img_p, lbl_p, f_name in tqdm(data):
                processed_img = self.preprocess_image(img_p)
                if processed_img is None: continue
                
                labels = self.remap_labels(lbl_p, f_name)
                if not labels: continue

                # Save
                fname = f"{f_name}_{os.path.basename(img_p)}"
                cv2.imwrite(os.path.join(self.dirs[split], 'images', fname), processed_img)
                
                with open(os.path.join(self.dirs[split], 'labels', os.path.splitext(fname)[0] + '.txt'), 'w') as f:
                    f.write("\n".join(labels))

        # Generate YAML
        yaml_data = {
            'path': os.path.abspath(self.output_dir),
            'train': 'train/images',
            'val': 'valid/images',
            'test': 'test/images',
            'names': {i: name for i, name in enumerate(self.classes)}
        }
        with open(os.path.join(self.output_dir, 'dataset.yaml'), 'w') as f:
            yaml.dump(yaml_data, f)

        print(f"Pipeline complete. Processed data in {self.output_dir}")

if __name__ == "__main__":
    pipeline = DatasetPipeline(
        raw_data_dir='c:/Intelligent_road_Anomoly_Detection/datasets1',
        output_dir='c:/Intelligent_road_Anomoly_Detection/processed_dataset'
    )
    pipeline.process_all()
