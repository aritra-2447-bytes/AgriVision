import React, { useState, useEffect } from 'react';
import { farmingApi, DEFAULT_USER_ID } from '../../services/api';
import { locationService } from '../services/locationService';
import { DashboardState, StoredCrop, HistoryRecord, UserProfileData, Crop, FarmerInput, CropBudget } from '../../types';
import { GlassCard } from '../../components/GlassCard';
import { CropSelector } from '../../components/CropSelector';
import { BudgetChart } from '../../components/BudgetChart';
import { SuggestionList } from '../../components/SuggestionList';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { UserProfile } from '../../components/UserProfile';
import { ChatInterface } from '../../components/ChatInterface';
import { WeatherDetail } from '../../components/WeatherDetail';
import { Storehouse } from '../../components/Storehouse';
import { HistoryRecords } from '../../components/HistoryRecords';
import { NotificationPanel } from '../../components/NotificationPanel';
import { DoctorVisionModal } from '../../components/DoctorVisionModal';
import { SoilHealthCard } from '../../components/SoilHealthCard';
import {
    CloudSun,
    Bell,
    Home,
    Sprout,
    Warehouse,
    Bot,
    History as HistoryIcon,
    Droplets,
    Sun,
    Moon,
    User,
} from 'lucide-react';
import { toast } from 'sonner';
import { seedFirestore } from '../../src/lib/seedFirestore';
import { db } from '../../src/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

type Tab = 'home' | 'store' | 'ai' | 'history' | 'profile';

