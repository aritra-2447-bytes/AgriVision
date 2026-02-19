
import React, { useState, useEffect, useRef } from 'react';
import { UserProfileData, SoilDetails, IrrigationType, FarmLocation, WeatherData } from '../types';
import { GlassCard } from './GlassCard';
import {
    MapPin,
    Sprout,
    Ruler,
    Loader2,
    User,
    Camera,
    Droplets,
    AlertTriangle,
    X,
    Check,
    RefreshCw,
    Save,
    Sparkles,
    LocateFixed,
    Pencil,
    CheckCircle2,
    Wifi,
    CloudSun,
    Phone,
    Globe,
    Upload,
    Image as ImageIcon,
    Signal,
    SignalLow,
    SignalHigh
} from 'lucide-react';
import { farmingApi } from '../services/api';
import { CameraComponent } from './CameraComponent';
import { toast } from 'sonner';


const COUNTRY_CODES = [
    { dial_code: '+1', iso: 'US', country: 'USA', flag: '🇺🇸' },
    { dial_code: '+91', iso: 'IN', country: 'India', flag: '🇮🇳' },
    { dial_code: '+44', iso: 'GB', country: 'UK', flag: '🇬🇧' },
    { dial_code: '+61', iso: 'AU', country: 'Australia', flag: '🇦🇺' },
];

interface UserProfileProps {
    initialProfile: UserProfileData | null;
    weather: WeatherData | null;
    soil: SoilDetails | null;
    activeCropNames?: string[];
    onSave: (updatedProfile: UserProfileData) => Promise<void>;
    onLocationUpdate: (lat: number, lon: number) => Promise<void>;
}

