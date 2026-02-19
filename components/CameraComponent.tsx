
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Zap, AlertTriangle, RotateCcw, Lock } from 'lucide-react';
import { cameraService } from '../services/cameraService';

interface CameraComponentProps {
  onCapture: (imageData: string) => void;
  onClose: () => void;
  instructionText?: string;
  title?: string;
}

export const CameraComponent: React.FC<CameraComponentProps> = ({ 
  onCapture, 
  onClose, 
  instructionText = "Align subject inside the frame",
  title = "Camera Active"
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPermissionBlocked, setIsPermissionBlocked] = useState(false);

  // Lifecycle: Start Camera on Mount, Stop on Unmount
  useEffect(() => {
    let mounted = true;
    let localStream: MediaStream | null = null;

    const startCamera = async () => {
        setError(null);
        setIsPermissionBlocked(false);
        try {
            const mediaStream = await cameraService.startCamera();
            
            // If component unmounted while waiting for promise, stop immediately
            if (!mounted) {
                cameraService.stopCamera(mediaStream);
                return;
            }

            localStream = mediaStream;
            setStream(mediaStream);
        } catch (err: any) {
            if (!mounted) return;
            console.error("Camera Error:", err);
            if (err.message === 'PERMISSION_DENIED') {
                setIsPermissionBlocked(true);
            } else if (err.message === 'NO_DEVICE') {
                setError("No camera device detected on your system.");
            } else if (err.message === 'CAMERA_IN_USE') {
                setError("Camera is currently in use by another application.");
            } else {
                setError("Camera unavailable. Please check your device settings.");
            }
        }
    };

    startCamera();

    return () => {
        mounted = false;
        if (localStream) {
            cameraService.stopCamera(localStream);
        }
        setStream(null);
    };
  }, []);

  // Bind Stream to Video Element
  useEffect(() => {
    const videoEl = videoRef.current;
    if (videoEl && stream) {
      videoEl.srcObject = stream;
    }
    
    // Cleanup srcObject when stream changes or unmounts
    return () => {
      if (videoEl) {
        videoEl.srcObject = null;
      }
    };
  }, [stream]);

  const handleCapture = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Draw exactly what the video shows (NO mirroring, NO transforms)
        // This ensures what you see in the preview (which is not mirrored) is what you capture.
        ctx.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg');
        onCapture(dataUrl);
      }
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black flex flex-col animate-in fade-in duration-200">
      {/* Permission Blocked Overlay */}
      {isPermissionBlocked && (
         <div className="absolute inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6">
            <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl space-y-4 text-center">
                <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/20 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Lock size={32} className="text-amber-500" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Camera Permission Blocked</h3>
                <div className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed text-left bg-slate-50 dark:bg-white/5 p-4 rounded-xl space-y-2">
                    <p className="font-semibold text-center mb-2">To enable camera:</p>
                    <div className="flex items-start gap-2">
                        <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">1</span>
                        <span>Click the 🔒 <strong>Lock icon</strong> in your address bar.</span>
                    </div>
                    <div className="flex items-start gap-2">
                         <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">2</span>
                        <span>Set <strong>Camera</strong> to <span className="text-emerald-600 font-bold">Allow</span>.</span>
                    </div>
                     <div className="flex items-start gap-2">
                         <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">3</span>
                        <span>Refresh the page.</span>
                    </div>
                </div>
                
                <div className="flex gap-3 pt-2">
                    <button 
                        onClick={onClose}
                        className="flex-1 py-3 font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 rounded-xl hover:bg-slate-200 dark:hover:bg-white/10"
                    >
                        Close
                    </button>
                    <button 
                        onClick={() => window.location.reload()}
                        className="flex-1 py-3 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2"
                    >
                        <RotateCcw size={16} /> Reload Page
                    </button>
                </div>
            </div>
         </div>
      )}

      {/* Top Controls */}
      <div className="absolute top-0 w-full p-4 flex justify-between items-center z-20 safe-area-top">
          <button onClick={onClose} className="p-2 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-black/60 transition-colors">
              <X size={24} />
          </button>
          <div className="bg-black/40 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium text-white">
              {title}
          </div>
          <button className="p-2 bg-black/40 backdrop-blur-md rounded-full text-white opacity-50 cursor-not-allowed">
              <Zap size={24} />
          </button>
      </div>

      {/* Camera Feed */}
      <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-gray-900">
          {error ? (
              <div className="text-center px-6">
                  <AlertTriangle className="mx-auto text-amber-500 mb-4" size={48} />
                  <p className="text-white font-bold mb-2">Camera Unavailable</p>
                  <p className="text-gray-400 text-sm mb-6">{error}</p>
                  <div className="flex flex-col gap-3 w-full max-w-xs mx-auto">
                      <button onClick={onClose} className="px-6 py-3 bg-white text-black rounded-xl font-bold">
                          Back
                      </button>
                  </div>
              </div>
          ) : (
              <>
                <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted 
                    className="w-full h-full object-cover"
                    // Strict: Ensure no transform or mirroring is applied
                    style={{ transform: 'none', WebkitTransform: 'none' }}
                />
                
                {/* Focus Frame Overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-64 h-64 border-2 border-white/50 rounded-2xl relative">
                        <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-emerald-500 -mt-1 -ml-1 rounded-tl-lg"></div>
                        <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-emerald-500 -mt-1 -mr-1 rounded-tr-lg"></div>
                        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-emerald-500 -mb-1 -ml-1 rounded-bl-lg"></div>
                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-emerald-500 -mb-1 -mr-1 rounded-br-lg"></div>
                        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-emerald-500/30"></div>
                        <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-emerald-500/30"></div>
                    </div>
                </div>

                {/* Helper Text */}
                <div className="absolute bottom-32 left-0 right-0 text-center pointer-events-none">
                    <p className="text-white/90 font-medium text-sm bg-black/30 backdrop-blur-sm inline-block px-4 py-2 rounded-lg">
                        {instructionText}
                    </p>
                </div>
              </>
          )}
      </div>

      {/* Bottom Controls */}
      {!error && !isPermissionBlocked && (
          <div className="bg-black/80 p-6 pb-10 flex justify-center items-center gap-8 relative z-20 safe-area-bottom">
              <button 
                onClick={handleCapture}
                className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center bg-transparent active:scale-95 transition-transform"
              >
                  <div className="w-16 h-16 bg-white rounded-full"></div>
              </button>
          </div>
      )}
    </div>,
    document.body
  );
};