export const Dashboard: React.FC = () => {
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [activeTab, setActiveTab] = useState<Tab>('home');
    const [showWeatherModal, setShowWeatherModal] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showDoctorVision, setShowDoctorVision] = useState(false);

    // MAIN STATE: FARM INTELLIGENCE
    const [data, setData] = useState<DashboardState>({
        intelligence: {
            farmer: { location: null, crop: null, profile: null },
            system: { weather: null, soil: null, marketPrices: [], historicalCropData: null, govSchemes: [], soilMoistureEstimate: 50 },
            insights: { advisories: [], notifications: [], lastComputed: 0 }
        },
        crops: [],
        selectedCropId: null,
        financials: null,
        storehouse: [],
        history: [],
        isLoading: true,
        error: null,
    });

    // --- INITIALIZATION ---
    useEffect(() => {
        const init = async () => {
            // Safety timeout: If data loading takes > 8 seconds, force load to complete
            const safetyTimeout = new Promise(resolve => setTimeout(resolve, 8000));

            const loadData = async () => {
                try {
                    // Seed Firestore if needed (this also waits for auth internally now)
                    seedFirestore().catch(console.error);

                    const [crops, storehouse, history, apiProfile] = await Promise.all([
                        farmingApi.getCrops(),
                        farmingApi.getStorehouseItems(),
                        farmingApi.getHistoryRecords(),
                        farmingApi.getUserProfile()
                    ]);

                    // MIGRATION: Check if we need to migrate local storage data to Firestore
                    const storedName = localStorage.getItem('agri_user_name');
                    const storedPhoto = localStorage.getItem('agri_user_photo');

                    if (storedName || storedPhoto) {
                        // Migration logic skipped for now
                        // const userDocRef = doc(db, "users", DEFAULT_USER_ID);
                    }

                    // Construct Initial Farmer Input
                    const userProfile: UserProfileData = { ...apiProfile };
                    const farmerInput: FarmerInput = {
                        location: userProfile.location || null,
                        crop: userProfile.primaryCrops.length > 0 ? {
                            name: userProfile.primaryCrops[0],
                            landSize: parseFloat(userProfile.farmSize) || 0,
                            landUnit: 'Acres',
                            irrigationType: userProfile.irrigationType,
                            sowingDate: userProfile.sowingDate || new Date().toISOString()
                        } : null,
                        profile: userProfile
                    };

                    const lat = farmerInput.location?.latitude || 20.5937;
                    const lon = farmerInput.location?.longitude || 78.9629;
                    const cropName = farmerInput.crop?.name;

                    const systemInput = await farmingApi.fetchSystemInput(lat, lon, cropName);
                    const { advisories, notifications } = farmingApi.generateInsights(farmerInput, systemInput);
                    const financials = await farmingApi.getFinancials(userProfile.primaryCrops);

                    // improved default selection logic
                    let defaultCropId = null;
                    const firstPrimaryCrop = userProfile.primaryCrops[0];

                    if (firstPrimaryCrop) {
                        const matching = crops.find(c => c.name.toLowerCase() === firstPrimaryCrop.toLowerCase());
                        defaultCropId = matching ? matching.id : `temp-${firstPrimaryCrop}`;
                    } else if (crops.length > 0) {
                        defaultCropId = crops[0].id;
                    }

                    setData(prev => ({
                        ...prev,
                        intelligence: {
                            farmer: farmerInput,
                            system: systemInput,
                            insights: { advisories, notifications, lastComputed: Date.now() }
                        },
                        crops,
                        storehouse,
                        history,
                        financials,
                        selectedCropId: defaultCropId,
                        isLoading: false
                    }));

                } catch (err) {
                    console.error("App Initialization Error:", err);
                    setData(prev => ({ ...prev, isLoading: false, error: 'Failed to load data' }));
                }
            };

            // Race against timeout
            await Promise.race([loadData(), safetyTimeout]);

            // Ensure loading is false
            setData(prev => ({ ...prev, isLoading: false }));
        };
        init();
    }, []);

    // --- HANDLER: LOCATION UPDATE (GPS) ---
    const handleLocationUpdate = async (lat: number, lon: number) => {
        console.log("📍 [Dashboard] Updating Location Intelligence:", lat, lon);

        try {
            // Auth check removed
            // const user = await waitForAuthUser(auth);
            const user = { uid: DEFAULT_USER_ID }; // Mock user object for compatibility

            // 1. Immediate Address Update (Optimistic UI)
            let quickAddress = "Locating...";
            try {
                const readable = await locationService.getReadableLocation(lat, lon);
                quickAddress = readable.fullAddress;
                // Update Local State with address immediately
                setData(prev => {
                    if (!prev.intelligence.farmer.profile) return prev;
                    return {
                        ...prev,
                        intelligence: {
                            ...prev.intelligence,
                            farmer: {
                                ...prev.intelligence.farmer,
                                profile: { ...prev.intelligence.farmer.profile, address: quickAddress }
                            }
                        }
                    };
                });
            } catch (e) { console.error("Quick address fetch failed", e); }

            // 2. Trigger Automated Pipeline (Soil + DB Sync)
            const { address, soilData } = await farmingApi.syncLocationAndSoilIntelligence(
                user.uid,
                lat,
                lon,
                data.intelligence.farmer.profile?.primaryCrops
            );

            // 3. Update Local State with full intelligence
            setData(prev => {
                const newLocation = {
                    latitude: lat, longitude: lon, accuracy: 0, timestamp: Date.now(), source: 'gps' as const
                };

                // Safety check for soilData
                const soilUpdate = soilData ? {
                    soilType: soilData.texture,
                    soilSource: 'gps' as const,
                    soilDetails: {
                        ph: soilData.pH,
                        organicCarbon: soilData.organicCarbon,
                        nitrogen: soilData.nitrogen,
                        phosphorus: 45,
                        potassium: 180,
                        clay: soilData.clay,
                        silt: soilData.silt,
                        sand: soilData.sand,
                        texture: soilData.texture,
                        confidence: 'Medium' as const
                    }
                } : {};

                const updatedProfile: UserProfileData = prev.intelligence.farmer.profile ? {
                    ...prev.intelligence.farmer.profile,
                    location: newLocation,
                    address: address || quickAddress, // Use API address or fallback to quick one
                    ...soilUpdate
                } : prev.intelligence.farmer.profile as any;

                const newFarmerInput: FarmerInput = {
                    ...prev.intelligence.farmer,
                    location: newLocation,
                    profile: updatedProfile
                };

                // Re-fetch system input for weather/other data if needed, or update from soilData
                return {
                    ...prev,
                    intelligence: {
                        ...prev.intelligence,
                        farmer: newFarmerInput,
                        system: {
                            ...prev.intelligence.system,
                            fullSoilData: soilData || prev.intelligence.system.fullSoilData, // Keep old if new is null
                            soil: updatedProfile.soilDetails // Normalized for UI
                        }
                    }
                };
            });

        } catch (e) {
            console.error("Dashboard location update failed:", e);
        }
    };

    // --- HANDLER: PROFILE UPDATE ---
    const handleProfileUpdate = async (updatedProfile: UserProfileData) => {
        // 2. Persist to API
        const savedProfile = await farmingApi.updateUserProfile(updatedProfile);

        // 3. Prepare System Updates
        const lat = savedProfile.location?.latitude || 0;
        const lon = savedProfile.location?.longitude || 0;
        const cropName = savedProfile.primaryCrops[0];

        // Fetch new system input based on new profile location/crop
        const newSystemInput = await farmingApi.fetchSystemInput(lat, lon, cropName);

        // 4. Atomic State Update
        setData(prev => {
            const prevFarmer = prev.intelligence.farmer;

            // Construct updated crop logic (preserving existing data where possible)
            let updatedCrop = prevFarmer.crop;
            if (savedProfile.primaryCrops.length > 0) {
                const newCropName = savedProfile.primaryCrops[0];
                updatedCrop = {
                    ...(prevFarmer.crop || {
                        landSize: parseFloat(savedProfile.farmSize) || 0,
                        landUnit: 'Acres',
                        sowingDate: new Date().toISOString()
                    }),
                    name: newCropName,
                    irrigationType: savedProfile.irrigationType,
                    sowingDate: savedProfile.sowingDate || prevFarmer.crop?.sowingDate || new Date().toISOString()
                };
            }

            const newFarmerInput: FarmerInput = {
                ...prevFarmer,
                profile: savedProfile,
                crop: updatedCrop
            };

            // Re-calculate insights with consistent data
            const { advisories, notifications } = farmingApi.generateInsights(newFarmerInput, newSystemInput);

            // Sync financials: Ensure every primary crop has a budget object (preventing missing budget buttons)
            const currentBudgets = prev.financials?.budgets || {};
            const updatedBudgets: Record<string, CropBudget> = {};
            savedProfile.primaryCrops.forEach(cropName => {
                updatedBudgets[cropName] = currentBudgets[cropName] || {
                    cropName,
                    totalBudget: 0,
                    spent: 0,
                    remaining: 0,
                    status: 'Safe',
                    expenses: []
                };
            });

            return {
                ...prev,
                intelligence: {
                    ...prev.intelligence,
                    farmer: newFarmerInput,
                    system: {
                        ...prev.intelligence.system,
                        ...newSystemInput
                    },
                    insights: { advisories, notifications, lastComputed: Date.now() }
                },
                financials: { budgets: updatedBudgets }
            };
        });
    };

    // UI Helpers
    const handleCropSelect = (id: string) => setData(prev => ({ ...prev, selectedCropId: id }));

    const handleAddStoreItem = async (item: Omit<StoredCrop, 'id'>) => {
        try {
            const newItem = await farmingApi.addStoreItem(item);
            setData(prev => ({ ...prev, storehouse: [newItem, ...prev.storehouse] }));
        } catch (e) {
            console.error("Failed to add store item", e);
        }
    };

    const handleUpdateStoreItem = async (updatedItem: StoredCrop) => {
        try {
            await farmingApi.updateStoreItem(updatedItem);
            setData(prev => ({
                ...prev,
                storehouse: prev.storehouse.map(item => item.id === updatedItem.id ? updatedItem : item)
            }));
        } catch (e) {
            console.error("Failed to update store item", e);
        }
    };

    const handleDeleteStoreItem = async (itemId: string) => {
        // Optimistically handle invalid/ghost items
        if (!itemId) {
            toast.warning("Removed invalid item from list");
            setData(prev => ({
                ...prev,
                storehouse: prev.storehouse.filter(item => item.id !== itemId)
            }));
            return;
        }

        const toastId = toast.loading("Removing item...");
        try {
            await farmingApi.deleteStoreItem(itemId);
            setData(prev => ({
                ...prev,
                storehouse: prev.storehouse.filter(item => item.id !== itemId)
            }));
            toast.dismiss(toastId);
            toast.success("Item removed from storehouse");
        } catch (e: any) {
            console.error("Failed to delete store item", e);
            toast.dismiss(toastId);

            // Handle "not found" or "invalid ref" errors by cleaning up the UI
            if (e.message?.includes("Invalid document") || e.code === "not-found" || e.code === "permission-denied") {
                toast.warning("Synced list with database");
                setData(prev => ({
                    ...prev,
                    storehouse: prev.storehouse.filter(item => item.id !== itemId)
                }));
            } else {
                toast.error(`Delete failed: ${e.message}`);
            }
        }
    };

    const handleAddHistoryRecord = async (record: Omit<HistoryRecord, 'id'>) => {
        try {
            const newRecord = await farmingApi.addHistoryRecord(record);
            setData(prev => ({ ...prev, history: [newRecord, ...prev.history] }));
        } catch (e) {
            console.error("Failed to add history record", e);
        }
    };

    const handleMoveToStore = async (crop: Crop) => {
        try {
            // 1. Add to Storehouse (Implicitly harvests)
            const newItem = await farmingApi.addStoreItem({
                cropName: crop.name,
                harvestDate: new Date().toISOString(),
                quantity: 0,
                unit: 'Kg',
                storageType: 'Warehouse',
                moisture: 0,
                expectedPrice: 0,
                notes: `Moved from active fields`
            });

            // 2. Remove from Primary Crops in Profile
            const profile = data.intelligence.farmer.profile;
            if (profile) {
                const updatedCrops = profile.primaryCrops.filter(c => c !== crop.name);
                const updatedProfile = { ...profile, primaryCrops: updatedCrops };

                await farmingApi.updateUserProfile(updatedProfile);

                // 3. Update Global State
                setData(prev => {
                    const newBudgets = { ...prev.financials?.budgets || {} };
                    delete newBudgets[crop.name];

                    // Select another crop if the one removed was selected
                    let nextSelectedId = prev.selectedCropId;
                    if (prev.selectedCropId === crop.id) {
                        nextSelectedId = updatedCrops.length > 0
                            ? (prev.crops.find(c => c.name === updatedCrops[0])?.id || null)
                            : null;
                    }

                    return {
                        ...prev,
                        intelligence: {
                            ...prev.intelligence,
                            farmer: { ...prev.intelligence.farmer, profile: updatedProfile }
                        },
                        financials: prev.financials ? { ...prev.financials, budgets: newBudgets } : null,
                        storehouse: [newItem, ...prev.storehouse],
                        selectedCropId: nextSelectedId
                    };
                });
            }
        } catch (e) {
            console.error("Move to storehouse failed", e);
        }
    };

    // Deletes crop from active profile
    const handleDeleteActiveCrop = async (crop: Crop) => {
        try {
            // Remove from profile
            const currentProfile = data.intelligence.farmer.profile;
            if (!currentProfile) return;

            const updatedCrops = currentProfile.primaryCrops.filter(c => c !== crop.name);
            const updatedProfile = { ...currentProfile, primaryCrops: updatedCrops };

            await farmingApi.updateUserProfile(updatedProfile);

            setData(prev => ({
                ...prev,
                intelligence: {
                    ...prev.intelligence,
                    farmer: { ...prev.intelligence.farmer, profile: updatedProfile }
                },
                selectedCropId: prev.selectedCropId === crop.id ? (updatedCrops[0] ? (data.crops.find(c => c.name === updatedCrops[0])?.id || `temp-${updatedCrops[0]}`) : null) : prev.selectedCropId
            }));

            toast.success(`${crop.name} removed from active fields`);
        } catch (e: any) {
            console.error("Failed to remove active crop", e);
            toast.error(`Failed to remove crop: ${e.message}`);
        }
    }

    const toggleTheme = () => setIsDarkMode(!isDarkMode);

    const primaryCrops = data.intelligence.farmer.profile?.primaryCrops || [];
    const activeFieldCrops = primaryCrops.map(cropName => {
        const found = data.crops.find(c => c.name.trim().toLowerCase() === cropName.trim().toLowerCase());
        const budget = data.financials?.budgets[cropName];
        const hasBudget = !!(budget && budget.totalBudget > 0);

        if (found) return { ...found, hasBudget };

        // Fallback for crops in profile but missing from master DB
        return {
            id: `temp-${cropName}`,
            name: cropName,
            variety: 'Standard Variety',
            icon: '🌱',
            stage: 'Seeding',
            healthScore: 100,
            hasBudget
        } as Crop & { hasBudget: boolean };
    });

    // Fix: Look in activeFieldCrops first because that's what is displayed (handles temp crops)
    const selectedCrop = activeFieldCrops.find(c => c.id === data.selectedCropId) || data.crops.find(c => c.id === data.selectedCropId);
    const currentCropName = selectedCrop ? selectedCrop.name : null;
    const currentBudget = (data.financials && currentCropName) ? data.financials.budgets[currentCropName] : null;
    const unreadCount = data.intelligence.insights.notifications.filter(n => !n.read).length;

    const renderContent = () => {
        if (activeTab === 'home') {
            return data.isLoading ? <div className="mt-20"><LoadingSpinner /></div> : (
                <>
                    <CropSelector
                        crops={activeFieldCrops}
                        selectedId={data.selectedCropId}
                        onSelect={(id) => setData(prev => ({ ...prev, selectedCropId: id }))}
                        onMoveToStore={handleMoveToStore}
                        onRemove={handleDeleteActiveCrop}
                    />                <div className="px-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <BudgetChart budget={currentBudget} cropName={currentCropName} onUpdate={() => setData(prev => ({ ...prev }))} />
                        <SuggestionList suggestions={data.intelligence.insights.advisories} />
                    </div>
                </>
            );
        }
        if (activeTab === 'profile') return <div className="px-6 py-4">
            <UserProfile
                initialProfile={data.intelligence.farmer.profile}
                weather={data.intelligence.system.weather}
                soil={data.intelligence.system.soil}
                activeCropNames={activeFieldCrops.map(c => c.name)}
                onSave={handleProfileUpdate}
                onLocationUpdate={handleLocationUpdate}
            />
        </div>;
        if (activeTab === 'ai') return <div className="h-full"><ChatInterface context={data.intelligence.system} /></div>;
        if (activeTab === 'store') return <div className="px-6 py-4"><Storehouse items={data.storehouse} onAddItem={handleAddStoreItem} onUpdateItem={handleUpdateStoreItem} onDeleteItem={handleDeleteStoreItem} /></div>;
        if (activeTab === 'history') return <div className="px-6 py-4"><HistoryRecords records={data.history} onAddRecord={handleAddHistoryRecord} /></div>;
        return null;
    };

    return (
        <div className={`${isDarkMode ? 'dark' : ''} transition-colors duration-500`}>
            <div className="min-h-screen flex justify-center bg-stone-50 dark:bg-slate-900">
                <div className="w-full max-w-md h-[100dvh] relative font-sans text-slate-800 dark:text-white bg-stone-50 dark:bg-slate-900 selection:bg-emerald-500/30 overflow-hidden flex flex-col shadow-2xl">
                    <div className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat transition-all duration-700 opacity-60 dark:opacity-40 pointer-events-none" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1625246333195-58197bd47d26?q=80&w=2560&auto=format&fit=crop")' }} />
                    <div className="absolute inset-0 z-0 bg-emerald-50/70 dark:bg-slate-900/80 backdrop-blur-[1px] transition-all duration-500 pointer-events-none" />
                    <div className="absolute top-0 inset-x-0 h-72 bg-gradient-to-b from-teal-100/90 via-emerald-50/60 to-transparent dark:from-emerald-950/90 dark:via-slate-900/60 dark:to-transparent z-10 pointer-events-none transition-all duration-500" />

                    <div className={`relative z-10 flex-1 ${activeTab === 'ai' ? 'h-full overflow-hidden' : 'scroll-y-native scrollbar-hide'}`}>
                        <header className="px-6 pt-12 pb-2 relative z-20">
                            <div className="flex justify-between items-center mb-6">
                                <button onClick={() => setActiveTab('profile')} className="flex items-center gap-3 focus:outline-none group">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 shadow-lg shadow-emerald-500/20 group-active:scale-95 transition-transform flex items-center justify-center overflow-hidden border-2 border-white dark:border-slate-800">
                                        <User size={24} className="text-white" />
                                    </div>
                                    <div className="text-left">
                                        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
                                            Good Morning, {data.intelligence.farmer.profile?.name || 'Farmer'}
                                        </h1>
                                    </div>
                                </button>
                                <div className="flex gap-3">
                                    <button onClick={toggleTheme} className="p-2 rounded-full bg-white/40 dark:bg-white/10 hover:bg-white/60 dark:hover:bg-white/20 transition-all border border-white/40 dark:border-white/10 backdrop-blur-md shadow-sm">
                                        {isDarkMode ? <Sun size={20} className="text-amber-300" /> : <Moon size={20} className="text-indigo-600" />}
                                    </button>
                                    <button onClick={() => setShowNotifications(true)} className="relative p-2 rounded-full bg-white/40 dark:bg-white/10 hover:bg-white/60 dark:hover:bg-white/20 transition-all border border-white/40 dark:border-white/10 backdrop-blur-md shadow-sm">
                                        <Bell size={20} className="text-slate-700 dark:text-white" />
                                        {unreadCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border border-white dark:border-slate-900"></span>}
                                    </button>
                                </div>
                            </div>

                            {activeTab === 'home' && (
                                data.intelligence.system.weather ? (
                                    <button onClick={() => setShowWeatherModal(true)} className="w-full text-left transition-transform active:scale-95 focus:outline-none">
                                        <GlassCard className="flex items-center justify-between !py-3 !px-4 border-emerald-100/50 dark:border-white/10 animate-in fade-in slide-in-from-top-2 hover:bg-white/70 dark:hover:bg-white/10" noPadding>
                                            <div className="flex items-center gap-3">
                                                <CloudSun className="text-amber-500 dark:text-amber-400" size={24} />
                                                <div>
                                                    <div className="text-xl font-bold leading-none text-slate-800 dark:text-white">{data.intelligence.system.weather.current.temp}°C</div>
                                                    <div className="text-[10px] text-slate-500 dark:text-slate-300 uppercase tracking-wider font-semibold">{data.intelligence.system.weather.current.condition}</div>
                                                </div>
                                            </div>
                                            <div className="h-8 w-[1px] bg-emerald-200 dark:bg-white/10"></div>
                                            <div className="flex gap-6 text-xs">
                                                <div className="flex flex-col items-center">
                                                    <span className="text-slate-500 dark:text-white/50 mb-0.5">Humidity</span>
                                                    <span className="font-medium text-slate-700 dark:text-white flex items-center gap-1"><Droplets size={10} className="text-sky-500 dark:text-sky-400" /> {data.intelligence.system.weather.current.humidity}%</span>
                                                </div>
                                                <div className="flex flex-col items-center">
                                                    <span className="text-slate-500 dark:text-white/50 mb-0.5">Wind</span>
                                                    <span className="font-medium text-slate-700 dark:text-white">{data.intelligence.system.weather.current.windSpeed} km/h</span>
                                                </div>
                                            </div>
                                        </GlassCard>
                                    </button>
                                ) : <div className="h-16 animate-pulse bg-white/40 dark:bg-white/5 rounded-xl"></div>
                            )}


                        </header>

                        <main className={activeTab === 'ai' ? 'h-full' : 'pb-24'}>{renderContent()}</main>
                    </div>

                    <nav className="absolute bottom-0 w-full z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-emerald-100 dark:border-white/5 pb-safe">
                        <div className="flex justify-around items-center py-4 px-2">
                            <button onClick={() => setActiveTab('home')} className={`flex flex-col items-center gap-1 w-16 transition-colors ${activeTab === 'home' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}><Home size={22} strokeWidth={activeTab === 'home' ? 2.5 : 2} /><span className="text-[10px] font-medium">Home</span></button>
                            <button onClick={() => setActiveTab('store')} className={`flex flex-col items-center gap-1 w-16 transition-colors ${activeTab === 'store' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}><Warehouse size={22} strokeWidth={activeTab === 'store' ? 2.5 : 2} /><span className="text-[10px] font-medium">Store</span></button>
                            <div className="w-12"></div>
                            <button onClick={() => setActiveTab('ai')} className={`flex flex-col items-center gap-1 w-16 transition-colors ${activeTab === 'ai' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}><Bot size={22} strokeWidth={activeTab === 'ai' ? 2.5 : 2} /><span className="text-[10px] font-medium">AI Assist</span></button>
                            <button onClick={() => setActiveTab('history')} className={`flex flex-col items-center gap-1 w-16 transition-colors ${activeTab === 'history' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}><HistoryIcon size={22} strokeWidth={activeTab === 'history' ? 2.5 : 2} /><span className="text-[10px] font-medium">History</span></button>
                        </div>
                        <button onClick={() => setShowDoctorVision(true)} className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white p-4 rounded-full shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all hover:scale-105 active:scale-95 flex items-center justify-center border-4 border-emerald-50 dark:border-slate-800 z-40"><Sprout size={32} strokeWidth={1.5} /></button>
                    </nav>

                    {showWeatherModal && data.intelligence.system.weather && <WeatherDetail weather={data.intelligence.system.weather} locationName={data.intelligence.farmer.profile?.address || "Unknown"} onClose={() => setShowWeatherModal(false)} isGlobalDarkMode={isDarkMode} />}
                    {showNotifications && <NotificationPanel notifications={data.intelligence.insights.notifications} onClose={() => setShowNotifications(false)} />}
                    {showDoctorVision && <DoctorVisionModal onClose={() => setShowDoctorVision(false)} />}
                </div>
            </div>
        </div>
    );
};
