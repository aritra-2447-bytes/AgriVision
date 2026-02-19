import React, { useState } from 'react';
import { StoredCrop } from '../types';
import { GlassCard } from './GlassCard';
import {
  Package,
  Droplets,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Plus,
  Filter,
  X,
  Warehouse,
  Edit2,
  Trash2,
  Check,
} from 'lucide-react';

interface StorehouseProps {
  items: StoredCrop[];
  onAddItem: (item: Omit<StoredCrop, 'id'>) => void;
  onUpdateItem?: (item: StoredCrop) => void;
  onDeleteItem?: (itemId: string) => void;
}

export const Storehouse: React.FC<StorehouseProps> = ({ items, onAddItem, onUpdateItem, onDeleteItem }) => {
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<StoredCrop | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<StoredCrop | null>(null);
  const [filter, setFilter] = useState<'All' | 'High Risk'>('All');

  // Form State
  const [newItem, setNewItem] = useState<Partial<StoredCrop>>({
    cropName: '',
    quantity: 0,
    unit: 'Ton',
    storageType: 'Warehouse',
    moisture: 10,
    expectedPrice: 0,
    harvestDate: new Date().toISOString().split('T')[0]
  });

  const totalValue = items.reduce((acc, item) => acc + (item.quantity * item.expectedPrice), 0);
  const totalQuantity = items.reduce((acc, item) => acc + item.quantity, 0); // Simplified (mixed units in reality need conversion)
  const riskItems = items.filter(item => item.moisture > 14).length;

  const filteredItems = filter === 'All' ? items : items.filter(item => item.moisture > 14);

  const getRiskStatus = (moisture: number) => {
    if (moisture > 14) return { label: 'Risk', color: 'text-rose-500', bg: 'bg-rose-100 dark:bg-rose-900/30' };
    if (moisture > 12) return { label: 'Monitor', color: 'text-amber-500', bg: 'bg-amber-100 dark:bg-amber-900/30' };
    return { label: 'Safe', color: 'text-emerald-500', bg: 'bg-emerald-100 dark:bg-emerald-900/30' };
  };

  const handleSubmit = () => {
    if (newItem.cropName && newItem.quantity) {
      onAddItem(newItem as Omit<StoredCrop, 'id'>);
      setShowModal(false);
      // Reset form
      setNewItem({
        cropName: '',
        quantity: 0,
        unit: 'Ton',
        storageType: 'Warehouse',
        moisture: 10,
        expectedPrice: 0,
        harvestDate: new Date().toISOString().split('T')[0]
      });
    }
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Header Summary */}
      <GlassCard>
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Storehouse</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Inventory Status</p>
          </div>
          <div className={`px-3 py-1 rounded-full text-xs font-bold ${riskItems > 0 ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
            {riskItems > 0 ? `${riskItems} Items at Risk` : 'All Systems Good'}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 rounded-xl bg-white/40 dark:bg-white/5 border border-slate-100 dark:border-white/5">
            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">Total Value</div>
            <div className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-1">
              <TrendingUp size={16} className="text-emerald-500" />
              ₹{totalValue.toLocaleString()}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/40 dark:bg-white/5 border border-slate-100 dark:border-white/5">
            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">Total Stock</div>
            <div className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-1">
              <Package size={16} className="text-blue-500" />
              {totalQuantity.toLocaleString()} <span className="text-xs font-normal text-slate-400">Units</span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Toolbar */}
      <div className="flex justify-between items-center px-1">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === 'All' ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20' : 'bg-white/40 dark:bg-white/5 text-slate-600 dark:text-slate-300'}`}
          >
            All Crops
          </button>
          <button
            onClick={() => setFilter('High Risk')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === 'High Risk' ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20' : 'bg-white/40 dark:bg-white/5 text-slate-600 dark:text-slate-300'}`}
          >
            Risk Alerts
          </button>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full shadow-lg shadow-emerald-500/20 transition-transform active:scale-95"
        >
          <Plus size={20} />
        </button>
      </div>

      {/* Inventory List */}
      <div className="space-y-4">
        {filteredItems.map((item) => {
          const status = getRiskStatus(item.moisture);
          const daysStored = Math.floor((new Date().getTime() - new Date(item.harvestDate).getTime()) / (1000 * 3600 * 24));

          return (
            <GlassCard key={item.id} className="relative overflow-hidden group">
              <div className={`absolute top-0 left-0 w-1 h-full ${status.bg.replace('bg-', 'bg-').replace('/30', '')} opacity-100`}></div>

              <div className="flex justify-between items-start mb-3 pl-2">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-lg">{item.cropName}</h3>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Warehouse size={12} /> {item.storageType}
                  </div>
                </div>
                <div className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${status.bg} ${status.color}`}>
                  {item.moisture > 14 ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                  {status.label}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pl-2 mb-3">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-white/5">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Qty</div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{item.quantity} <span className="text-[10px]">{item.unit}</span></div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-white/5">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Moisture</div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{item.moisture}%</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-white/5">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Duration</div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{daysStored}d</div>
                </div>
              </div>

              <div className="flex justify-between items-center pl-2 pt-2 border-t border-slate-100 dark:border-white/5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Est. Price: <span className="text-emerald-600 dark:text-emerald-400 font-bold">₹{item.expectedPrice}</span>
                </div>
                <button onClick={() => { setSelectedItem(item); setIsEditing(false); }} className="text-xs text-blue-500 font-medium hover:text-blue-600">View Details</button>
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Add Item Modal */}
      {
        showModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto pb-safe-bottom">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white">Add Harvest</h3>
                <button onClick={() => setShowModal(false)} className="p-2 bg-slate-100 dark:bg-white/10 rounded-full"><X size={16} /></button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Crop Name</label>
                  <input type="text" value={newItem.cropName} onChange={e => setNewItem({ ...newItem, cropName: e.target.value })} className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500" placeholder="e.g. Wheat" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Quantity</label>
                    <input
                      type="number"
                      value={newItem.quantity === 0 ? '' : newItem.quantity}
                      onChange={e => setNewItem({ ...newItem, quantity: e.target.value === '' ? 0 : Number(e.target.value) })}
                      className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Unit</label>
                    <select value={newItem.unit} onChange={e => setNewItem({ ...newItem, unit: e.target.value as any })} className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500">
                      <option value="Ton">Ton</option>
                      <option value="Quintal">Quintal</option>
                      <option value="Kg">Kg</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Storage Type</label>
                  <select value={newItem.storageType} onChange={e => setNewItem({ ...newItem, storageType: e.target.value as any })} className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500">
                    <option value="Warehouse">Warehouse</option>
                    <option value="Cold Storage">Cold Storage</option>
                    <option value="Open Storage">Open Storage</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Moisture %</label>
                    <input
                      type="number"
                      value={newItem.moisture === 0 ? '' : newItem.moisture}
                      onChange={e => setNewItem({ ...newItem, moisture: e.target.value === '' ? 0 : Number(e.target.value) })}
                      className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Exp. Price</label>
                    <input
                      type="number"
                      value={newItem.expectedPrice === 0 ? '' : newItem.expectedPrice}
                      onChange={e => setNewItem({ ...newItem, expectedPrice: e.target.value === '' ? 0 : Number(e.target.value) })}
                      className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-emerald-500"
                      placeholder="0"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleSubmit}
                className="w-full py-3 mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-all"
              >
                Add to Inventory
              </button>
            </div>
          </div>
        )
      }
      {/* View Details Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl space-y-4 relative">
            <button onClick={() => { setSelectedItem(null); setIsEditing(false); setEditForm(null); }} className="absolute top-4 right-4 p-2 bg-slate-100 dark:bg-white/10 rounded-full hover:bg-slate-200 dark:hover:bg-white/20 transition-colors"><X size={16} /></button>

            {/* Edit Toggle */}
            {!isEditing && onUpdateItem && (
              <button
                onClick={() => { setIsEditing(true); setEditForm(selectedItem); }}
                className="absolute top-4 right-14 p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-100 rounded-full transition-colors"
              >
                <Edit2 size={16} />
              </button>
            )}

            {isEditing && editForm ? (
              <div className="space-y-4 pt-2">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white">Edit Details</h3>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Quantity</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={editForm.quantity}
                        onChange={e => setEditForm({ ...editForm, quantity: Number(e.target.value) })}
                        className="w-full p-2 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                      />
                      <span className="p-2 bg-slate-100 dark:bg-white/10 rounded-lg text-sm font-bold flex items-center">{editForm.unit}</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Moisture %</label>
                    <input
                      type="number"
                      value={editForm.moisture}
                      onChange={e => setEditForm({ ...editForm, moisture: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Exp. Price (₹)</label>
                    <input
                      type="number"
                      value={editForm.expectedPrice}
                      onChange={e => setEditForm({ ...editForm, expectedPrice: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button onClick={() => setIsEditing(false)} className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl">Cancel</button>
                  <button
                    onClick={() => {
                      if (onUpdateItem && editForm) {
                        onUpdateItem(editForm);
                        setSelectedItem(editForm); // Update selectedItem to reflect changes
                        setIsEditing(false);
                      }
                    }}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg"
                  >
                    Save Changes
                  </button>
                </div>
                {onDeleteItem && (
                  <button
                    onClick={() => {
                      if (confirm("Are you sure you want to delete this item?")) {
                        onDeleteItem(selectedItem.id);
                        setSelectedItem(null);
                      }
                    }}
                    className="w-full py-3 mt-2 text-rose-500 font-bold hover:bg-rose-50 rounded-xl flex items-center justify-center gap-2"
                  >
                    <Trash2 size={16} /> Delete Item
                  </button>
                )}
              </div>
            ) : (
              <>
                <div>
                  <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-1">{selectedItem.cropName}</h3>
                  <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <span className="bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded text-xs font-bold">{selectedItem.storageType}</span>
                    <span>• Harvested {selectedItem.harvestDate}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-2">
                  <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-xl">
                    <div className="text-xs text-slate-400 font-bold uppercase mb-1">Stock</div>
                    <div className="text-lg font-bold text-slate-700 dark:text-white">{selectedItem.quantity} <span className="text-sm font-normal">{selectedItem.unit}</span></div>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-xl">
                    <div className="text-xs text-slate-400 font-bold uppercase mb-1">Moisture</div>
                    <div className={`text-lg font-bold ${selectedItem.moisture > 14 ? 'text-rose-500' : 'text-emerald-500'}`}>{selectedItem.moisture}%</div>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-xl">
                    <div className="text-xs text-slate-400 font-bold uppercase mb-1">Value</div>
                    <div className="text-lg font-bold text-slate-700 dark:text-white">₹{selectedItem.expectedPrice.toLocaleString()}</div>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-xl">
                    <div className="text-xs text-slate-400 font-bold uppercase mb-1">Total Value</div>
                    <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">₹{(selectedItem.expectedPrice * selectedItem.quantity).toLocaleString()}</div>
                  </div>
                </div>

                {selectedItem.moisture > 14 && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900/30 rounded-xl flex items-start gap-3">
                    <AlertTriangle className="text-rose-500 shrink-0 mt-0.5" size={18} />
                    <div>
                      <div className="text-sm font-bold text-rose-700 dark:text-rose-300">High Moisture Alert</div>
                      <div className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                        Moisture content is above safe levels (14%). Consider drying or selling immediately to prevent spoilage.
                      </div>
                    </div>
                  </div>
                )}

                <button onClick={() => { setSelectedItem(null); setIsEditing(false); setEditForm(null); }} className="w-full py-3 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-white font-bold rounded-xl transition-colors">
                  Close
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div >
  );
};