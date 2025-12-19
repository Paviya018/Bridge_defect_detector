from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO
from PIL import Image
import io
import base64
import numpy as np

app = FastAPI(title="Bridge Damage Detection API")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development, allow all
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load Model
MODEL_PATH = r"D:\bridge\runs\detect\bridge_yolo_no_wandb\weights\best.pt"
try:
    model = YOLO(MODEL_PATH)
    print(f"✅ Model loaded from {MODEL_PATH}")
except Exception as e:
    print(f"❌ Error loading model: {e}")
    # In production you might want to exit, but we'll let it run to show health
    model = None

@app.get("/health")
def health_check():
    return {"status": "healthy", "model_loaded": model is not None}

def image_to_base64(img: Image.Image) -> str:
    buffered = io.BytesIO()
    img.save(buffered, format="JPEG")
    return base64.b64encode(buffered.getvalue()).decode("utf-8")

@app.post("/predict")
async def predict_damage(file: UploadFile = File(...)):
    if not model:
        raise HTTPException(status_code=500, detail="Model not loaded")
    
    try:
        # Read image
        contents = await file.read()
        image = Image.open(io.BytesIO(contents))
        
        # Run inference
        results = model.predict(source=image, conf=0.25)
        
        detections = []
        result_image_b64 = ""
        
        if len(results) > 0:
            result = results[0]
            
            # Get annotated image
            # Plot returns a numpy array (BGR), allow PIL conversion
            annotated_array = result.plot() 
            annotated_image = Image.fromarray(annotated_array[..., ::-1]) # BGR to RGB
            result_image_b64 = image_to_base64(annotated_image)
            
            # Process boxes
            for box in result.boxes:
                cls_id = int(box.cls[0])
                class_name = result.names[cls_id]
                conf = float(box.conf[0])
                
                detections.append({
                    "class": class_name,
                    "confidence": round(conf, 2),
                    "box": box.xyxy[0].tolist()
                })
        
        return {
            "annotated_image": f"data:image/jpeg;base64,{result_image_b64}",
            "detections": detections,
            "damage_found": len(detections) > 0
        }
        
    except Exception as e:
        print(f"Error processing image: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
