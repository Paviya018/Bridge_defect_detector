"use client";

import React, { useState, useEffect } from "react";
import CameraCapture from "@/components/CameraCapture";
import ResultsDashboard from "@/components/ResultsDashboard";
import { Loader2, ScanLine, History, User, Settings, ShieldCheck, Zap } from "lucide-react";

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("scan");
  const [showSplash, setShowSplash] = useState(true);
  const [backendUrl, setBackendUrl] = useState("http://172.18.14.108:8000");
  const [showSettings, setShowSettings] = useState(false);


  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  const handleCapture = async (file: File, captureMetadata?: any) => {
    setLoading(true);
    setMetadata(captureMetadata);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${backendUrl}/predict`, {
        method: "POST",
        body: formData,
      });



      if (!response.ok) throw new Error("Prediction failed");

      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error(error);
      alert("Error analyzing image. Ensure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setMetadata(null);
    setActiveTab("scan");
  };

  if (showSplash) {
    return (
      <div className="fixed inset-0 bg-[#2563eb] z-[100] flex flex-col items-center justify-center text-white p-6 text-center">
        <div className="relative animate-bounce">
          <ShieldCheck className="w-24 h-24 mb-4" />
          <Zap className="absolute -top-2 -right-2 w-8 h-8 text-yellow-400 animate-pulse" />
        </div>
        <h1 className="text-4xl font-black tracking-tighter mb-2">BridgeGuard AI</h1>
        <p className="opacity-60 text-sm font-bold tracking-[0.3em] uppercase">Structural Intelligence Terminal</p>
        <div className="absolute bottom-20 w-32 h-1 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-white/60 animate-[loading_1.5s_ease-in-out_infinite] rounded-full" style={{ width: '40%' }}></div>
        </div>
        <style jsx>{`
          @keyframes loading {
            0% { transform: translateX(-150%); }
            100% { transform: translateX(250%); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] dark:bg-[#060b14] text-[#1e293b] dark:text-white pb-24 selection:bg-blue-500 selection:text-white">
      {/* App Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white/80 dark:bg-[#060b14]/80 backdrop-blur-xl z-[60] flex items-center justify-between px-6 border-b border-gray-100 dark:border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#2563eb] rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="font-black tracking-tighter text-xl">BridgeGuard</span>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-all active:scale-95"
        >
          <Settings className={`w-5 h-5 transition-opacity ${showSettings ? "opacity-100 text-blue-500" : "opacity-40 hover:opacity-100"}`} />
        </button>
      </header>

      {/* Backend Settings UI */}
      {showSettings && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-6 animate-in fade-in zoom-in-95 duration-200">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowSettings(false)} />
          <div className="bg-white dark:bg-[#0a1120] w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl relative z-10 border border-gray-100 dark:border-white/5">
            <h3 className="text-xl font-black tracking-tighter mb-4">Backend Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2 block">API Endpoint URL</label>
                <input
                  type="text"
                  value={backendUrl}
                  onChange={(e) => setBackendUrl(e.target.value)}
                  placeholder="http://172.18.14.108:8000"
                  className="w-full bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setBackendUrl("http://10.0.2.2:8000")}
                  className="px-3 py-2 bg-blue-500/10 text-blue-500 rounded-xl text-[10px] font-black uppercase tracking-tighter hover:bg-blue-500/20 transition-colors"
                >
                  Set Emulator
                </button>
                <button
                  onClick={() => setBackendUrl("http://172.18.14.108:8000")}
                  className="px-3 py-2 bg-gray-100 dark:bg-white/5 rounded-xl text-[10px] font-black uppercase tracking-tighter hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
                >
                  Set Default
                </button>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="w-full py-4 bg-[#2563eb] text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-blue-500/30 active:scale-95 transition-all mt-4"
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}


      <div className="pt-20 px-4 max-w-xl mx-auto min-h-screen">
        {activeTab === "scan" && (
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 ease-out">
            {!result ? (
              <div className="space-y-6">
                {!loading && (
                  <div className="bg-gradient-to-br from-[#2563eb] to-[#1e40af] p-8 rounded-[2rem] text-white shadow-2xl relative overflow-hidden ring-1 ring-white/10">
                    <Zap className="absolute -bottom-4 -right-4 w-32 h-32 opacity-10 rotate-12" />
                    <div className="relative z-10">
                      <h2 className="text-3xl font-black mb-1 tracking-tight">Terminal Status: Online</h2>
                      <p className="text-[10px] opacity-70 font-black uppercase tracking-[0.2em] mb-8">AI Core version 4.0.2 Ready</p>
                      <div className="flex flex-wrap gap-3">
                        <span className="px-3 py-1.5 bg-white/10 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5"><ShieldCheck className="w-3 h-3" /> Secure Link</span>
                        <span className="px-3 py-1.5 bg-white/10 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5"><Zap className="w-3 h-3" /> RT-Inference</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="relative">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-[#0a1120] rounded-[3rem] shadow-2xl border border-gray-100 dark:border-white/5">
                      <div className="relative mb-8">
                        <Loader2 className="w-20 h-20 text-[#2563eb] animate-spin stroke-[2px]" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <ShieldCheck className="w-8 h-8 text-[#2563eb] opacity-30 animate-pulse" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black tracking-tighter text-center">NEURAL ANALYSIS</h3>
                      <p className="text-[10px] text-gray-400 dark:text-blue-400/50 uppercase font-black tracking-[0.3em] mt-2 animate-pulse">Scanning Visual Matrices</p>
                    </div>
                  ) : (
                    <div className="rounded-[3rem] overflow-hidden shadow-2xl ring-1 ring-gray-200 dark:ring-white/5 transition-transform active:scale-[0.99]">
                      <CameraCapture onCapture={handleCapture} />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="animate-in zoom-in-95 fade-in duration-500 pb-12">
                <ResultsDashboard result={result} metadata={metadata} onReset={reset} />
              </div>
            )}
          </div>
        )}

        {activeTab === "records" && (
          <div className="flex flex-col items-center justify-center h-[70vh] text-center space-y-6 animate-in fade-in slide-in-from-bottom-8">
            <div className="w-24 h-24 bg-gray-50 dark:bg-white/5 rounded-[2rem] flex items-center justify-center rotate-6 shadow-inner ring-1 ring-gray-100 dark:ring-white/5">
              <History className="w-10 h-10 opacity-10" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black opacity-30 uppercase tracking-tighter">Empty Archive</h3>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-40 max-w-[200px] leading-relaxed">System logs will populate here upon capture finalization.</p>
            </div>
          </div>
        )}

        {activeTab === "profile" && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div className="flex items-center gap-5 p-8 bg-white dark:bg-[#0a1120] rounded-[2.5rem] border border-gray-100 dark:border-white/5 shadow-xl relative overflow-hidden group">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500/5 rounded-full blur-[40px] group-hover:bg-blue-500/10 transition-colors" />
              <div className="w-20 h-20 bg-[#2563eb] rounded-[1.5rem] flex items-center justify-center text-white shadow-xl shadow-blue-500/40 rotate-1 flex-shrink-0">
                <User className="w-10 h-10" />
              </div>
              <div>
                <h4 className="font-black text-2xl tracking-tighter">Inspector Alpha</h4>
                <p className="text-[10px] opacity-40 uppercase font-black tracking-[0.2em] mt-1 text-blue-500">Unit ID: BG-90210</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-6 bg-white dark:bg-[#0a1120] rounded-[2rem] border border-gray-100 dark:border-white/5 shadow-lg">
                <p className="text-[10px] font-black opacity-40 uppercase tracking-widest mb-1">Lifetime Scans</p>
                <p className="text-3xl font-black tracking-tighter">1,240</p>
              </div>
              <div className="p-6 bg-white dark:bg-[#0a1120] rounded-[2rem] border border-gray-100 dark:border-white/5 shadow-lg">
                <p className="text-[10px] font-black opacity-40 uppercase tracking-widest mb-1">Critical Alerts</p>
                <p className="text-3xl font-black text-red-500 tracking-tighter">14</p>
              </div>
            </div>

            <div className="p-8 bg-white dark:bg-[#0a1120] rounded-[2.5rem] border border-gray-100 dark:border-white/5 shadow-lg space-y-4">
              <h5 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30">System Credentials</h5>
              <div className="space-y-3">
                {['Node-82 Certification', 'YOLOv8 Master License', 'Structural Audit L3'].map((tag, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-2xl">
                    <span className="text-xs font-bold opacity-80">{tag}</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-6 left-6 right-6 h-20 bg-white/90 dark:bg-[#0a1120]/90 backdrop-blur-2xl border border-gray-200 dark:border-white/10 rounded-[2.5rem] shadow-2xl flex items-center justify-around px-8 z-[60] transition-all">
        <button
          onClick={() => setActiveTab("scan")}
          className={`flex flex-col items-center gap-1 group transition-all duration-300 ${activeTab === "scan" ? "text-[#2563eb] -translate-y-1" : "text-gray-400 opacity-60 hover:opacity-100"}`}
        >
          <ScanLine className={`w-7 h-7 transition-all ${activeTab === "scan" ? "stroke-[3px]" : "stroke-[2px]"}`} />
          <span className={`text-[9px] font-black uppercase tracking-widest transition-opacity ${activeTab === "scan" ? "opacity-100" : "opacity-0 group-hover:opacity-40"}`}>Scan</span>
        </button>
        <button
          onClick={() => setActiveTab("records")}
          className={`flex flex-col items-center gap-1 group transition-all duration-300 ${activeTab === "records" ? "text-[#2563eb] -translate-y-1" : "text-gray-400 opacity-60 hover:opacity-100"}`}
        >
          <History className={`w-7 h-7 transition-all ${activeTab === "records" ? "stroke-[3px]" : "stroke-[2px]"}`} />
          <span className={`text-[9px] font-black uppercase tracking-widest transition-opacity ${activeTab === "records" ? "opacity-100" : "opacity-0 group-hover:opacity-40"}`}>Logs</span>
        </button>
        <button
          onClick={() => setActiveTab("profile")}
          className={`flex flex-col items-center gap-1 group transition-all duration-300 ${activeTab === "profile" ? "text-[#2563eb] -translate-y-1" : "text-gray-400 opacity-60 hover:opacity-100"}`}
        >
          <User className={`w-7 h-7 transition-all ${activeTab === "profile" ? "stroke-[3px]" : "stroke-[2px]"}`} />
          <span className={`text-[9px] font-black uppercase tracking-widest transition-opacity ${activeTab === "profile" ? "opacity-100" : "opacity-0 group-hover:opacity-40"}`}>User</span>
        </button>
      </nav>
    </main>
  );
}
