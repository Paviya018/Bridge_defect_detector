"use client";

import React, { useMemo, useState, useRef, useEffect, useCallback } from "react";
import { AlertTriangle, CheckCircle, BarChart3, Ruler, FileDown, MapPin, Calendar, Camera, RotateCcw, Info, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import jsPDF from "jspdf";
import { toCanvas } from "html-to-image";

interface Detection {
    class: string;
    confidence: number;
    box: number[];
}

interface AnalysisResult {
    annotated_image: string;
    detections: Detection[];
    damage_found: boolean;
}

interface LifespanData {
    score: number;
    years: number;
    status: string;
    color: string;
}

interface ResultsDashboardProps {
    result: AnalysisResult;
    metadata?: {
        location?: { lat: number; lng: number };
        timestamp: string;
        device: string;
    };
    onReset: () => void;
}

const DEFECT_INFO: Record<string, { description: string, action: string }> = {
    "crack": {
        description: "Linear fractures in the concrete surface, potentially indicating structural stress or thermal expansion issues.",
        action: "Monitor for width expansion. Inject epoxy if crack exceeds 0.3mm."
    },
    "spalling": {
        description: "Surface chipping or breaking of concrete, often caused by corrosion of internal reinforcement steel.",
        action: "Remove loose concrete, clean reinforcement, and apply high-strength repair mortar."
    },
    "rust": {
        description: "Oxidation on exposed steel components or staining on concrete, indicating moisture ingress.",
        action: "Abrasive cleaning and application of anti-corrosive coatings."
    },
    "efflorescence": {
        description: "White crystalline deposits caused by water leaching through concrete.",
        action: "Identify source of water seepage and seal surface."
    }
};

const ResultsDashboard: React.FC<ResultsDashboardProps> = ({ result, metadata, onReset }) => {
    const [tapePoints, setTapePoints] = useState<{ x: number, y: number }[]>([]);
    const [measurement, setMeasurement] = useState<number | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const reportRef = useRef<HTMLDivElement>(null);

    const severity = useMemo(() => {
        if (!result.damage_found) return "Safe";
        const count = result.detections.length;
        if (count > 5) return "Critical";
        if (count > 2) return "Moderate";
        return "Low";
    }, [result]);

    const severityColor = {
        Safe: "bg-[#10b981]",
        Low: "bg-[#f59e0b]",
        Moderate: "bg-[#f97316]",
        Critical: "bg-[#ef4444]",
    }[severity];

    const chartData = useMemo(() => {
        const counts: Record<string, number> = {};
        result.detections.forEach((d) => {
            counts[d.class] = (counts[d.class] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [result]);

    const lifespan = useMemo((): LifespanData => {
        if (!result.damage_found) return { score: 100, years: 50, status: "Optimal", color: "#10b981" };

        let penalty = 0;
        result.detections.forEach(d => {
            const type = d.class.toLowerCase();
            if (type === "crack") penalty += 5;
            else if (type === "spalling" || type === "rust") penalty += 12;
            else penalty += 3;
        });

        const score = Math.max(15, 100 - penalty);
        const years = Math.max(5, Math.floor(50 * (score / 100)));

        let status = "Good";
        let color = "#10b981";
        if (score < 50) { status = "Critical"; color = "#ef4444"; }
        else if (score < 75) { status = "Fair"; color = "#f97316"; }
        else if (score < 90) { status = "Caution"; color = "#f59e0b"; }

        return { score, years, status, color };
    }, [result]);

    // AR Measurement Logic
    const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;

        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (tapePoints.length >= 2) {
            setTapePoints([{ x, y }]);
            setMeasurement(null);
        } else {
            const newPoints = [...tapePoints, { x, y }];
            setTapePoints(newPoints);

            if (newPoints.length === 2) {
                const dist = Math.sqrt(
                    Math.pow(newPoints[1].x - newPoints[0].x, 2) +
                    Math.pow(newPoints[1].y - newPoints[0].y, 2)
                );
                // Simple pixel to cm estimation (assuming 100px = 10cm for demo)
                setMeasurement(dist / 10);
            }
        }
    };

    const drawTape = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (tapePoints.length > 0) {
            ctx.strokeStyle = "#3B82F6";
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 5]);

            ctx.beginPath();
            ctx.arc(tapePoints[0].x, tapePoints[0].y, 6, 0, Math.PI * 2);
            ctx.fillStyle = "#3B82F6";
            ctx.fill();

            if (tapePoints.length === 2) {
                ctx.moveTo(tapePoints[0].x, tapePoints[0].y);
                ctx.lineTo(tapePoints[1].x, tapePoints[1].y);
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(tapePoints[1].x, tapePoints[1].y, 6, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }, [tapePoints]);

    useEffect(() => {
        drawTape();
    }, [drawTape]);

    const generatePDF = async () => {
        if (!reportRef.current) return;
        setIsExporting(true);

        try {
            // Wait for any final renders or image loads
            await new Promise(resolve => setTimeout(resolve, 800));

            const canvas = await toCanvas(reportRef.current, {
                pixelRatio: 1.5,
                backgroundColor: "#ffffff",
                skipFonts: true, // Speeds up generation
                style: {
                    transform: 'scale(1)',
                    transformOrigin: 'top left'
                }
            });

            const imgData = canvas.toDataURL("image/jpeg", 0.95);
            const pdf = new jsPDF({
                orientation: "p",
                unit: "mm",
                format: "a4",
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const imgProps = pdf.getImageProperties(imgData);
            const ratio = imgProps.width / imgProps.height;
            const finalWidth = pdfWidth;
            const finalHeight = pdfWidth / ratio;

            pdf.addImage(imgData, "JPEG", 0, 0, finalWidth, finalHeight);
            pdf.save(`Bridge_Inspection_Report_${new Date().toISOString().split('T')[0]}.pdf`);
        } catch (error) {
            console.error("PDF Generation failed:", error);
            if (error instanceof Error) {
                alert(`Failed to generate report: ${error.message}. Try disabling extensions or using a different browser.`);
            } else {
                alert("Failed to generate report. Modern CSS (LAB/OKLCH) can sometimes cause issues. We are working on a fix.");
            }
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="w-full max-w-5xl mx-auto space-y-6">
            <div ref={reportRef} className="p-10 bg-white rounded-[2.5rem] shadow-2xl border border-[#f3f4f6]">
                {/* PDF Header */}
                <div className="flex justify-between items-center mb-10 border-b-2 border-[#e5e7eb] pb-8">
                    <div className="space-y-2">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-[#2563eb] rounded-xl flex items-center justify-center text-white shadow-lg">
                                <BarChart3 className="w-7 h-7" />
                            </div>
                            <h2 className="text-4xl font-black text-[#111827] tracking-tight">
                                BridgeGuard <span className="text-[#2563eb]">AI</span>
                            </h2>
                        </div>
                        <p className="text-sm font-bold text-[#9ca3af] uppercase tracking-widest">Structural Health Report</p>
                    </div>
                    <div className="text-right space-y-2">
                        <div className={`inline-block px-6 py-2 rounded-2xl text-white font-black shadow-lg ${severityColor} transform rotate-3`}>
                            {severity} RISK
                        </div>
                        <div className="text-[10px] font-black text-[#9ca3af] space-y-1">
                            <p className="flex items-center justify-end gap-1.5"><Calendar className="w-3 h-3" /> {metadata?.timestamp ? new Date(metadata.timestamp).toLocaleString() : new Date().toLocaleString()}</p>
                            <p className="flex items-center justify-end gap-1.5"><Camera className="w-3 h-3" /> {metadata?.device || "Standard Input"}</p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-7 space-y-8">
                        {/* Annotated Visual */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-black text-[#1f2937] flex items-center gap-2 uppercase tracking-tighter">
                                <Info className="w-5 h-5 text-[#2563eb]" /> Visual Evidence
                            </h3>
                            <div className="relative rounded-3xl overflow-hidden bg-black aspect-[4/3] shadow-2xl ring-8 ring-[#f9fafb]">
                                <img
                                    src={result.annotated_image}
                                    alt="Analyzed Bridge"
                                    className="w-full h-full object-contain"
                                />
                                <canvas
                                    ref={canvasRef}
                                    onClick={handleCanvasClick}
                                    width={800}
                                    height={600}
                                    className="absolute inset-0 w-full h-full cursor-crosshair z-10"
                                />
                                {!result.damage_found && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-[#00000066]">
                                        <div className="bg-white p-8 rounded-3xl flex flex-col items-center gap-2 shadow-2xl scale-110">
                                            <CheckCircle className="text-[#10b981] w-16 h-16" />
                                            <span className="text-3xl font-black text-[#111827]">NO DEFECTS</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center justify-between p-4 bg-[#eff6ff] rounded-2xl border border-[#dbeafe]">
                                <div className="space-y-1">
                                    <p className="text-xs font-black text-[#1e3a8a] uppercase tracking-wider flex items-center gap-2">
                                        <Ruler className="w-4 h-4" /> Tap Dimensioning
                                    </p>
                                    <p className="text-[10px] text-[#2563eb] font-medium">Click two points to measure defect size</p>
                                </div>
                                {measurement && (
                                    <div className="text-2xl font-black text-[#2563eb]">
                                        {measurement.toFixed(2)}<span className="text-sm ml-1">cm</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Defect Explanations */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-black text-[#1f2937] flex items-center gap-2 uppercase tracking-tighter">
                                <AlertTriangle className="w-5 h-5 text-[#f97316]" /> Detailed Observations
                            </h3>
                            <div className="grid gap-4">
                                {result.detections.length > 0 ? (
                                    Array.from(new Set(result.detections.map(d => d.class.toLowerCase()))).map((type, i) => (
                                        <div key={i} className="p-5 bg-white rounded-2xl border border-[#f3f4f6] shadow-sm space-y-2">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2 h-2 rounded-full bg-[#2563eb]"></div>
                                                <p className="font-black text-[#111827] uppercase text-sm tracking-wide">{type}</p>
                                            </div>
                                            <p className="text-xs text-[#4b5563] leading-relaxed">
                                                {DEFECT_INFO[type]?.description || "General structural defect requiring visual inspection."}
                                            </p>
                                            <div className="pt-2">
                                                <p className="text-[10px] font-black text-[#2563eb] uppercase tracking-widest">Recommended Action:</p>
                                                <p className="text-xs text-[#1f2937] font-medium">
                                                    {DEFECT_INFO[type]?.action || "Further engineering assessment required."}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-8 text-center bg-[#f9fafb] rounded-3xl border-2 border-dashed border-[#e5e7eb]">
                                        <p className="text-[#9ca3af] font-bold uppercase text-xs tracking-widest">No detailed observations recorded</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-5 space-y-8">
                        {/* Lifespan & Health Dashboard */}
                        <div className="bg-[#111827] p-8 rounded-[2rem] text-white shadow-2xl relative overflow-hidden border-4 border-[#1f2937]">
                            <div className="relative z-10 space-y-8">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <h4 className="font-black uppercase tracking-widest text-xs text-blue-400">Structural Health Index</h4>
                                        <p className="text-3xl font-black">{lifespan.score}<span className="text-sm opacity-50 ml-1">/100</span></p>
                                    </div>
                                    <div className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter`} style={{ backgroundColor: lifespan.color }}>
                                        {lifespan.status}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-4">
                                        <div className="flex-1 h-3 bg-gray-800 rounded-full overflow-hidden">
                                            <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${lifespan.score}%`, backgroundColor: lifespan.color }}></div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-black opacity-40 uppercase">Est. Lifespan</p>
                                            <p className="text-xl font-black text-white">{lifespan.years} <span className="text-[10px]">Years</span></p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-black opacity-40 uppercase">Ref. Standard</p>
                                            <p className="text-xl font-black text-white">IRC:SP-35</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                                    <p className="text-[10px] font-bold text-blue-400 uppercase mb-1">AI Prognosis</p>
                                    <p className="text-[11px] leading-snug opacity-80">
                                        {lifespan.score > 80
                                            ? "Structure shows nominal wear. Continue routine bi-annual inspections."
                                            : lifespan.score > 60
                                                ? "Progression of surface defects detected. Maintenance recommended within 12 months."
                                                : "Significant structural degradation. Immediate engineering audit required to prevent further loss of service life."}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Summary Chart */}
                        <div className="bg-[#f9fafb] p-8 rounded-[2rem] border border-[#f3f4f6] shadow-inner">
                            <h3 className="text-lg font-black mb-8 text-[#111827] flex items-center gap-2 uppercase tracking-tighter">
                                <BarChart3 className="w-5 h-5 text-[#6366f1]" /> Damage Histogram
                            </h3>
                            <div className="h-48 w-full mb-8">
                                {chartData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={chartData}>
                                            <XAxis dataKey="name" hide />
                                            <YAxis hide />
                                            <Tooltip cursor={false} contentStyle={{ borderRadius: '20px', border: 'none', fontWeight: '900', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }} />
                                            <Bar dataKey="value" radius={[12, 12, 12, 12]} barSize={45}>
                                                {chartData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={["#3b82f6", "#6366f1", "#ef4444"][index % 3]} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center text-[#d1d5db]">
                                        <CheckCircle className="w-12 h-12 mb-2 opacity-30" />
                                        <span className="text-xs font-black uppercase tracking-widest">Structural Integrity Optimal</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Geolocation Section */}
                        <div className="bg-[#2563eb] p-8 rounded-[2rem] text-white shadow-2xl relative overflow-hidden">
                            <MapPin className="absolute -bottom-6 -right-6 w-32 h-32 text-white/5 rotate-12" />
                            <div className="relative z-10 space-y-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-[#ffffff1a] rounded-xl flex items-center justify-center">
                                        <MapPin className="w-5 h-5" />
                                    </div>
                                    <h4 className="font-black uppercase tracking-widest text-sm">Site Location</h4>
                                </div>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-end border-b border-[#ffffff33] pb-3">
                                        <span className="text-[10px] font-black opacity-60">LATITUDE</span>
                                        <span className="text-lg font-black">{metadata?.location?.lat.toFixed(6) || "N/A"}</span>
                                    </div>
                                    <div className="flex justify-between items-end border-b border-[#ffffff33] pb-3">
                                        <span className="text-[10px] font-black opacity-60">LONGITUDE</span>
                                        <span className="text-lg font-black">{metadata?.location?.lng.toFixed(6) || "N/A"}</span>
                                    </div>
                                    <div className="text-[10px] font-medium opacity-70 italic text-center w-full block">
                                        GPS Tagged via Mobile Terminal
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-12 pt-8 border-t border-[#e5e7eb] text-center">
                    <p className="text-[10px] font-black text-[#9ca3af] uppercase tracking-[0.3em]">
                        Automated AI Bridge Inspection System • SafeBridge Technologies
                    </p>
                </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-20">
                <button
                    onClick={onReset}
                    className="group flex items-center justify-center gap-3 py-6 bg-white dark:bg-gray-800 text-gray-900 dark:text-white font-black rounded-[2rem] hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-xl active:scale-95 border-2 border-transparent hover:border-gray-200 dark:hover:border-gray-700"
                >
                    <RotateCcw className="w-6 h-6 group-hover:rotate-[-120deg] transition-transform duration-500" />
                    NEW INSPECTION
                </button>
                <button
                    onClick={generatePDF}
                    disabled={isExporting}
                    className="group flex items-center justify-center gap-3 py-6 bg-[#2563eb] text-white font-black rounded-[2rem] hover:bg-[#1d4ed8] transition-all shadow-xl active:scale-95 shadow-blue-200 dark:shadow-none disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {isExporting ? (
                        <>
                            <Loader2 className="w-6 h-6 animate-spin" />
                            GENERATING...
                        </>
                    ) : (
                        <>
                            <FileDown className="w-6 h-6 group-hover:translate-y-1 transition-transform" />
                            DOWNLOAD REPORT
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default ResultsDashboard;
