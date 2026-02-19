
import React, { useState, useRef } from 'react';
import { Camera, Upload, X, ScanLine, Activity, Image as ImageIcon, ChevronRight, CheckCircle2 } from 'lucide-react';
import { farmingApi } from '../services/api';
import { HealthAnalysisResult } from '../types';
import { GlassCard } from './GlassCard';
import { CameraComponent } from './CameraComponent';

interface DoctorVisionModalProps {
  onClose: () => void;
}

type Mode = 'menu' | 'camera' | 'preview' | 'analyzing' | 'result';

export const DoctorVisionModal: React.FC<DoctorVisionModalProps> = ({ onClose }) => {
  const [mode, setMode] = useState<Mode>('menu');
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [result, setResult] = useState<HealthAnalysisResult | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCapture = (imageData: string) => {
    setImageSrc(imageData);
    setMode('preview');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageSrc(reader.result as string);
        setMode('preview');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!imageSrc) return;
    setMode('analyzing');
    try {
      const data = await farmingApi.analyzeCropHealth(imageSrc);
      setResult(data);
      setMode('result');
    } catch (error) {
      console.error("Analysis failed", error);
      // Handle error state appropriately in production
      setMode('menu'); 
    }
  };

  // --- RENDER STEPS ---

  // 1. MENU: Bottom Sheet Selection
  if (mode === 'menu') {
    return (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end animate-in fade-in duration-200">
            <div className="w-full bg-white dark:bg-slate-900 rounded-t-3xl p-6 shadow-2xl animate-in slide-in-from-bottom-10 duration-300">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                            <Activity className="text-emerald-500" /> Doctor Vision
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">AI-powered crop disease diagnosis</p>
                    </div>
                    <button onClick={onClose} className="p-2 bg-slate-100 dark:bg-white/10 rounded-full hover:bg-slate-200 dark:hover:bg-white/20">
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-4 mb-4">
                    <button 
                        onClick={() => setMode('camera')}
                        className="w-full flex items-center gap-4 p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-all group"
                    >
                        <div className="p-3 bg-white dark:bg-emerald-800 rounded-full shadow-sm text-emerald-600 dark:text-emerald-200 group-hover:scale-110 transition-transform">
                            <Camera size={28} />
                        </div>
                        <div className="text-left flex-1">
                            <h3 className="font-bold text-slate-800 dark:text-white text-lg">Scan Crop</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Use camera to detect issues in real-time</p>
                        </div>
                        <ChevronRight className="text-emerald-400" />
                    </button>

                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full flex items-center gap-4 p-5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 transition-all group"
                    >
                        <div className="p-3 bg-white dark:bg-slate-700 rounded-full shadow-sm text-slate-600 dark:text-slate-300 group-hover:scale-110 transition-transform">
                            <Upload size={28} />
                        </div>
                        <div className="text-left flex-1">
                            <h3 className="font-bold text-slate-800 dark:text-white text-lg">Upload from Device</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Select photo from your gallery</p>
                        </div>
                        <ChevronRight className="text-slate-400" />
                    </button>
                    <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
                </div>
            </div>
        </div>
    );
  }

  // 2. CAMERA: Reusable Component
  if (mode === 'camera') {
      return (
        <CameraComponent 
            onCapture={handleCapture} 
            onClose={() => setMode('menu')}
            title="AI Detection Active"
            instructionText="Align affected leaf inside the frame"
        />
      );
  }

  // 3. PREVIEW: Confirm Image
  if (mode === 'preview' && imageSrc) {
      return (
          <div className="absolute inset-0 z-[60] bg-black flex flex-col">
              <div className="flex-1 relative">
                  <img src={imageSrc} alt="Capture" className="w-full h-full object-contain" />
              </div>
              <div className="bg-white dark:bg-slate-900 p-6 pb-10 rounded-t-3xl shadow-2xl space-y-4">
                  <div className="text-center">
                      <h3 className="text-lg font-bold text-slate-800 dark:text-white">Analyze this crop?</h3>
                      <p className="text-sm text-slate-500">Ensure the affected area is clearly visible.</p>
                  </div>
                  <div className="flex gap-4">
                      <button 
                        onClick={() => setMode('camera')} 
                        className="flex-1 py-3.5 rounded-xl font-bold text-slate-600 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors"
                      >
                          Retake
                      </button>
                      <button 
                        onClick={handleAnalyze} 
                        className="flex-1 py-3.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/30 transition-all flex justify-center items-center gap-2"
                      >
                          <ScanLine size={18} /> Diagnose
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  // 4. ANALYZING: Loading State
  if (mode === 'analyzing') {
      return (
          <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center text-white p-6">
              <div className="relative mb-8">
                  <div className="absolute inset-0 bg-emerald-500 blur-xl opacity-20 animate-pulse rounded-full"></div>
                  <ScanLine size={64} className="text-emerald-400 animate-pulse relative z-10" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Analyzing Crop Health...</h2>
              <p className="text-white/60 text-center max-w-xs">Our AI is checking for disease patterns and nutritional deficiencies.</p>
              
              <div className="w-64 h-2 bg-white/10 rounded-full mt-8 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full animate-[loading_2s_ease-in-out_infinite] w-1/2"></div>
              </div>
          </div>
      );
  }

  // 5. RESULT: Diagnosis Screen
  if (mode === 'result' && result) {
      const severityColor = result.status === 'Healthy' ? 'text-emerald-500' : result.status === 'Mild Stress' ? 'text-amber-500' : 'text-rose-500';
      const severityBg = result.status === 'Healthy' ? 'bg-emerald-500' : result.status === 'Mild Stress' ? 'bg-amber-500' : 'bg-rose-500';

      return (
          <div className="absolute inset-0 z-[60] bg-stone-50 dark:bg-slate-900 overflow-y-auto">
              <div className="relative h-64">
                  <img src={imageSrc!} alt="Analyzed" className="w-full h-full object-cover opacity-90" />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-50 dark:from-slate-900 to-transparent"></div>
                  <button 
                    onClick={onClose} 
                    className="absolute top-4 right-4 p-2 bg-black/20 backdrop-blur-md rounded-full text-white hover:bg-black/40 transition-colors"
                  >
                      <X size={20} />
                  </button>
              </div>

              <div className="px-6 -mt-10 relative pb-10">
                  <GlassCard className="mb-6 border-t-4" style={{ borderColor: result.status === 'Healthy' ? '#10b981' : result.status === 'Mild Stress' ? '#f59e0b' : '#f43f5e' }}>
                      <div className="flex justify-between items-start mb-2">
                          <div>
                             <div className={`text-xs font-bold uppercase tracking-wider mb-1 ${severityColor}`}>
                                 {result.status}
                             </div>
                             <h2 className="text-2xl font-bold text-slate-800 dark:text-white leading-tight">
                                 {result.diagnosis}
                             </h2>
                          </div>
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg ${severityBg}`}>
                              {Math.round(result.confidence)}%
                          </div>
                      </div>
                      <p className="text-xs text-slate-400">Confidence Score</p>
                  </GlassCard>

                  {result.symptoms.length > 0 && (
                      <div className="mb-6">
                          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Detected Symptoms</h3>
                          <div className="flex flex-wrap gap-2">
                              {result.symptoms.map((sym, idx) => (
                                  <span key={idx} className="px-3 py-1.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200">
                                      {sym}
                                  </span>
                              ))}
                          </div>
                      </div>
                  )}

                  <div className="mb-6">
                      <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">AI Recommendation</h3>
                      <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-500/20 flex gap-3">
                          <div className="mt-0.5">
                              <CheckCircle2 className="text-emerald-600 dark:text-emerald-400" size={20} />
                          </div>
                          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                              {result.recommendation}
                          </p>
                      </div>
                  </div>

                  <div className="flex gap-3 mt-8">
                       <button onClick={onClose} className="flex-1 py-3.5 border border-slate-200 dark:border-white/10 rounded-xl font-bold text-slate-600 dark:text-slate-300">
                           Close
                       </button>
                       <button onClick={() => { setMode('menu'); }} className="flex-1 py-3.5 bg-slate-800 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold shadow-lg">
                           New Scan
                       </button>
                  </div>
              </div>
          </div>
      );
  }

  return null;
};
