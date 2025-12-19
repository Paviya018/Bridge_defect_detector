import os
from ultralytics import YOLO

# Disable W&B explicitly
os.environ["WANDB_MODE"] = "disabled"

# Load your trained model
MODEL_PATH = r"D:\bridge\runs\detect\bridge_yolo_no_wandb\weights\best.pt"
model = YOLO(MODEL_PATH)

print("✅ Trained YOLO model loaded")

# Input image path
IMAGE_PATH = r"D:\bridge\test\images\1804.rf.82bc8427f457db4a7464b2bd93d8ec50.jpg"

# Run prediction
results = model.predict(
    source=IMAGE_PATH,
    conf=0.4,        # confidence threshold
    save=True,       # save annotated image
    show=True        # display output window
)

# Logical check: damage detected or not
if len(results[0].boxes) == 0:
    print("🟢 No damage detected in the image")
else:
    print(f"🔴 Damage detected: {len(results[0].boxes)} object(s) found")

print("📁 Annotated image saved in runs/detect/predict/")