export const UserProfile: React.FC<UserProfileProps> = ({ initialProfile, weather, soil, activeCropNames = [], onSave, onLocationUpdate }) => {
    // Profile State
    const [profile, setProfile] = useState<UserProfileData | null>(initialProfile);
    const [availableCrops, setAvailableCrops] = useState<string[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    // UI State
    const [isLocating, setIsLocating] = useState(false);
    const [cropSearch, setCropSearch] = useState('');
    const [showCropDropdown, setShowCropDropdown] = useState(false);
    const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
    const [gpsError, setGpsError] = useState<string | null>(null);

    // Edit Modes
    const [isEditingName, setIsEditingName] = useState(false);
    const [isEditingPhone, setIsEditingPhone] = useState(false);

    // Temp Edit Values
    const [tempName, setTempName] = useState('');
    const [tempPhone, setTempPhone] = useState('');
    const [tempCountryCode, setTempCountryCode] = useState('+91');

    // Photo Modal State
    const [showPhotoModal, setShowPhotoModal] = useState(false);
    const [showCamera, setShowCamera] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (initialProfile) {
            setProfile(prev => {
                if (!prev) return initialProfile;

                // Respect parent updates if they are newer (only strict location updates)
                if (initialProfile.location && (!prev.location || initialProfile.location.timestamp > prev.location.timestamp)) {
                    return {
                        ...prev,
                        location: initialProfile.location,
                        address: initialProfile.address,
                        soilDetails: initialProfile.soilDetails,
                        soilType: initialProfile.soilType,
                        soilSource: initialProfile.soilSource
                    };
                }
                return prev;
            });

            if (!isEditingName) setTempName(initialProfile.name);
            if (!isEditingPhone) {
                // Smart Parse: Check if phone number already includes the country code (common from Onboarding)
                let cleanPhone = initialProfile.phoneNumber || '';
                let detectedCode = initialProfile.countryCode || '+91';

                // Try to find if the phone number starts with any known country code
                const matchedCode = COUNTRY_CODES.find(c => cleanPhone.startsWith(c.dial_code));

                if (matchedCode) {
                    detectedCode = matchedCode.dial_code;
                    cleanPhone = cleanPhone.replace(matchedCode.dial_code, '').trim();
                }

                setTempPhone(cleanPhone);
                setTempCountryCode(detectedCode);

                // Also update the profile state to reflected the clean split if it was messy
                if (cleanPhone !== initialProfile.phoneNumber) {
                    setProfile(prev => prev ? ({ ...prev, phoneNumber: cleanPhone, countryCode: detectedCode }) : null);
                }
            }
        }
        farmingApi.getAvailableCrops().then(setAvailableCrops);
    }, [initialProfile, isEditingName, isEditingPhone]);

    // Sync Soil Prop to Profile State without overwriting other fields
    useEffect(() => {
        if (soil) {
            setProfile(prev => {
                if (!prev) return null;
                return {
                    ...prev,
                    soilDetails: soil,
                    // Update text based texture if available from calculation
                    soilType: soil.texture || prev.soilType || 'Unknown',
                    soilSource: 'gps'
                };
            });
        }
    }, [soil]);

    // Auth State
    // Auth State removed

    // Handlers
    const handleInputChange = (field: keyof UserProfileData, value: any) => {
        setProfile(prev => prev ? ({ ...prev, [field]: value }) : null);
    };

    const saveName = () => {
        if (profile) {
            setProfile(prev => prev ? ({ ...prev, name: tempName }) : null);
            setIsEditingName(false);
        }
    };

    const savePhone = () => {
        if (profile) {
            const updatedProfile = {
                ...profile,
                phoneNumber: tempPhone,
                countryCode: tempCountryCode
            };
            setProfile(updatedProfile);
            setIsEditingPhone(false);

            // Trigger save immediately to persist changes
            onSave(updatedProfile);
        }
    };

    const handleSave = async () => {
        if (!profile) return;
        setIsSaving(true);
        await onSave(profile);
        setIsSaving(false);
    };

    const handleCameraCapture = (imageData: string) => {
        // Immediate State Update
        setProfile(prev => prev ? ({ ...prev, profileImage: imageData }) : null);
        setShowCamera(false);
        setShowPhotoModal(false);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const data = reader.result as string;
                // Immediate State Update
                setProfile(prev => prev ? ({ ...prev, profileImage: data }) : null);
                setShowPhotoModal(false);
            };
            reader.readAsDataURL(file);
        }
    };

    // GPS Handler - STRICT IMPLEMENTATION
    const handleGPSLocation = () => {
        if (isLocating) return; // Prevent double taps

        setIsLocating(true);
        setGpsError(null);
        setGpsAccuracy(null);

        // 1. Clear previous location state to indicate fresh fetch
        setProfile(prev => prev ? ({
            ...prev,
            location: undefined,
            address: "Acquiring satellite signal..."
        }) : null);

        if (!navigator.geolocation) {
            const msg = "Geolocation is not supported by your browser.";
            setGpsError(msg);
            setProfile(prev => prev ? ({ ...prev, address: "GPS Unavailable" }) : null);
            setIsLocating(false);
            return;
        }

        console.log("📡 Requesting High-Accuracy GPS...");

        // 2. Request Fresh Position (No Cache)
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const { latitude, longitude, accuracy } = pos.coords;
                console.log("📍 GPS Success:", latitude, longitude, "Accuracy:", accuracy, "m");

                setGpsAccuracy(accuracy);

                // 3. Immediate Local Update
                setProfile(prev => {
                    if (!prev) return null;
                    return {
                        ...prev,
                        location: {
                            latitude,
                            longitude,
                            accuracy,
                            timestamp: pos.timestamp,
                            source: 'gps'
                        },
                        address: "Pinpointing address..."
                    };
                });

                // 4. Trigger Parent Updates (System inputs, Reverse Geocode)
                // We pass the FRESH coordinates directly
                try {
                    await onLocationUpdate(latitude, longitude);
                } catch (e) {
                    console.error("Failed to sync farm context", e);
                    setGpsError("Location synced, but data fetch failed.");
                    setProfile(prev => prev ? ({
                        ...prev,
                        address: "Address unavailable. Tap Update to retry."
                    }) : null);
                } finally {
                    setIsLocating(false);
                }
            },
            (err) => {
                console.error("GPS Error:", err.code, err.message);
                setIsLocating(false);

                let msg = "Location unavailable.";
                if (err.code === 1) msg = "Location permission denied. Please enable in settings.";
                else if (err.code === 2) msg = "GPS signal unavailable.";
                else if (err.code === 3) msg = "Location request timed out.";

                setGpsError(msg);

                // 5. Ensure NO default location is set on error
                setProfile(prev => prev ? ({
                    ...prev,
                    location: undefined,
                    address: msg
                }) : null);
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0 // FORCE FRESH READING
            }
        );
    };

    if (!profile) return null;

    const filteredCrops = availableCrops.filter(c => c.toLowerCase().includes(cropSearch.toLowerCase()) && !profile.primaryCrops.includes(c));
    const hasSoilData = profile.soilDetails && profile.soilDetails.ph > 0;

    // Filter out crops that are already active/budgeted to prevent duplication
    const visibleProfileCrops = profile.primaryCrops.filter(c => !activeCropNames.includes(c));

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20 relative">

            {/* PHOTO MODAL */}
            {showPhotoModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl relative">
                        <button onClick={() => setShowPhotoModal(false)} className="absolute top-4 right-4 p-2 bg-slate-100 dark:bg-white/10 rounded-full"><X size={16} /></button>

                        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 text-center">Update Profile Photo</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <button onClick={() => { setShowCamera(true); setShowPhotoModal(false); }} className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 hover:bg-emerald-100 transition-colors">
                                <Camera size={32} className="text-emerald-600" />
                                <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Camera</span>
                            </button>
                            <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 hover:bg-blue-100 transition-colors">
                                <ImageIcon size={32} className="text-blue-600" />
                                <span className="text-sm font-bold text-blue-700 dark:text-blue-300">Gallery</span>
                            </button>
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                        </div>
                    </div>
                </div>
            )}

            {/* CAMERA OVERLAY */}
            {showCamera && (
                <CameraComponent
                    onCapture={handleCameraCapture}
                    onClose={() => setShowCamera(false)}
                    title="Update Profile Photo"
                    instructionText="Align your face within the frame"
                />
            )}

            {/* PROFILE HEADER */}
            <div className="flex flex-col items-center mb-6">
                <button onClick={() => setShowPhotoModal(true)} className="relative w-32 h-32 rounded-full border-4 border-white dark:border-slate-800 shadow-xl mb-4 group overflow-hidden bg-slate-200 dark:bg-slate-700 hover:scale-105 transition-transform">
                    {profile.profileImage ? (
                        <img src={profile.profileImage} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center"><User size={64} className="text-slate-400 dark:text-slate-500" /></div>
                    )}
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="text-white" size={24} />
                    </div>
                </button>

                {/* Name Edit */}
                {isEditingName ? (
                    <div className="flex items-center gap-2 mb-2 animate-in fade-in">
                        <input
                            type="text"
                            value={tempName}
                            onChange={(e) => setTempName(e.target.value)}
                            className="text-xl font-bold text-center bg-transparent border-b-2 border-emerald-500 focus:outline-none w-48"
                            autoFocus
                        />
                        <button onClick={saveName} className="p-1 bg-emerald-100 rounded-full text-emerald-600"><Check size={16} /></button>
                    </div>
                ) : (
                    <div className="flex items-center gap-2 mb-2 cursor-pointer group" onClick={() => { setIsEditingName(true); setTempName(profile.name); }}>
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">{profile.name}</h1>
                        <Pencil size={14} className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                )}

                {/* Phone Edit/Verify */}
                <div className="flex flex-col items-center">
                    {isEditingPhone ? (
                        <div className="flex items-center gap-2 animate-in fade-in bg-white dark:bg-white/5 p-2 rounded-lg shadow-sm border border-slate-200 dark:border-white/10 mt-2">
                            <select
                                value={tempCountryCode}
                                onChange={(e) => setTempCountryCode(e.target.value)}
                                className="bg-transparent text-sm font-bold text-slate-600 dark:text-slate-300 focus:outline-none"
                            >
                                {COUNTRY_CODES.map(c => <option key={c.iso} value={c.dial_code}>{c.flag} {c.dial_code}</option>)}
                            </select>
                            <input
                                type="tel"
                                value={tempPhone}
                                onChange={(e) => setTempPhone(e.target.value)}
                                className="w-32 bg-transparent border-b border-slate-300 focus:border-emerald-500 focus:outline-none text-sm font-medium dark:text-white"
                            />
                            <button onClick={savePhone} className="p-1.5 bg-emerald-600 rounded-full text-white"><Check size={14} /></button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 mt-2 group">
                            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 font-medium">
                                <span>{COUNTRY_CODES.find(c => c.dial_code === profile.countryCode)?.flag || <Globe size={14} />}</span>
                                <span>{profile.countryCode} {profile.phoneNumber}</span>
                            </div>
                            <button onClick={() => { setIsEditingPhone(true); setTempPhone(profile.phoneNumber); setTempCountryCode(profile.countryCode); }} className="p-1 hover:bg-slate-100 dark:hover:bg-white/10 rounded-full transition-colors">
                                <Pencil size={12} className="text-slate-400 group-hover:text-emerald-500" />
                            </button>
                        </div>
                    )}
                </div>
            </div>



            <div className="space-y-4">
                {/* Farm Location Card */}
                <GlassCard>
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">
                            <MapPin size={16} className="text-emerald-500" /> Farm Location
                        </div>
                        {gpsAccuracy && (
                            <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border ${gpsAccuracy < 20 ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
                                {gpsAccuracy < 20 ? <SignalHigh size={10} /> : <SignalLow size={10} />}
                                ±{Math.round(gpsAccuracy)}m
                            </div>
                        )}
                    </div>

                    <div className="flex gap-4 items-start">
                        <div className="flex-1 space-y-3 min-w-0">
                            {profile.location || isLocating ? (
                                <div>
                                    <h3 className={`font-bold text-base leading-tight ${gpsError ? 'text-rose-500' : 'text-slate-800 dark:text-white'}`}>
                                        {profile.address}
                                    </h3>
                                    {profile.location && (
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
                                            <span>Lat: {profile.location.latitude.toFixed(5)}</span>
                                            <span>Lon: {profile.location.longitude.toFixed(5)}</span>
                                        </div>
                                    )}

                                    {/* Unified Weather Display */}
                                    {weather && weather.current && (
                                        <div className="mt-3 flex items-center gap-3 bg-blue-50 dark:bg-blue-900/10 p-2 rounded-lg border border-blue-100 dark:border-blue-800/20">
                                            <CloudSun size={20} className="text-amber-500" />
                                            <div>
                                                <div className="text-xs font-bold text-slate-700 dark:text-blue-100">
                                                    {weather.current.condition}, {weather.current.temp}°C
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-sm text-slate-400 italic py-2">
                                    {gpsError ? <span className="text-rose-500 flex items-center gap-1"><AlertTriangle size={14} /> {gpsError}</span> : "No location set."}
                                </div>
                            )}
                        </div>

                        <button
                            onClick={handleGPSLocation}
                            disabled={isLocating}
                            className="flex flex-col items-center justify-center gap-1 w-20 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 text-emerald-600 border border-emerald-100 dark:border-emerald-800/30 active:scale-95 transition-transform"
                        >
                            {isLocating ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}
                            <span className="text-[9px] font-bold text-center">{isLocating ? 'Locating...' : 'Update\nGPS'}</span>
                        </button>
                    </div>
                </GlassCard>

                {/* Crops Selection */}
                <GlassCard>
                    <label className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mb-2 block">Primary Crops</label>

                    {visibleProfileCrops.length > 0 ? (
                        <div className="crop-chip-container mb-2">
                            {visibleProfileCrops.map(c => (
                                <span
                                    key={c}
                                    className="crop-chip flex items-center gap-1 cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-900/20 hover:text-rose-600 border hover:border-rose-200 transition-colors group"
                                    onClick={() => {
                                        if (confirm(`Remove ${c} from your crops?`)) {
                                            setProfile(prev => prev ? ({ ...prev, primaryCrops: prev.primaryCrops.filter(pc => pc !== c) }) : null);
                                        }
                                    }}
                                >
                                    {c} <X size={12} className="opacity-50 group-hover:opacity-100" />
                                </span>
                            ))}
                        </div>
                    ) : (
                        activeCropNames.length > 0 && <p className="text-xs text-slate-400 mb-3 italic">All crops are currently active on dashboard.</p>
                    )}

                    <input type="text" placeholder="Add crop..." className="w-full text-sm bg-transparent border-b border-slate-200 dark:border-white/10" onFocus={() => setShowCropDropdown(true)} onChange={(e) => setCropSearch(e.target.value)} />
                    {showCropDropdown && <div className="bg-white dark:bg-slate-800 border p-2 rounded-lg mt-1 max-h-40 overflow-auto">{filteredCrops.map(c => <div key={c} onClick={() => {
                        setProfile(prev => prev ? ({ ...prev, primaryCrops: [...prev.primaryCrops, c] }) : null);
                        setShowCropDropdown(false);
                    }} className="p-2 text-sm hover:bg-slate-100 dark:hover:bg-white/10">{c}</div>)}</div>}
                </GlassCard>

                {/* Crop Details */}
                <GlassCard>
                    <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">
                            <Sprout size={16} className="text-emerald-500" /> Crop Details
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Irrigation Type */}
                        <div>
                            <label className="text-[10px] text-slate-400 font-bold uppercase mb-1 block">Irrigation Type</label>
                            <div className="relative">
                                <select
                                    value={profile.irrigationType}
                                    onChange={(e) => handleInputChange('irrigationType', e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 py-2 pl-1 pr-6 text-sm font-bold text-slate-700 dark:text-white appearance-none focus:outline-none focus:border-emerald-500 rounded-none"
                                >
                                    <option value="Rain-fed">Rainfed</option>
                                    <option value="Borewell">Borewell</option>
                                    <option value="Canal Irrigation">Canal</option>
                                    <option value="Drip Irrigation">Drip</option>
                                    <option value="Sprinkler Irrigation">Sprinkler</option>
                                </select>
                                <Droplets size={14} className="absolute right-0 top-3 text-slate-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Sowing Date */}
                        <div>
                            <label className="text-[10px] text-slate-400 font-bold uppercase mb-1 block">Sowing Date</label>
                            <div className="relative">
                                <input
                                    type="date"
                                    value={profile.sowingDate ? profile.sowingDate.split('T')[0] : ''}
                                    onChange={(e) => handleInputChange('sowingDate', e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 py-1.5 pl-1 pr-2 text-sm font-bold text-slate-700 dark:text-white focus:outline-none focus:border-emerald-500 rounded-none"
                                />
                            </div>
                        </div>
                    </div>
                </GlassCard>

                {/* Soil Info - Safe Functional Updates */}
                <GlassCard>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-slate-500 dark:text-emerald-100/70 text-sm font-semibold uppercase tracking-wider">Soil Profile</h3>
                        <span className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${profile.soilSource === 'gps' && hasSoilData ? 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                            {profile.soilSource === 'gps' && hasSoilData ? <><Sparkles size={10} /> Live (250m)</> : 'Manual/Mock'}
                        </span>
                    </div>

                    {hasSoilData ? (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="metric-pill">
                                    <label className="text-[10px] text-slate-400 font-bold uppercase mb-1 block">Texture Type</label>
                                    <div className="text-sm font-bold text-slate-700 dark:text-white flex items-center gap-2">
                                        <Droplets size={14} className="text-blue-500" />
                                        {profile.soilType}
                                    </div>
                                </div>
                                <div className="metric-pill">
                                    <label className="text-[10px] text-slate-400 font-bold uppercase mb-1 block">pH Level</label>
                                    <div className="flex items-center gap-2">
                                        <div className={`w-2 h-2 rounded-full ${profile.soilDetails.ph < 5.5 ? 'bg-amber-500' : profile.soilDetails.ph > 7.5 ? 'bg-orange-500' : 'bg-emerald-500'}`} />
                                        <input
                                            type="number"
                                            step="0.1"
                                            value={profile.soilDetails.ph}
                                            onChange={(e) => setProfile(prev => prev ? ({ ...prev, soilDetails: { ...prev.soilDetails, ph: parseFloat(e.target.value) } }) : null)}
                                            className="w-full bg-transparent border-none p-0 text-sm font-bold text-slate-700 dark:text-white focus:outline-none"
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/5">
                                <label className="text-[10px] text-slate-400 font-bold uppercase mb-3 block">Chemical Composition</label>
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="bg-slate-50 dark:bg-white/5 p-3 rounded-2xl border border-slate-100 dark:border-white/5 flex flex-col items-center">
                                        <span className="text-[10px] font-black text-emerald-500 mb-1">NITROGEN</span>
                                        <span className="text-lg font-bold text-slate-700 dark:text-white">{Math.round(profile.soilDetails.nitrogen)}</span>
                                        <span className="text-[8px] text-slate-400">mg/kg</span>
                                    </div>
                                    <div className="bg-slate-50 dark:bg-white/5 p-3 rounded-2xl border border-slate-100 dark:border-white/5 flex flex-col items-center">
                                        <span className="text-[10px] font-black text-amber-500 mb-1">CLAY %</span>
                                        <span className="text-lg font-bold text-slate-700 dark:text-white">{Math.round(profile.soilDetails.clay)}%</span>
                                        <span className="text-[8px] text-slate-400">Content</span>
                                    </div>
                                    <div className="bg-slate-50 dark:bg-white/5 p-3 rounded-2xl border border-slate-100 dark:border-white/5 flex flex-col items-center">
                                        <span className="text-[10px] font-black text-blue-500 mb-1">ORG CARBON</span>
                                        <span className="text-lg font-bold text-slate-700 dark:text-white">{profile.soilDetails.organicCarbon}</span>
                                        <span className="text-[8px] text-slate-400">Percentage</span>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="py-6 text-center">
                            <div className="inline-flex justify-center items-center w-10 h-10 rounded-full bg-slate-100 dark:bg-white/5 mb-2">
                                <LocateFixed size={20} className="text-slate-400" />
                            </div>
                            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Soil data unavailable</p>
                            <p className="text-xs text-slate-400 mt-1 max-w-[200px] mx-auto">Update your GPS location to fetch regional soil analysis.</p>
                        </div>
                    )}
                </GlassCard>

                {/* Save Button */}
                <button onClick={handleSave} disabled={isSaving} className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/30 transition-all active:scale-95 flex items-center justify-center gap-2">
                    {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                    {isSaving ? 'Saving Changes...' : 'Save Profile'}
                </button>
            </div>

        </div >
    );
};
