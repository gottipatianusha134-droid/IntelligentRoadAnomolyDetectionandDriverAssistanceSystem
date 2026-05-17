"""
Resume training from the last saved checkpoint.
Run this if training was interrupted (laptop closed, power off, Ctrl+C, etc.)
"""
from ultralytics import YOLO
import psutil, os, sys, time

LAST_PT = 'c:/Intelligent_road_Anomoly_Detection/ml-model/train_results/road_anomaly_model/weights/last.pt'

def protect_laptop():
    try:
        p = psutil.Process(os.getpid())
        p.nice(psutil.IDLE_PRIORITY_CLASS)
        print("✅ Laptop Protection: IDLE priority set.")
    except:
        pass

def thermal_watchdog():
    cpu = psutil.cpu_percent(interval=1)
    ram = psutil.virtual_memory().percent
    if cpu > 90 or ram > 92:
        print(f"\n🌡️  Thermal pause — CPU={cpu:.0f}% RAM={ram:.0f}% — cooling 15s...")
        time.sleep(15)

class ThermalCallback:
    def on_train_epoch_end(self, trainer):
        thermal_watchdog()
        time.sleep(3)
        cpu = psutil.cpu_percent(interval=1)
        ram = psutil.virtual_memory().percent
        print(f"  [Epoch {trainer.epoch+1}] CPU: {cpu:.0f}% | RAM: {ram:.0f}%")

if __name__ == "__main__":
    if not os.path.exists(LAST_PT):
        print("❌ No checkpoint found at:", LAST_PT)
        print("   Run train.py instead to start fresh.")
        sys.exit(1)

    protect_laptop()
    print(f"\n✅ Resuming from last checkpoint: {LAST_PT}")
    print("   Training will continue from where it stopped.\n")

    model = YOLO(LAST_PT)
    model.add_callback('on_train_epoch_end', ThermalCallback().on_train_epoch_end)

    model.train(resume=True)

    print("\n✅ Training Complete! Weights saved.")
