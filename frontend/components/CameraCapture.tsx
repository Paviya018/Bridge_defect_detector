"use client";

import React, { useRef, useState, useCallback, useEffect } from "react";
import { Camera, Upload, RefreshCw, MapPin, Settings2 } from "lucide-react";

interface CameraCaptureProps {
  onCapture: (file: File, metadata?: { location?: { lat: number; lng: number }, timestamp: string, device: string }) => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreamActive, setIsStreamActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  // Get available video devices
  const getDevices = useCallback(async () => {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = allDevices.filter(device => device.kind === 'videoinput');
      setDevices(videoDevices);
      if (videoDevices.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(videoDevices[0].deviceId);
      }
    } catch (err) {
      console.error("Error enumerating devices:", err);
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    getDevices();
    // Request location early
    if ("geolocation" in navigator) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setIsLocating(false);
        },
        (err) => {
          console.error("Geolocation error:", err);
          setIsLocating(false);
        }
      );
    }
  }, [getDevices]);

  const startCamera = async () => {
    try {
      const constraints: MediaStreamConstraints = {
        video: selectedDeviceId
          ? { deviceId: { exact: selectedDeviceId } }
          : { facingMode: "environment" }
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreamActive(true);
        setError(null);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Could not access camera. Try selecting a different device or uploading an image.");
    }
  };

  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setIsStreamActive(false);
    }
  }, []);

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
            const deviceLabel = devices.find(d => d.deviceId === selectedDeviceId)?.label || "Default Camera";
            onCapture(file, {
              location: location || undefined,
              timestamp: new Date().toISOString(),
              device: deviceLabel
            });
            stopCamera();
          }
        }, "image/jpeg");
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onCapture(e.target.files[0], {
        location: location || undefined,
        timestamp: new Date().toISOString(),
        device: "File Upload"
      });
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 bg-white/20 dark:bg-gray-800/30 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/20">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-black text-gray-900 dark:text-white">
          Structural <span className="text-blue-600">Scan</span>
        </h3>
        {location && (
          <div className="flex items-center gap-1 text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full border border-blue-200 dark:border-blue-800">
            <MapPin className="w-3 h-3" />
            <span>{location.lat.toFixed(4)}, {location.lng.toFixed(4)}</span>
          </div>
        )}
      </div>

      <div className="relative aspect-video bg-black/80 rounded-2xl overflow-hidden mb-6 border-2 border-white/10 shadow-inner group">
        {!isStreamActive ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 space-y-4">
            <div className="p-4 bg-white/5 rounded-full backdrop-blur-sm border border-white/10">
              <Camera className="w-12 h-12" />
            </div>
            <p className="font-medium">Camera standby</p>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="space-y-4">
        {devices.length > 1 && !isStreamActive && (
          <div className="flex items-center gap-2 mb-4 bg-gray-100 dark:bg-gray-700/50 p-2 rounded-xl border border-gray-200 dark:border-gray-600">
            <Settings2 className="w-4 h-4 text-gray-500" />
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="bg-transparent text-sm text-gray-700 dark:text-gray-200 outline-none w-full"
            >
              {devices.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Camera ${device.deviceId.slice(0, 5)}`}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          {!isStreamActive ? (
            <button
              onClick={startCamera}
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-4 rounded-2xl transition-all shadow-lg active:scale-95 font-bold"
            >
              <Camera className="w-5 h-5" />
              Open Cam
            </button>
          ) : (
            <button
              onClick={captureImage}
              className="flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white py-3.5 px-4 rounded-2xl transition-all shadow-lg active:scale-95 font-bold animate-pulse-slow"
            >
              <div className="w-3 h-3 rounded-full bg-white ring-4 ring-white/20"></div>
              Capture
            </button>
          )}

          <label className="flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white py-3.5 px-4 rounded-2xl transition-all shadow-lg cursor-pointer active:scale-95 font-bold">
            <Upload className="w-5 h-5" />
            Import
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />
          </label>
        </div>

        {isStreamActive && (
          <button
            onClick={stopCamera}
            className="w-full flex items-center justify-center gap-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors text-sm py-2"
          >
            <RefreshCw className="w-4 h-4" /> Switch / Stop
          </button>
        )}
      </div>
    </div>
  );
};

export default CameraCapture;
