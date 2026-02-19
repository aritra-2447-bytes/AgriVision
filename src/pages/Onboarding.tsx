
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { farmingApi } from '../../services/api';
import { GlassCard } from '../../components/GlassCard';
import { UserProfile } from '../../types';
import { Sprout, MapPin, Loader2, User, Phone, Ruler } from 'lucide-react';
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import CreatableSelect from 'react-select/creatable';
import { StylesConfig } from 'react-select';
import { toast } from 'sonner';

// Types for Select
interface Option { readonly value: string; readonly label: string; }

// Custom styles for React Select
const selectStyles: StylesConfig = {
    control: (base, state) => ({
        ...base,
        background: 'rgba(255, 255, 255, 0.5)',
        borderColor: state.isFocused ? '#10b981' : 'rgba(255, 255, 255, 0.1)',
        borderRadius: '0.75rem',
        padding: '0.2rem',
        boxShadow: state.isFocused ? '0 0 0 2px rgba(16, 185, 129, 0.2)' : 'none',
        ':hover': { borderColor: '#10b981' },
    }),
    menu: (base) => ({
        ...base,
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(10px)',
        borderRadius: '0.75rem',
        zIndex: 50,
    }),
    option: (base, state) => ({
        ...base,
        backgroundColor: state.isFocused ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
        color: state.isFocused ? '#059669' : 'inherit',
        cursor: 'pointer',
    }),
    input: (base) => ({ ...base, color: 'inherit', input: { opacity: '1 !important' } }),
    singleValue: (base) => ({ ...base, color: 'inherit' }),
};

const CROP_OPTIONS = [
    { value: 'Rice', label: 'Rice' }, { value: 'Winter Wheat', label: 'Winter Wheat' }, { value: 'Corn', label: 'Corn' },
    { value: 'Potato', label: 'Potato' }, { value: 'Cotton', label: 'Cotton' }, { value: 'Sugarcane', label: 'Sugarcane' },
];

const UNIT_OPTIONS = ['Acres', 'Hectares', 'Bigha', 'Sq. Meters'];

