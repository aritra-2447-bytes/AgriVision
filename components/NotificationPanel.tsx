
import React, { useEffect } from 'react';
import { NotificationItem } from '../types';
import { X, Bell, AlertTriangle, Info, CheckCircle2, Clock, Trash2 } from 'lucide-react';

interface NotificationPanelProps {
  notifications: NotificationItem[];
  onClose: () => void;
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({ notifications, onClose }) => {
  
  // Prevent background scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const getSeverityStyle = (severity: 'low' | 'medium' | 'high') => {
      switch(severity) {
          case 'high': return 'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-900/30';
          case 'medium': return 'bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-900/30';
          default: return 'bg-white dark:bg-white/5 border-slate-100 dark:border-white/10';
      }
  };

  const getIcon = (type: string, severity: string) => {
      if (severity === 'high') return <AlertTriangle className="text-rose-500" size={18} />;
      if (type === 'warning') return <Info className="text-amber-500" size={18} />;
      return <CheckCircle2 className="text-blue-500" size={18} />;
  };

  const formatTime = (isoString: string) => {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
      
      if (diffHrs < 1) return 'Just now';
      if (diffHrs < 24) return `${diffHrs}h ago`;
      return date.toLocaleDateString();
  };

  return (
    // Fixed Backdrop with Flex centering (Desktop: Center, Mobile: Bottom)
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
        {/* Backdrop */}
        <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={onClose}
        ></div>
        
        {/* Panel Container - Centered Modal on Desktop, Bottom Sheet on Mobile */}
        <div className="relative w-full max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[90vh] animate-slide-up overflow-hidden border border-white/20 dark:border-white/10 mx-auto sm:mb-8">
            
            {/* Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md sticky top-0 z-10 flex-shrink-0">
                <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                    <Bell className="text-emerald-500" size={20} /> Notifications
                    <span className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-xs px-2 py-0.5 rounded-full">{notifications.length}</span>
                </h2>
                <button 
                    onClick={onClose} 
                    className="p-2 bg-slate-50 dark:bg-white/10 rounded-full hover:bg-slate-100 dark:hover:bg-white/20 transition-colors"
                >
                    <X size={18} className="text-slate-600 dark:text-slate-300" />
                </button>
            </div>
            
            {/* Scrollable Content - Updated Class */}
            <div className="flex-1 scroll-y-native scrollbar-hide p-4 space-y-3">
                {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-slate-400">
                        <div className="w-12 h-12 bg-slate-50 dark:bg-white/5 rounded-full flex items-center justify-center mb-3">
                            <Bell size={24} className="opacity-40" />
                        </div>
                        <p className="font-medium text-sm">No alerts</p>
                        <p className="text-xs mt-1 opacity-70">Everything looks good.</p>
                    </div>
                ) : (
                    notifications.map(item => (
                        <div key={item.id} className={`flex gap-4 p-4 rounded-2xl border shadow-sm transition-transform active:scale-[0.99] ${getSeverityStyle(item.severity)}`}>
                           <div className="mt-1 flex-shrink-0">
                               <div className={`p-2 rounded-full bg-white dark:bg-black/20 shadow-sm`}>
                                   {getIcon(item.type, item.severity)}
                               </div>
                           </div>
                           <div className="flex-1">
                               <div className="flex justify-between items-start">
                                   <h4 className="font-bold text-slate-800 dark:text-white text-sm">{item.title}</h4>
                                   <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 whitespace-nowrap ml-2">
                                       <Clock size={10} /> {formatTime(item.timestamp)}
                                   </span>
                               </div>
                               <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{item.message}</p>
                               {item.severity === 'high' && (
                                   <div className="mt-3 flex gap-2">
                                       <button className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold uppercase tracking-wider rounded-lg shadow-sm transition-colors">
                                           Take Action
                                       </button>
                                   </div>
                               )}
                           </div>
                        </div>
                    ))
                )}
            </div>
            
            {/* Fixed Footer */}
            {notifications.length > 0 && (
                <div className="p-4 border-t border-slate-100 dark:border-white/5 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-md flex-shrink-0 z-20">
                    <button className="w-full py-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-all">
                        <Trash2 size={14} /> Clear History
                    </button>
                </div>
            )}
        </div>
    </div>
  );
};
