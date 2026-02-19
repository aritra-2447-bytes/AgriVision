
import React from 'react';
import { Crop } from '../types';
import { GlassCard } from './GlassCard';
import { Warehouse } from 'lucide-react';

interface CropSelectorProps {
    crops: (Crop & { hasBudget: boolean })[];
    selectedId: string | null;
    onSelect: (id: string) => void;
    onMoveToStore: (crop: Crop) => void;
    onRemove?: (crop: Crop) => void;
}

export const CropSelector: React.FC<CropSelectorProps> = ({ crops, selectedId, onSelect, onMoveToStore, onRemove }) => {
    return (
        <div className="mb-2">
            <h3 className="text-slate-500 dark:text-emerald-100/70 text-sm font-semibold uppercase tracking-wider mb-1 px-6 opacity-90">
                Active Fields
            </h3>
            {/* 
        Horizontal Scroll Container
      */}
            <div className="flex gap-4 scroll-x-native py-4 scrollbar-hide snap-x scroll-pl-6 w-full">
                {/* Left Spacer */}
                <div className="w-2 flex-shrink-0 snap-none" />

                {crops.length === 0 ? (
                    /* Empty State Placeholders */
                    Array.from({ length: 3 }).map((_, i) => (
                        <div key={`empty-${i}`} className="flex-shrink-0 snap-start">
                            <GlassCard
                                className="w-40 h-[140px] border-dashed border-2 border-slate-200 dark:border-white/10 flex flex-col justify-center items-center opacity-50"
                                noPadding
                            >
                                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/5 mb-3" />
                                <div className="w-20 h-4 rounded bg-slate-100 dark:bg-white/5 mb-2" />
                                <div className="w-12 h-3 rounded bg-slate-50 dark:bg-white/5" />
                            </GlassCard>
                        </div>
                    ))
                ) : (
                    crops.map((crop) => {
                        const isSelected = selectedId === crop.id;

                        return (
                            <div
                                key={crop.id}
                                className="flex-shrink-0 snap-start transition-transform active:scale-[0.98]"
                            >
                                <GlassCard
                                    className={`w-44 active-crop-card ${isSelected ? 'selected' : ''}`}
                                    noPadding
                                >
                                    <div
                                        onClick={() => onSelect(crop.id)}
                                        className="p-5 cursor-pointer pb-2"
                                    >
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="w-12 h-12 bg-white/40 dark:bg-white/10 rounded-2xl flex items-center justify-center text-3xl shadow-inner border border-white/20">
                                                {crop.icon || '🌱'}
                                            </div>
                                            {onRemove && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (confirm(`Remove ${crop.name} from active fields?`)) {
                                                            onRemove(crop);
                                                        }
                                                    }}
                                                    className="p-1.5 -mr-2 -mt-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-full transition-colors"
                                                    title="Remove from active fields"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                                </button>
                                            )}
                                        </div>
                                        <div className="font-bold text-slate-800 dark:text-white text-lg truncate leading-tight">{crop.name}</div>
                                        <div className="variety-text text-[10px] text-slate-400 font-medium mb-1 truncate">{crop.variety || 'Local Variety'}</div>
                                    </div>

                                    {/* Action - Only visible if budget is initialized for that crop */}
                                    {
                                        crop.hasBudget && (
                                            <div className="px-3 pb-3 pt-1">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); onMoveToStore(crop); }}
                                                    className="w-full py-2 flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors bg-white/40 dark:bg-black/20"
                                                >
                                                    <Warehouse size={12} /> Move to Storehouse
                                                </button>
                                            </div>
                                        )
                                    }
                                </GlassCard>
                            </div >
                        );
                    })
                )}

                {/* Right Spacer */}
                <div className="w-2 flex-shrink-0 snap-none" />
            </div >
        </div >
    );
};
