# train.py

# 1. Completely disable Weights & Biases logging (MUST be at the top)
# This environment variable is the most reliable way to disable W&B.
import os
os.environ["WANDB_MODE"] = "disabled"

from ultralytics import YOLO

# Load a pretrained YOLOv8n model
model = YOLO("yolov8n.pt")
print("YOLO model loaded successfully ✓")

# Define the absolute path to your data.yaml using a raw string for Windows compatibility
DATA_PATH = r"D:\bridge\data.yaml"

# Train the model (commented out since already trained)
# try:
#     results = model.train(
#         data=DATA_PATH,
#         epochs=30,
#         batch=16,
#         imgsz=640,
#         name="bridge_yolo_no_wandb",
#         verbose=True,
#         plots=False,  # Disabled to avoid plotting errors
#         device='cpu'  # Force CPU since no GPU available
#         # Removed the invalid argument: logger=None
#     )

#     print("\n🎉 Training finished with NO W&B involved!")

# Load the best trained model for validation and plotting
try:
    best_model_path = r"runs\detect\bridge_yolo_no_wandb\weights\best.pt"
    best_model = YOLO(best_model_path)
    print("Running validation with plots on best model...")
    val_results = best_model.val(data=DATA_PATH, plots=True, device='cpu')
    print("Validation and plotting completed!")

except FileNotFoundError:
    print(f"\n❌ ERROR: Data file not found at path: {DATA_PATH}")
    print("Please check that the path is correct and the drive (E:) is accessible.")
except Exception as e:
    # Catch any new or unexpected errors
    print(f"\n❌ An error occurred during training: {e}")