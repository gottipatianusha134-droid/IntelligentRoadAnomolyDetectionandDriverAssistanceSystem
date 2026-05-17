import os
from ultralytics import YOLO
import psutil
import time
import sys

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATASET_YAML = os.path.join(PROJECT_ROOT, 'processed_subset', 'dataset.yaml')
TRAIN_PROJECT = os.path.join(PROJECT_ROOT, 'ml-model', 'train_results')

# ====================================================
# LAPTOP PROTECTION MODULE
# Sets this process to the lowest possible CPU priority
# so your laptop stays responsive during training
# ====================================================
def protect_laptop():
    try:
        p = psutil.Process(os.getpid())
        # Set to IDLE priority - Windows will only use leftover CPU cycles
        p.nice(psutil.IDLE_PRIORITY_CLASS)
        print("✅ Laptop Protection: Process set to IDLE priority.")
        print("   Your laptop remains fully usable during training.")
    except Exception as e:
        print(f"⚠️  Could not set process priority: {e}")

def check_hardware_safety():
    print("\n--- Hardware Safety Guard ---")
    mem = psutil.virtual_memory()
    cpu_usage = psutil.cpu_percent(interval=2)
    disk = psutil.disk_usage(os.path.splitdrive(PROJECT_ROOT)[0] + os.sep)

    ram_gb = mem.available / (1024**3)
    storage_gb = disk.free / (1024**3)
    ram_percent = mem.percent

    print(f"  CPU Usage   : {cpu_usage:.1f}%")
    print(f"  Free RAM    : {ram_gb:.2f} GB  ({ram_percent:.0f}% used)")
    print(f"  Free Storage: {storage_gb:.2f} GB")

    if ram_gb < 0.5:
        print("CRITICAL: Less than 500MB RAM. Aborting to protect system.")
        return False, 1

    # Use batch=2 to use less RAM and be gentler on the system
    batch = 2
    print(f"  Batch Size  : {batch} (laptop-safe mode)\n")
    return True, batch


def thermal_watchdog():
    """Pause training if CPU is overloaded to prevent overheating."""
    cpu = psutil.cpu_percent(interval=1)
    ram = psutil.virtual_memory().percent
    if cpu > 90 or ram > 92:
        print(f"\n🌡️  THERMAL GUARD: CPU={cpu:.0f}% RAM={ram:.0f}% — Cooling pause (15s)...")
        time.sleep(15)


class ThermalCallback:
    """YOLO callback to throttle after every epoch."""
    def on_train_epoch_end(self, trainer):
        thermal_watchdog()
        # Brief pause between epochs to allow cooling
        time.sleep(3)
        mem = psutil.virtual_memory()
        cpu = psutil.cpu_percent(interval=1)
        epoch = trainer.epoch + 1
        print(f"  [Epoch {epoch}] System Status — CPU: {cpu:.0f}% | RAM: {mem.percent:.0f}%")


def train_model():
    print("\n" + "="*50)
    print("  RoadGuard AI — Safe Training Mode")
    print("="*50 + "\n")

    protect_laptop()

    safe, batch_size = check_hardware_safety()
    if not safe:
        print("Training aborted for system safety.")
        sys.exit(1)

    device = 'cpu'
    print(f"Device: {device.upper()} (CPU-only, laptop safe)")

    model = YOLO('yolov8n.pt')

    # Register thermal protection callback
    model.add_callback('on_train_epoch_end', ThermalCallback().on_train_epoch_end)

    try:
        model.train(
            data=DATASET_YAML,
            epochs=50,
            imgsz=640,
            batch=batch_size,
            device=device,
            project=TRAIN_PROJECT,
            name='road_anomaly_model',
            exist_ok=True,
            amp=True,
            patience=15,
            save=True,
            workers=1,          # Only 1 worker to reduce CPU contention
            lr0=0.01,
            lrf=0.001,
            hsv_h=0.015,
            hsv_s=0.7,
            hsv_v=0.4,
            flipud=0.5,
            fliplr=0.5,
        )
        print("\n✅ Training Complete! Weights saved to train_results/road_anomaly_model/weights/best.pt")
    except KeyboardInterrupt:
        print("\n⚠️  Training manually stopped. Last checkpoint saved as last.pt")
    except Exception as e:
        print(f"\n❌ Training error: {e}")


if __name__ == "__main__":
    if not os.path.exists(DATASET_YAML):
        print(f"Error: Dataset not found at {DATASET_YAML}")
    else:
        train_model()
