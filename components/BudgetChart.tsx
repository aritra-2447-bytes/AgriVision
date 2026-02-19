
import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CropBudget, Expense, ExpenseCategory, BudgetEstimates, UserProfileData } from '../types';
import { GlassCard } from './GlassCard';
import { Plus, ChevronDown, ChevronUp, AlertCircle, CheckCircle2, TrendingUp, AlertTriangle, Sparkles, Loader2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Label, Tooltip } from 'recharts';
import { farmingApi } from '../services/api';

interface BudgetChartProps {
    budget: CropBudget | null;
    cropName: string | null;
    onUpdate: () => void;
    // We'll need user profile details for farm size calculations, but if not passed, we simulate
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = ['Seeds', 'Fertilizer', 'Pesticide', 'Labor', 'Irrigation', 'Equipment', 'Transportation', 'Storage', 'Other'];

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
    'Seeds': '#22c55e',       // Green
    'Fertilizer': '#f97316',  // Orange
    'Pesticide': '#ef4444',   // Red
    'Labor': '#3b82f6',       // Blue
    'Irrigation': '#14b8a6',  // Teal
    'Equipment': '#a855f7',   // Purple
    'Transportation': '#eab308', // Yellow
    'Storage': '#78350f',     // Brown
    'Other': '#64748b'        // Slate
};

// Utility for Indian Currency Formatting with Safety
const formatIndianCurrency = (amount: number | undefined | null) => {
    if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
    try {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(amount);
    } catch (e) {
        return '₹0';
    }
};

