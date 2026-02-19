
import React from 'react';
import { Advisory } from '../types';
import { GlassCard } from './GlassCard';
import { AlertCircle, CheckCircle2, Info, ArrowRight, TrendingUp, Droplets, Wallet } from 'lucide-react';

interface SuggestionListProps {
  suggestions: Advisory[];
}

export const SuggestionList: React.FC<SuggestionListProps> = ({ suggestions }) => {
  const getIcon = (type: Advisory['type']) => {
    switch (type) {
      case 'agronomy': return <Droplets className="text-blue-500 dark:text-sky-400" size={20} />;
      case 'finance': return <Wallet className="text-emerald-500 dark:text-emerald-400" size={20} />;
      default: return <TrendingUp className="text-amber-500 dark:text-amber-400" size={20} />;
    }
  };

  const getBorderClass = (type: Advisory['type']) => {
    switch (type) {
      case 'agronomy': return 'border-l-blue-500 dark:border-l-sky-500';
      case 'finance': return 'border-l-emerald-500 dark:border-l-emerald-500';
      default: return 'border-l-amber-500 dark:border-l-amber-500';
    }
  };

  return (
    <div className="mb-24">
      <h3 className="text-slate-500 dark:text-emerald-100/70 text-sm font-semibold uppercase tracking-wider mb-3 px-1 opacity-90">
        AI Advisory
      </h3>
      <div className="space-y-3">
        {suggestions.length === 0 ? (
          Array.from({ length: 2 }).map((_, i) => (
            <GlassCard key={i} className="border-l-[3px] border-l-slate-200 dark:border-l-white/10 opacity-50" noPadding>
              <div className="p-4 flex gap-4">
                <div className="mt-1 w-5 h-5 bg-slate-200 dark:bg-white/10 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 bg-slate-200 dark:bg-white/10 rounded" />
                  <div className="h-3 w-full bg-slate-100 dark:bg-white/5 rounded" />
                  <div className="h-3 w-3/4 bg-slate-100 dark:bg-white/5 rounded" />
                </div>
              </div>
            </GlassCard>
          ))
        ) : (
          suggestions.map((suggestion) => (
            <GlassCard
              key={suggestion.id}
              className={`group cursor-pointer hover:bg-white/80 dark:hover:bg-white/10 border-l-[3px] ${getBorderClass(suggestion.type)}`}
              noPadding
            >
              <div className="p-4 flex gap-4">
                <div className="mt-1 flex-shrink-0">
                  {getIcon(suggestion.type)}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h4 className="font-semibold text-slate-800 dark:text-white text-sm mb-1">{suggestion.title}</h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-2">
                    {suggestion.description}
                  </p>
                  {suggestion.actionLabel && (
                    <button className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
                      {suggestion.actionLabel} <ArrowRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
};
