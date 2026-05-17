import os
import shutil
import random

def create_subset(source_dir, dest_dir, n_train=800, n_val=150, n_test=50):
    """
    Samples a small, high-quality subset from the main processed dataset.
    """
    print(f"Creating Pro-Demo subset in {dest_dir}...")
    
    # Create directories
    for split in ['train', 'valid', 'test']:
        os.makedirs(os.path.join(dest_dir, split, 'images'), exist_ok=True)
        os.makedirs(os.path.join(dest_dir, split, 'labels'), exist_ok=True)

    # Helper to sample and copy
    def sample_and_copy(split, count):
        img_src = os.path.join(source_dir, split, 'images')
        lbl_src = os.path.join(source_dir, split, 'labels')
        
        if not os.path.exists(img_src):
            print(f"Warning: {img_src} not found. Skipping {split}.")
            return

        all_images = [f for f in os.listdir(img_src) if f.endswith(('.jpg', '.png'))]
        if not all_images:
            print(f"Warning: No images found in {img_src}")
            return

        sampled = random.sample(all_images, min(count, len(all_images)))
        
        for img_name in sampled:
            # Copy Image
            shutil.copy2(os.path.join(img_src, img_name), os.path.join(dest_dir, split, 'images', img_name))
            
            # Copy Label
            lbl_name = img_name.rsplit('.', 1)[0] + '.txt'
            if os.path.exists(os.path.join(lbl_src, lbl_name)):
                shutil.copy2(os.path.join(lbl_src, lbl_name), os.path.join(dest_dir, split, 'labels', lbl_name))

    sample_and_copy('train', n_train)
    sample_and_copy('valid', n_val)
    sample_and_copy('test', n_test)
    
    # Create new YAML
    yaml_content = f"""
path: c:/Intelligent_road_Anomoly_Detection/processed_subset
train: train/images
val: valid/images
test: test/images

names:
  0: pothole
  1: crack
  2: speed_bump
"""
    with open(os.path.join(dest_dir, 'dataset.yaml'), 'w') as f:
        f.write(yaml_content.strip())
    
    print("Subset created successfully!")

if __name__ == "__main__":
    SOURCE = "c:/Intelligent_road_Anomoly_Detection/processed_dataset"
    DEST = "c:/Intelligent_road_Anomoly_Detection/processed_subset"
    create_subset(SOURCE, DEST)