export const BudgetChart: React.FC<BudgetChartProps> = ({ budget, cropName, onUpdate }) => {
    const [showExpenseModal, setShowExpenseModal] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [showSetBudgetModal, setShowSetBudgetModal] = useState(false);

    // Set Budget Form State
    const [initialBudget, setInitialBudget] = useState<string>('');

    // Smart Estimation State
    const [estimates, setEstimates] = useState<BudgetEstimates | null>(null);
    const [loadingEstimates, setLoadingEstimates] = useState(false);

    // New Expense State
    const [newExpense, setNewExpense] = useState<{
        category: ExpenseCategory;
        amount: number | '';
        date: string;
        description: string;
    }>({
        category: 'Other',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        description: ''
    });

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (showExpenseModal || showSetBudgetModal) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [showExpenseModal, showSetBudgetModal]);

    const isBudgetSet = budget && budget.totalBudget > 0;

    // Fetch estimates when modal opens
    useEffect(() => {
        if (showSetBudgetModal && cropName) {
            setLoadingEstimates(true);
            farmingApi.getBudgetEstimates(cropName, "10 Acres")
                .then(data => setEstimates(data))
                .catch(err => console.error(err))
                .finally(() => setLoadingEstimates(false));
        }
    }, [showSetBudgetModal, cropName]);

    // Determine if adding expense is risky
    const potentialRemaining = budget ? budget.remaining - (Number(newExpense.amount) || 0) : 0;
    const isOverBudget = potentialRemaining < 0;

    // CALCULATION LOGIC with Zero-Division Prevention
    const totalBudget = budget ? Math.max(0, budget.totalBudget || 0) : 0;
    const spent = budget ? Math.max(0, budget.spent || 0) : 0;
    const remaining = budget ? Math.max(0, budget.remaining || 0) : 0;

    let percentageSpent = 0;
    if (totalBudget > 0) {
        percentageSpent = Math.round((spent / totalBudget) * 100);
    }

    // Status Logic
    let statusText = 'On Track';
    let statusIcon = <CheckCircle2 size={16} />;
    let statusClass = 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20';

    if (percentageSpent >= 80) {
        statusText = 'Warning';
        statusIcon = <AlertCircle size={16} />;
        statusClass = 'text-amber-500 bg-amber-50 dark:bg-amber-500/10 border-amber-100 dark:border-amber-500/20';
    }
    if (percentageSpent >= 100) {
        statusText = 'Critical';
        statusIcon = <AlertCircle size={16} />;
        statusClass = 'text-rose-500 bg-rose-50 dark:bg-rose-500/10 border-rose-100 dark:border-rose-500/20';
    }

    // Calculate Chart Data safely
    const chartData = useMemo(() => {
        if (!budget) return [];

        const expenses = budget.expenses || [];
        const categoryTotals: Record<string, number> = {};

        expenses.forEach(exp => {
            const amount = Number(exp.amount) || 0;
            categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + amount;
        });

        const dataPoints = Object.keys(categoryTotals).map(cat => ({
            name: cat,
            value: categoryTotals[cat],
            color: CATEGORY_COLORS[cat as ExpenseCategory] || CATEGORY_COLORS['Other']
        }));

        // Add Remaining Segment
        if (remaining > 0) {
            dataPoints.push({
                name: 'Remaining',
                value: remaining,
                color: '#e2e8f030' // Transparent/Muted
            });
        }

        return dataPoints;
    }, [budget, remaining]);

    const handleSetBudget = () => {
        if (budget && Number(initialBudget) > 0) {
            budget.totalBudget = Number(initialBudget);
            budget.remaining = Number(initialBudget);
            budget.spent = 0;
            budget.expenses = [];
            setShowSetBudgetModal(false);
            onUpdate();
        }
    };

    const selectTier = (amount: number) => {
        setInitialBudget(amount.toString());
    };

    const handleAddExpense = () => {
        if (budget) {
            const amount = Number(newExpense.amount) || 0;

            budget.spent += amount;
            budget.remaining = budget.totalBudget - budget.spent;

            if (!budget.expenses) budget.expenses = [];

            budget.expenses.unshift({
                id: Date.now().toString(),
                category: newExpense.category as ExpenseCategory || 'Other',
                amount: amount,
                date: newExpense.date || new Date().toISOString(),
                description: newExpense.description
            });

            setNewExpense({
                category: 'Other',
                amount: '',
                date: new Date().toISOString().split('T')[0],
                description: ''
            });

            setShowExpenseModal(false);
            onUpdate();
        }
    };

    if (!cropName) {
        return (
            <div className="mb-8 relative z-10 animate-pulse select-none pointer-events-none">
                <GlassCard className="relative overflow-hidden">
                    <div className="flex justify-between items-center mb-2">
                        <div>
                            <div className="h-7 w-40 bg-slate-200 dark:bg-white/10 rounded-lg mb-2" />
                            <div className="h-3 w-24 bg-slate-100 dark:bg-white/5 rounded" />
                        </div>
                        <div className="h-8 w-24 bg-emerald-100/50 dark:bg-emerald-900/10 rounded-full" />
                    </div>

                    <div className="flex flex-col items-center justify-center py-8">
                        <div className="w-40 h-40 rounded-full border-[16px] border-slate-100 dark:border-white/5 border-t-emerald-100/50 dark:border-t-emerald-900/20" />
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4 mt-2">
                        <div className="p-4 bg-slate-50/50 dark:bg-white/5 rounded-2xl h-20" />
                        <div className="p-4 bg-slate-50/50 dark:bg-white/5 rounded-2xl h-20" />
                    </div>
                </GlassCard>
            </div>
        );
    }

    // 1. Initial State: No Budget Set
    if (!isBudgetSet) {
        return (
            <div className="mb-8 relative z-10">
                <GlassCard className="p-8 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mb-4">
                        <TrendingUp size={32} className="text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="mb-6">
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Set Budget for {cropName}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                            Initialize your financial plan to track expenses and get smart alerts.
                        </p>
                    </div>
                    <div className="w-full flex justify-center">
                        <button
                            onClick={() => setShowSetBudgetModal(true)}
                            className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-full shadow-lg shadow-emerald-500/30 transition-all active:scale-95 flex items-center gap-2"
                        >
                            <Sparkles size={16} /> Smart Budget Setup
                        </button>
                    </div>
                </GlassCard>

                {/* Set Budget Modal - Portaled to bypass stacking contexts */}
                {showSetBudgetModal && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setShowSetBudgetModal(false)} />
                        <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-5 border border-white/10 relative z-[10000] animate-in zoom-in-95 duration-200">
                            <div className="text-center">
                                <h3 className="text-lg font-bold text-slate-800 dark:text-white">Initialize Budget</h3>
                                <p className="text-xs text-slate-500">Estimated ranges based on regional {cropName} costs.</p>
                            </div>

                            {/* Smart Tiers */}
                            {loadingEstimates ? (
                                <div className="py-8 flex justify-center text-emerald-500"><Loader2 className="animate-spin" /></div>
                            ) : estimates ? (
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {Object.entries(estimates.tiers).map(([key, tier]) => (
                                        <button
                                            key={key}
                                            onClick={() => selectTier(tier.amount)}
                                            className={`relative p-3 rounded-xl border text-left transition-all active:scale-95 hover:shadow-md ${tier.colorClass} ${Number(initialBudget) === tier.amount ? 'ring-2 ring-emerald-500 border-emerald-500' : 'border-transparent'}`}
                                        >
                                            <div className="text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">{tier.label}</div>
                                            <div className="text-lg font-bold mb-1">₹{(tier.amount / 1000).toFixed(0)}k</div>
                                            <div className="text-[10px] leading-tight opacity-80">{tier.description}</div>
                                        </button>
                                    ))}
                                </div>
                            ) : null}

                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block px-1">Total Budget (₹)</label>
                                <input
                                    type="number"
                                    value={initialBudget}
                                    onChange={(e) => setInitialBudget(e.target.value)}
                                    className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500 text-center font-bold text-2xl text-slate-800 dark:text-white"
                                    placeholder="0"
                                />
                            </div>
                            <div className="flex gap-3 pt-2 pb-safe-bottom">
                                <button onClick={() => setShowSetBudgetModal(false)} className="flex-1 py-3.5 text-slate-500 dark:text-slate-400 font-bold hover:bg-slate-50 dark:hover:bg-white/5 rounded-xl transition-colors">Cancel</button>
                                <button
                                    onClick={handleSetBudget}
                                    disabled={!initialBudget || Number(initialBudget) <= 0}
                                    className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 disabled:shadow-none disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-all"
                                >
                                    Start Tracking
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
            </div>
        );
    }

    return (
        <div className="mb-8 relative z-10">
            <GlassCard className="relative overflow-visible shadow-md hover:shadow-lg transition-shadow duration-300">
                {/* Header - Fixed: No Dropdown, Just Title */}
                <div className="flex justify-between items-center mb-2 relative z-20">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                            {cropName}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Budget Period: 2024 Season</p>
                    </div>

                    <button
                        onClick={() => setShowExpenseModal(true)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-full shadow-lg shadow-emerald-500/25 transition-all active:scale-95 border border-emerald-400/20"
                    >
                        <Plus size={16} /> Expense
                    </button>
                </div>

                {/* Circular Chart Section */}
                <div className="flex flex-col items-center justify-center py-4 relative z-0">
                    <div className="w-full h-56 relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={75}
                                    outerRadius={95}
                                    paddingAngle={chartData.length > 1 ? 2 : 0}
                                    dataKey="value"
                                    stroke="none"
                                    startAngle={90}
                                    endAngle={-270}
                                    animationDuration={800}
                                    isAnimationActive={true}
                                >
                                    {chartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                    <Label
                                        value="Total Spent"
                                        position="centerBottom"
                                        dy={-15}
                                        className="fill-slate-400 dark:fill-slate-500 text-[10px] font-bold uppercase tracking-widest"
                                    />
                                    <Label
                                        value={formatIndianCurrency(spent)}
                                        position="centerTop"
                                        dy={10}
                                        className="fill-slate-800 dark:fill-white text-xl font-bold"
                                    />
                                </Pie>
                                <Tooltip
                                    formatter={(value: number) => formatIndianCurrency(value)}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                            </PieChart>
                        </ResponsiveContainer>

                        <div className={`absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-3 flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-sm ${statusClass}`}>
                            {statusIcon} {statusText}
                        </div>
                    </div>
                </div>

                {/* Horizontal Category Legend */}
                {chartData.filter(d => d.name !== 'Remaining' && d.value > 0).length > 0 && (
                    <div className="mt-8 mb-4 overflow-x-auto scrollbar-hide">
                        <div className="flex gap-3 px-1">
                            {chartData.filter(d => d.name !== 'Remaining' && d.value > 0).map((entry) => (
                                <div key={entry.name} className="flex-shrink-0 flex items-center gap-1.5 bg-slate-50 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-white/5">
                                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }}></span>
                                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{entry.name}</span>
                                    <span className="text-[10px] font-bold text-slate-800 dark:text-white border-l border-slate-200 dark:border-white/10 pl-1.5 ml-1">{formatIndianCurrency(entry.value)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4 mb-4 mt-2">
                    <div className="p-4 bg-slate-50/50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 flex flex-col items-center text-center">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider mb-1">Total Budget</p>
                        <p className="text-lg font-bold text-slate-800 dark:text-white">{formatIndianCurrency(totalBudget)}</p>
                    </div>
                    <div className="p-4 bg-slate-50/50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 flex flex-col items-center text-center">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider mb-1">Remaining</p>
                        <p className={`text-lg font-bold ${percentageSpent >= 80 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            {formatIndianCurrency(remaining)}
                        </p>
                    </div>
                </div>

                {/* Expandable History */}
                <div>
                    <button
                        onClick={() => setShowHistory(!showHistory)}
                        className="w-full flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 py-3 border-t border-slate-100 dark:border-white/5 transition-colors"
                    >
                        <span>VIEW EXPENSE BREAKDOWN</span>
                        {showHistory ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>

                    {showHistory && (
                        <div className="pt-2 space-y-3 animate-in slide-in-from-top-2 pb-2">
                            {budget.expenses && budget.expenses.length === 0 ? (
                                <p className="text-xs text-slate-400 text-center py-4 italic">No expenses recorded yet.</p>
                            ) : (
                                (budget.expenses || []).map(exp => (
                                    <div key={exp.id} className="flex justify-between items-center text-sm group p-2 hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm" style={{ backgroundColor: CATEGORY_COLORS[exp.category] || CATEGORY_COLORS['Other'] }}>
                                                {exp.category[0]}
                                            </div>
                                            <div>
                                                <div className="font-semibold text-slate-700 dark:text-slate-200">{exp.category}</div>
                                                <div className="text-[10px] text-slate-400">{exp.date} {exp.description && `• ${exp.description}`}</div>
                                            </div>
                                        </div>
                                        <div className="font-bold text-slate-800 dark:text-white">
                                            -{formatIndianCurrency(exp.amount)}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </GlassCard>

            {/* Add Expense Modal - Portaled to bypass stacking contexts */}
            {showExpenseModal && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setShowExpenseModal(false)} />
                    <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-5 border border-white/10 relative z-[10000] animate-in zoom-in-95 duration-200">
                        <div className="text-center">
                            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Add Expense</h3>
                            <p className="text-xs text-slate-500">Record a new transaction for {cropName}</p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block px-1">Category</label>
                                <select
                                    value={newExpense.category}
                                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value as ExpenseCategory })}
                                    className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium text-slate-700 dark:text-white"
                                >
                                    {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block px-1">Amount (₹)</label>
                                <input
                                    type="number"
                                    value={newExpense.amount}
                                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value === '' ? '' : Number(e.target.value) })}
                                    className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-bold text-lg text-slate-800 dark:text-white"
                                    placeholder="0"
                                />
                                {isOverBudget && (
                                    <div className="flex items-center gap-2 mt-2 text-xs text-rose-500 font-medium bg-rose-50 dark:bg-rose-900/20 p-2 rounded-lg">
                                        <AlertTriangle size={14} />
                                        Warning: This exceeds remaining budget!
                                    </div>
                                )}
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block px-1">Details (Optional)</label>
                                <input
                                    type="text"
                                    value={newExpense.description}
                                    onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                                    className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all text-sm"
                                    placeholder="e.g. Bought from Co-op"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block px-1">Date</label>
                                <input
                                    type="date"
                                    value={newExpense.date}
                                    onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                                    className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all text-sm"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setShowExpenseModal(false)} className="flex-1 py-3.5 text-slate-500 font-bold hover:bg-slate-50 dark:hover:bg-white/5 rounded-xl transition-colors">Cancel</button>
                            <button
                                onClick={handleAddExpense}
                                className={`flex-1 py-3.5 font-bold rounded-xl shadow-lg transition-all transform active:scale-95 ${isOverBudget ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/30 text-white' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/30 text-white'}`}
                            >
                                {isOverBudget ? 'Confirm Overspend' : 'Add Expense'}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};