export const Onboarding: React.FC = () => {
    const navigate = useNavigate();

    // Form State
    const [name, setName] = useState('');
    const [phone, setPhone] = useState<string | undefined>();
    const [landSize, setLandSize] = useState('');
    const [landUnit, setLandUnit] = useState('Acres');
    const [cropsToGrow, setCropsToGrow] = useState<readonly Option[]>([]);
    const [previousCrops, setPreviousCrops] = useState<readonly Option[]>([]);

    // Logic State
    const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [isLoadingLocation, setIsLoadingLocation] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isInitializing, setIsInitializing] = useState(false);

    const handleLocationClick = () => {
        setIsLoadingLocation(true);
        if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
                    setIsLoadingLocation(false);
                    toast.success("Location detected successfully!");
                },
                (err) => {
                    console.error("Geolocation error:", err);
                    toast.error("Please allow location access in your browser.");
                    setIsLoadingLocation(false);
                }
            );
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        // Validation
        if (!location) { toast.error("Please detect your farm location."); return; }
        if (!name.trim() || !phone || !landSize) { toast.error("Please fill in all fields."); return; }

        setIsSubmitting(true);
        const toastId = toast.loading("Setting up your farm profile...");

        try {
            const profile: any = {
                name,
                phoneNumber: phone,
                location,
                cropsToGrow: cropsToGrow.map(c => c.value),
                previousCrops: previousCrops.map(c => c.value),
                landSize: { value: parseFloat(landSize), unit: landUnit },
                createdAt: new Date().toISOString()
            };

            await farmingApi.createUserProfile(profile);

            // Intelligence Sync
            try {
                const { address, soilData } = await farmingApi.syncLocationAndSoilIntelligence(
                    "default_user",
                    location.lat,
                    location.lng,
                    profile.cropsToGrow
                );

                await farmingApi.updateUserProfile({
                    ...profile,
                    phoneNumber: phone,
                    location: { latitude: location.lat, longitude: location.lng, accuracy: 0, timestamp: Date.now(), source: 'gps' },
                    address: address,
                    farmSize: `${profile.landSize.value} ${profile.landSize.unit}`,
                    primaryCrops: profile.cropsToGrow,
                    soilType: (soilData as any)?.texture || '',
                    soilSource: 'gps',
                    soilDetails: {
                        ph: (soilData as any)?.pH || 0,
                        organicCarbon: (soilData as any)?.organicCarbon || 0,
                        nitrogen: (soilData as any)?.nitrogen || 0,
                        phosphorus: 45,
                        potassium: 180,
                        clay: (soilData as any)?.clay || 0,
                        silt: (soilData as any)?.silt || 0,
                        sand: (soilData as any)?.sand || 0,
                        texture: (soilData as any)?.texture || 'Unknown',
                        confidence: 'Medium'
                    }
                });
            } catch (e) {
                console.warn("Intel sync failed", e);
            }


            toast.dismiss(toastId);
            toast.success("Profile created successfully!");
            setTimeout(() => {
                window.location.href = '/';
            }, 800);

        } catch (err: any) {
            console.error("Profile creation error:", err);
            toast.dismiss(toastId);
            toast.error(err.message || "Failed to create profile.");
            setIsSubmitting(false);
        }
    };

    if (isInitializing) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-slate-900">
                <Loader2 className="animate-spin text-emerald-500" size={48} />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-slate-900 p-4 font-sans relative overflow-hidden">
            {/* Background Decoration */}
            <div className="absolute inset-0 z-0 bg-cover bg-center opacity-20" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1625246333195-58197bd47d26?q=80&w=2560")' }} />

            <GlassCard className="w-full max-w-lg relative z-10 shadow-2xl border-emerald-500/20">
                <div className="text-center mb-8">
                    <div className="flex justify-center mb-4">
                        <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-full text-emerald-600">
                            <Sprout size={32} />
                        </div>
                    </div>
                    <h1 className="text-2xl font-bold dark:text-white">AgriVision Onboarding</h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Create your farm profile to get started.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2">
                            <User size={14} /> Farmer Name
                        </label>
                        <input
                            type="text" required disabled={isSubmitting}
                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-black/20 focus:ring-2 focus:ring-emerald-500 outline-none"
                            placeholder="John Doe"
                            value={name} onChange={e => setName(e.target.value)}
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2">
                            <Phone size={14} /> Phone
                        </label>
                        <PhoneInput
                            placeholder="Phone Number"
                            value={phone} onChange={setPhone}
                            defaultCountry="IN"
                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-black/20"
                        />
                    </div>



                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2">
                            <Ruler size={14} /> Land Size
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="number" required step="0.1" disabled={isSubmitting}
                                className="flex-1 p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-black/20 outline-none"
                                value={landSize} onChange={e => setLandSize(e.target.value)}
                            />
                            <select
                                value={landUnit} onChange={e => setLandUnit(e.target.value)}
                                className="w-1/3 p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-black/20 outline-none"
                            >
                                {UNIT_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">Target Crops (What are you growing?)</label>
                            <CreatableSelect
                                isMulti options={CROP_OPTIONS} styles={selectStyles}
                                value={cropsToGrow} onChange={(v) => setCropsToGrow(v as any)}
                                placeholder="Select or type crops..."
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">Last Crop (Previous harvest)</label>
                            <CreatableSelect
                                isMulti options={CROP_OPTIONS} styles={selectStyles}
                                value={previousCrops} onChange={(v) => setPreviousCrops(v as any)}
                                placeholder="Select or type crops..."
                            />
                        </div>
                    </div>

                    <button
                        type="button" onClick={handleLocationClick}
                        disabled={isLoadingLocation || isSubmitting}
                        className={`w-full p-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 text-sm
                        ${location ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-300 text-slate-500'}`}
                    >
                        {isLoadingLocation ? <Loader2 className="animate-spin" /> : <MapPin size={18} />}
                        {location ? `Verified: ${location.lat.toFixed(2)}, ${location.lng.toFixed(2)}` : "Verify GPS Location"}
                    </button>

                    <button
                        type="submit" disabled={isSubmitting || !location}
                        className="w-full py-4 bg-emerald-600 text-white font-bold rounded-xl shadow-lg hover:bg-emerald-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                    >
                        {isSubmitting ? <><Loader2 className="animate-spin" /> Processing...</> : "Start Monitoring"}
                    </button>
                </form>
            </GlassCard>


        </div>
    );
};