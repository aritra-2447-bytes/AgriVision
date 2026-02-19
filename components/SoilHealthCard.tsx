import React from 'react';
import { GlassCard } from './GlassCard';
import { SoilData } from '../types';
import { Thermometer, Droplets, Mountain, TrendingUp, Info } from 'lucide-react';

interface SoilHealthCardProps {
    soil: SoilData | null;
    isLoading?: boolean;
}

export const SoilHealthCard: React.FC<SoilHealthCardProps> = ({ soil, isLoading }) => {
    if (isLoading) {
        return (
            <div className="px-6 mb-6">
                <div className="h-40 animate-pulse bg-white/20 dark:bg-white/5 rounded-3xl" />
            </div>
        );
    }

    if (!soil) return null;

    const getPHStatus = (ph: number) => {
        if (ph < 5.5) return { label: 'Acidic', color: 'text-rose-500', bg: 'bg-rose-500/10' };
        if (ph > 7.5) return { label: 'Alkaline', color: 'text-amber-500', bg: 'bg-amber-500/10' };
        return { label: 'Optimal', color: 'text-emerald-500', bg: 'bg-emerald-500/10' };
    };

    const phStatus = getPHStatus(soil.pH);

    return (
        <div className="px-6 mb-6">
            <GlassCard className="border-emerald-500/10 overflow-hidden" noPadding>
                <div className="p-4 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 flex justify-between items-center border-b border-emerald-500/5">
                    <div className="flex items-center gap-2">
                        <TrendingUp size={18} className="text-emerald-600 dark:text-emerald-400" />
                        <h3 className="font-bold text-slate-800 dark:text-white">Soil Intelligence</h3>
                    </div>
                    <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${phStatus.bg} ${phStatus.color}`}>
                        {soil.soilTypeWRB || soil.texture}
                    </div>
                </div>

                <div className="p-5 grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <Thermometer size={14} /> pH Level
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold dark:text-white">{soil.pH.toFixed(1)}</span>
                            <span className={`text-[10px] font-semibold ${phStatus.color}`}>{phStatus.label}</span>
                        </div>
                    </div>

                    <div className="space-y-1 text-right">
                        <div className="flex items-center justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
                            Nitrogen <Droplets size={14} />
                        </div>
                        <div className="text-2xl font-bold dark:text-white">{soil.nitrogen} <span className="text-xs font-normal">mg/kg</span></div>
                    </div>

                    <div className="space-y-1 border-t border-slate-100 dark:border-white/5 pt-3">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <Mountain size={14} /> Elevation
                        </div>
                        <div className="text-lg font-bold dark:text-white">{soil.elevation}m</div>
                    </div>

                    <div className="space-y-1 text-right border-t border-slate-100 dark:border-white/5 pt-3">
                        <div className="flex items-center justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
                            Slope <Info size={14} />
                        </div>
                        <div className="text-lg font-bold dark:text-white">{soil.slopeEstimate}%</div>
                    </div>
                </div>

                <div className="px-4 py-2 bg-slate-50 dark:bg-black/20 text-[10px] text-slate-400 flex items-center gap-2 italic">
                    <Info size={12} /> Data from ISRIC SoilGrids & Open-Meteo
                </div>
            </GlassCard>
        </div>
    );
};
