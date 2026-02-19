import React, { useState } from 'react';
import { HistoryRecord } from '../types';
import { GlassCard } from './GlassCard';
import {
  History as HistoryIcon,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Sprout,
  Tractor,
  TrendingUp,
  Plus,
  X
} from 'lucide-react';

interface HistoryRecordsProps {
  records: HistoryRecord[];
  onAddRecord: (record: Omit<HistoryRecord, 'id'>) => void;
}

export const HistoryRecords: React.FC<HistoryRecordsProps> = ({ records, onAddRecord }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Stats Calculation
  const totalSeasons = records.length;
  const totalProfit = records.reduce((acc, r) => acc + (r.revenue - Object.values(r.expenses).reduce((a, b) => a + b, 0)), 0);
  const avgYield = totalSeasons > 0 ? records.reduce((acc, r) => acc + r.yield, 0) / totalSeasons : 0;

  // Find best performing crop
  const bestCrop = records.reduce((prev, current) => {
    const prevProfit = prev.revenue - Object.values(prev.expenses).reduce((a, b) => a + b, 0);
    const currentProfit = current.revenue - Object.values(current.expenses).reduce((a, b) => a + b, 0);
    return (prevProfit > currentProfit) ? prev : current;
  }, records[0]);

  // Form State
  const [newRecord, setNewRecord] = useState<Partial<HistoryRecord>>({
    cropName: '',
    season: 'Kharif',
    year: new Date().getFullYear(),
    landArea: 0,
    landUnit: 'Acres',
    yield: 0,
    revenue: 0,
    expenses: { seeds: 0, fertilizer: 0, labor: 0, irrigation: 0, others: 0 }
  });

  const handleExpensesChange = (field: keyof HistoryRecord['expenses'], value: number) => {
    if (newRecord.expenses) {
      setNewRecord({
        ...newRecord,
        expenses: { ...newRecord.expenses, [field]: value }
      });
    }
  };

  const handleSubmit = () => {
    if (newRecord.cropName && newRecord.year) {
      onAddRecord(newRecord as Omit<HistoryRecord, 'id'>);
      setShowModal(false);
      setNewRecord({
        cropName: '',
        season: 'Kharif',
        year: new Date().getFullYear(),
        landArea: 0,
        landUnit: 'Acres',
        yield: 0,
        revenue: 0,
        expenses: { seeds: 0, fertilizer: 0, labor: 0, irrigation: 0, others: 0 }
      });
    }
  };

  const calculateProfit = (record: HistoryRecord) => {
    const totalExpenses = Object.values(record.expenses).reduce((a, b) => a + b, 0);
    return record.revenue - totalExpenses;
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Summary Header */}
      <GlassCard>
        <div className="flex items-center gap-2 mb-4">
          <HistoryIcon size={20} className="text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">Farming History</h2>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3 bg-white/40 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">Total Profit</div>
            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">₹{(totalProfit / 100000).toFixed(2)}L</div>
          </div>
          <div className="p-3 bg-white/40 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">Avg Yield</div>
            <div className="text-lg font-bold text-blue-600 dark:text-blue-400">{Math.round(avgYield)} <span className="text-xs">qtl</span></div>
          </div>
        </div>

        {bestCrop && (
          <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-xl border border-amber-100 dark:border-amber-900/30">
            <div className="p-2 bg-white dark:bg-amber-500/20 rounded-full shadow-sm">
              <TrendingUp size={16} className="text-amber-500" />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-800 dark:text-amber-200">Most Profitable Crop</div>
              <div className="text-sm font-medium text-amber-900 dark:text-amber-100">{bestCrop.cropName} ({bestCrop.year})</div>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Action Bar */}
      <div className="flex justify-between items-center px-1">
        <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Timeline</h3>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1 px-3 py-1.5 bg-emerald-500 text-white text-xs font-bold rounded-full shadow-md shadow-emerald-500/20 hover:bg-emerald-600 transition-colors"
        >
          <Plus size={14} /> Add Record
        </button>
      </div>

      {/* Timeline List */}
      <div className="space-y-4 relative before:absolute before:left-4 before:top-2 before:bottom-0 before:w-0.5 before:bg-slate-200 dark:before:bg-white/10 before:z-0">
        {records.length === 0 ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="relative z-10 pl-10 opacity-50">
              {/* Timeline Dot */}
              <div className="absolute left-[11px] top-6 w-3 h-3 rounded-full bg-slate-200 dark:bg-white/10 border-2 border-white dark:border-slate-900 shadow-sm" />

              <GlassCard className="!p-0 overflow-hidden" noPadding>
                <div className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="h-3 w-16 bg-slate-200 dark:bg-white/10 rounded mb-2" />
                      <div className="h-6 w-32 bg-slate-200 dark:bg-white/10 rounded" />
                    </div>
                    <div className="h-6 w-16 bg-slate-100 dark:bg-white/5 rounded-md" />
                  </div>

                  <div className="flex items-center gap-4 mt-3">
                    <div className="h-3 w-20 bg-slate-100 dark:bg-white/5 rounded" />
                    <div className="h-3 w-20 bg-slate-100 dark:bg-white/5 rounded" />
                  </div>
                </div>
              </GlassCard>
            </div>
          ))
        ) : (
          records.map((record) => {
            const isExpanded = expandedId === record.id;
            const profit = calculateProfit(record);
            const isProfitable = profit > 0;

            return (
              <div key={record.id} className="relative z-10 pl-10">
                {/* Timeline Dot */}
                <div className="absolute left-[11px] top-6 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 shadow-sm"></div>

                <GlassCard className="!p-0 overflow-hidden" noPadding>
                  {/* Main Card Header (Always Visible) */}
                  <div
                    className="p-4 cursor-pointer hover:bg-white/50 dark:hover:bg-white/5 transition-colors"
                    onClick={() => setExpandedId(isExpanded ? null : record.id)}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide mb-0.5">{record.season} {record.year}</div>
                        <h3 className="text-lg font-bold text-slate-800 dark:text-white">{record.cropName}</h3>
                      </div>
                      <div className={`px-2 py-1 rounded-md text-xs font-bold ${isProfitable ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-rose-100 text-rose-700'}`}>
                        {isProfitable ? '+' : '-'}₹{Math.abs(profit).toLocaleString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1"><Sprout size={12} /> {record.landArea} {record.landUnit}</span>
                      <span className="flex items-center gap-1"><Tractor size={12} /> Yield: {record.yield}</span>
                      <div className="ml-auto">
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-0 bg-slate-50/50 dark:bg-black/20 border-t border-slate-100 dark:border-white/5 animate-in slide-in-from-top-2">
                      <div className="pt-3 grid grid-cols-2 gap-4 text-sm mb-3">
                        <div>
                          <span className="text-xs text-slate-400 block">Total Revenue</span>
                          <span className="font-bold text-slate-700 dark:text-slate-200">₹{record.revenue.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-400 block">Total Investment</span>
                          <span className="font-bold text-slate-700 dark:text-slate-200">₹{Object.values(record.expenses).reduce((a, b) => a + b, 0).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase">Expense Breakdown</h4>
                        {Object.entries(record.expenses).map(([key, value]) => (
                          <div key={key} className="flex justify-between text-xs">
                            <span className="capitalize text-slate-600 dark:text-slate-400">{key}</span>
                            <span className="font-medium text-slate-800 dark:text-slate-200">₹{value.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>

                      {record.notes && (
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/5">
                          <p className="text-xs text-slate-500 italic">"{record.notes}"</p>
                        </div>
                      )}
                    </div>
                  )}
                </GlassCard>
              </div>
            );
          })
        )}
      </div>

      {/* Add Modal Placeholder (Simplified) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto relative border border-white/20">
            <div className="flex justify-between items-center bg-emerald-50/50 dark:bg-emerald-900/10 -mx-6 -mt-6 p-6 border-b border-emerald-100 dark:border-emerald-900/20">
              <div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Add Season Record</h3>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Record your harvest results</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-white dark:hover:bg-white/10 rounded-full transition-colors text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Crop Name</label>
                  <input
                    type="text"
                    value={newRecord.cropName}
                    onChange={e => setNewRecord({ ...newRecord, cropName: e.target.value })}
                    placeholder="e.g. Basmati Rice"
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 focus:ring-2 focus:ring-emerald-500 outline-none text-sm transition-all text-slate-800 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Season</label>
                  <select
                    value={newRecord.season}
                    onChange={e => setNewRecord({ ...newRecord, season: e.target.value as any })}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 focus:ring-2 focus:ring-emerald-500 outline-none text-sm text-slate-800 dark:text-white"
                  >
                    <option value="Kharif">Kharif</option>
                    <option value="Rabi">Rabi</option>
                    <option value="Zaid">Zaid</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Year</label>
                  <input
                    type="number"
                    value={newRecord.year}
                    onChange={e => setNewRecord({ ...newRecord, year: Number(e.target.value) })}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 focus:ring-2 focus:ring-emerald-500 outline-none text-sm text-slate-800 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Land Area</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={newRecord.landArea}
                      onChange={e => setNewRecord({ ...newRecord, landArea: Number(e.target.value) })}
                      className="flex-1 p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 focus:ring-2 focus:ring-emerald-500 outline-none text-sm text-slate-800 dark:text-white"
                    />
                    <select
                      value={newRecord.landUnit}
                      onChange={e => setNewRecord({ ...newRecord, landUnit: e.target.value as any })}
                      className="w-24 p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 text-xs text-slate-800 dark:text-white"
                    >
                      <option value="Acres">Acres</option>
                      <option value="Hectares">Hectares</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Yield (qtl)</label>
                  <input
                    type="number"
                    value={newRecord.yield}
                    onChange={e => setNewRecord({ ...newRecord, yield: Number(e.target.value) })}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 focus:ring-2 focus:ring-emerald-500 outline-none text-sm text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-white/5">
                <h4 className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase mb-3 px-1">Financial Results</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1 col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Total Revenue (₹)</label>
                    <input
                      type="number"
                      value={newRecord.revenue}
                      onChange={e => setNewRecord({ ...newRecord, revenue: Number(e.target.value) })}
                      className="w-full p-3 rounded-xl bg-emerald-50/30 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20 focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-bold text-emerald-700 dark:text-emerald-300"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Seeds (₹)</label>
                    <input type="number" value={newRecord.expenses?.seeds} onChange={e => handleExpensesChange('seeds', Number(e.target.value))} className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 text-xs text-slate-800 dark:text-white" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Fertilizer (₹)</label>
                    <input type="number" value={newRecord.expenses?.fertilizer} onChange={e => handleExpensesChange('fertilizer', Number(e.target.value))} className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 text-xs text-slate-800 dark:text-white" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Labor (₹)</label>
                    <input type="number" value={newRecord.expenses?.labor} onChange={e => handleExpensesChange('labor', Number(e.target.value))} className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 text-xs text-slate-800 dark:text-white" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Irrigation (₹)</label>
                    <input type="number" value={newRecord.expenses?.irrigation} onChange={e => handleExpensesChange('irrigation', Number(e.target.value))} className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 text-xs text-slate-800 dark:text-white" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Others (₹)</label>
                    <input type="number" value={newRecord.expenses?.others} onChange={e => handleExpensesChange('others', Number(e.target.value))} className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 text-xs text-slate-800 dark:text-white" />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">General Notes</label>
                <textarea
                  value={newRecord.notes}
                  onChange={e => setNewRecord({ ...newRecord, notes: e.target.value })}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 focus:ring-2 focus:ring-emerald-500 outline-none text-xs text-slate-800 dark:text-white"
                  placeholder="Any observations from this season..."
                  rows={2}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={!newRecord.cropName}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/20 disabled:opacity-50 transition-all active:scale-95"
              >
                Save Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};