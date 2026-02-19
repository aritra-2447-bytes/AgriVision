import {
    Crop, FinancialData, Advisory, NotificationItem, WeatherData, UserProfileData,
    DailyForecast, StoredCrop, HistoryRecord, CropBudget, SoilDetails, SmartPrefillData,
    BudgetEstimates, HealthAnalysisResult, FarmLocation, SystemInput, FarmerInput,
    HistoricalCropData, MarketData, GovScheme, UserProfile, SoilData
} from '../types';

import { db, cleanFirestoreData } from '../src/lib/firebase';
import { collection, getDocs, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, query, where } from 'firebase/firestore';
import { soilApiService } from '../src/services/soilApiService';
import { locationService } from '../src/services/locationService';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// --- INTERNAL DATABASES (FIRESTORE) ---
export const DEFAULT_USER_ID = "default_user";

const getUserId = async () => {
    return DEFAULT_USER_ID;
};

const HISTORICAL_CROP_DB: Record<string, HistoricalCropData> = {
    'Wheat': { name: 'Wheat', durationDays: 120, waterRequirement: 'Medium', heatTolerance: 30, optimalPH: [6.0, 7.5] },
    'Soybeans': { name: 'Soybeans', durationDays: 100, waterRequirement: 'Medium', heatTolerance: 35, optimalPH: [6.0, 7.0] },
    'Corn': { name: 'Corn', durationDays: 110, waterRequirement: 'High', heatTolerance: 38, optimalPH: [5.8, 7.0] },
    'Rice': { name: 'Rice', durationDays: 150, waterRequirement: 'High', heatTolerance: 40, optimalPH: [5.5, 7.0] },
    'Cotton': { name: 'Cotton', durationDays: 160, waterRequirement: 'Medium', heatTolerance: 42, optimalPH: [5.8, 8.0] },
    'Sugarcane': { name: 'Sugarcane', durationDays: 365, waterRequirement: 'High', heatTolerance: 45, optimalPH: [6.5, 7.5] },
};

const MARKET_PRICES_DB: MarketData[] = [
    { cropName: 'Wheat', currentPrice: 2125, unit: 'Quintal', trend: 'up', lastUpdated: new Date().toISOString() },
    { cropName: 'Corn', currentPrice: 1950, unit: 'Quintal', trend: 'stable', lastUpdated: new Date().toISOString() },
    { cropName: 'Soybeans', currentPrice: 4200, unit: 'Quintal', trend: 'down', lastUpdated: new Date().toISOString() },
    { cropName: 'Rice', currentPrice: 2200, unit: 'Quintal', trend: 'up', lastUpdated: new Date().toISOString() }
];

const DEFAULT_USER_PROFILE: UserProfileData = {
    name: "Farmer", age: 30, countryCode: "+91", phoneNumber: "", address: "", farmSize: "0 Acres", experience: 5, farmType: "Mixed", irrigationType: "Rain-fed", sowingDate: new Date().toISOString(), primaryCrops: [], lastCropPlanted: "",
    soilType: "Unknown", soilSource: "manual",
    soilDetails: { ph: 0, organicCarbon: 0, nitrogen: 0, phosphorus: 0, potassium: 0, clay: 0, silt: 0, sand: 0, texture: 'Unknown', confidence: 'Low' }
};

// --- HELPER FUNCTIONS ---

const mapWeatherCode = (code: number): 'Sunny' | 'Cloudy' | 'Rain' | 'Storm' | 'Snow' | 'Fog' => {
    if (code === 0) return 'Sunny';
    if ([1, 2, 3].includes(code)) return 'Cloudy';
    if ([45, 48].includes(code)) return 'Fog';
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'Rain';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow';
    if ([95, 96, 99].includes(code)) return 'Storm';
    return 'Sunny';
};

const mapWeatherDescription = (code: number): string => {
    switch (code) {
        case 0: return 'Clear Sky';
        case 1: return 'Mainly Clear';
        case 2: return 'Partly Cloudy';
        case 3: return 'Overcast';
        case 45: return 'Fog';
        case 51: return 'Drizzle';
        case 61: return 'Rain';
        case 95: return 'Thunderstorm';
        default: return 'Moderate';
    }
};

const calculateSoilTexture = (sand: number, silt: number, clay: number): string => {
    if (clay >= 40) return 'Clay';
    if (sand >= 50) {
        if (clay >= 20) return 'Sandy Clay';
        return 'Sandy';
    }
    if (silt >= 50) return 'Silty';
    if (clay >= 27 && clay < 40 && sand < 20) return 'Silty Clay Loam';
    if (clay >= 27 && clay < 40 && sand >= 20 && sand <= 45) return 'Clay Loam';
    if (clay >= 27 && clay < 40 && sand > 45) return 'Sandy Clay Loam';
    return 'Loamy';
};

const estimateSoilMoisture = (weather: WeatherData | null, soil: SoilDetails | null): number => {
    if (!weather || !soil) return 50;
    let rainfallImpact = 0;
    if (weather.daily) rainfallImpact = (weather.daily[0]?.precipitation || 0) * 2;
    let evaporation = (weather.current.temp / 40) * 10;
    let retention = (soil.clay / 100) * 20;
    let estimated = 50 + rainfallImpact - evaporation + retention;
    return Math.max(0, Math.min(100, Math.round(estimated)));
};

const internalGetSoilData = async (userId: string): Promise<SoilData | null> => {
    try {
        const querySnapshot = await getDocs(query(collection(db, "soilData"), where("userId", "==", userId)));
        if (!querySnapshot.empty) {
            return querySnapshot.docs[0].data() as SoilData;
        }
        return null;
    } catch (e) {
        console.error("Error fetching soil data:", e);
        return null;
    }
};

export const farmingApi = {

    async fetchSystemInput(lat: number, lon: number, cropName?: string): Promise<SystemInput> {
        console.log(`[API] Fetching System Inputs for: ${lat}, ${lon}`);

        let weatherData: WeatherData | null = null;
        const weatherController = new AbortController();
        const weatherTimeout = setTimeout(() => weatherController.abort(), 4000); // 4s Timeout

        try {
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode,windspeed_10m_max&hourly=relativehumidity_2m,precipitation&timezone=auto`;
            const wRes = await fetch(weatherUrl, { signal: weatherController.signal });
            clearTimeout(weatherTimeout);

            if (wRes.ok) {
                const wData = await wRes.json();
                const current = wData.current_weather;
                const daily = wData.daily;
                weatherData = {
                    current: {
                        temp: current.temperature,
                        condition: mapWeatherCode(current.weathercode),
                        weatherCode: current.weathercode,
                        humidity: wData.hourly.relativehumidity_2m[new Date().getHours()] || 50,
                        windSpeed: current.windspeed,
                        description: mapWeatherDescription(current.weathercode)
                    },
                    daily: daily.time.map((t: string, i: number) => ({
                        day: new Date(t).toLocaleDateString('en-US', { weekday: 'short' }),
                        date: t,
                        temp: Math.round(daily.temperature_2m_max[i]),
                        minTemp: Math.round(daily.temperature_2m_min[i]),
                        condition: mapWeatherCode(daily.weathercode[i]),
                        humidity: 60,
                        windSpeed: daily.windspeed_10m_max[i],
                        rainChance: daily.precipitation_sum[i] > 0 ? Math.min(100, Math.round(daily.precipitation_sum[i] * 10)) : 0,
                        precipitation: daily.precipitation_sum[i]
                    })),
                    hourly: [],
                    lastUpdated: Date.now(),
                    source: 'Open-Meteo'
                };
            }
        } catch (e) {
            console.warn("Weather failed or timed out", e);
            clearTimeout(weatherTimeout);
        }

        let soilDetails: SoilDetails | null = null;
        const soilController = new AbortController();
        const soilTimeout = setTimeout(() => soilController.abort(), 4000); // 4s Timeout

        try {
            const sRes = await fetch(`https://rest.isric.org/soilgrids/v2.0/properties/query?lat=${lat}&lon=${lon}&property=phh2o&property=nitrogen&property=soc&property=clay&property=sand&property=silt&depth=0-5cm&value=mean`, { signal: soilController.signal });
            clearTimeout(soilTimeout);

            if (sRes.ok) {
                const data = await sRes.json();
                const getVal = (prop: string) => {
                    const layer = data.properties?.layers?.find((l: any) => l.name === prop);
                    return (layer?.depths?.[0]?.values['mean'] || 0) / 10;
                };
                const ph = getVal('phh2o');
                const clay = getVal('clay');
                const sand = getVal('sand');
                const silt = getVal('silt');
                const texture = calculateSoilTexture(sand, silt, clay);
                if (ph > 0) {
                    soilDetails = {
                        ph: parseFloat(ph.toFixed(1)),
                        nitrogen: getVal('nitrogen') * 10,
                        organicCarbon: getVal('soc'),
                        clay: Math.round(clay), sand: Math.round(sand), silt: Math.round(silt),
                        texture, confidence: 'Medium', phosphorus: 45, potassium: 180
                    };
                }
            }
        } catch (e) {
            console.warn("Soil fetch failed or timed out", e);
            clearTimeout(soilTimeout);
        }

        let fullSoilData: SoilData | null = null;
        // Always try to fetch for default user
        fullSoilData = await internalGetSoilData(DEFAULT_USER_ID);

        return {
            weather: weatherData,
            soil: soilDetails,
            fullSoilData,
            marketPrices: MARKET_PRICES_DB,
            historicalCropData: cropName ? (HISTORICAL_CROP_DB[cropName] || null) : null,
            govSchemes: [
                { id: 'gs1', name: 'PM-KISAN', description: 'Income support of ₹6000 per year', eligibility: 'All landholding farmers' },
                { id: 'gs2', name: 'Soil Health Card', description: 'Nutrient status reporting', eligibility: 'All farmers' }
            ],
            soilMoistureEstimate: estimateSoilMoisture(weatherData, soilDetails)
        };
    },

    generateInsights(farmer: FarmerInput, system: SystemInput): { advisories: Advisory[], notifications: NotificationItem[] } {
        const advisories: Advisory[] = [];
        const notifications: NotificationItem[] = [];
        const { weather, soil, fullSoilData, historicalCropData } = system;
        const { crop } = farmer;

        if (weather && weather.current.temp > 40) {
            notifications.push({
                id: 'alert-heat', type: 'warning', severity: 'high', title: 'Extreme Heat Alert',
                message: `Current temp ${weather.current.temp}°C exceeds safety thresholds. Protect seedlings.`,
                timestamp: new Date().toISOString(), read: false
            });
        }

        if (fullSoilData && fullSoilData.slopeEstimate > 15) {
            notifications.push({
                id: 'alert-slope', type: 'alert', severity: 'medium', title: 'Terrain Drainage Risk',
                message: `High slope (${fullSoilData.slopeEstimate}%) detected. Rapid water runoff likely. Consider terrace barriers.`,
                timestamp: new Date().toISOString(), read: false
            });
        }

        if (soil && crop && historicalCropData) {
            const [minPh, maxPh] = historicalCropData.optimalPH;
            if (soil.ph < minPh) {
                advisories.push({
                    id: 'adv-soil-acid', type: 'agronomy', title: 'Correct pH (Acidic)',
                    description: `Soil pH (${soil.ph}) is low. Apply lime to optimize for ${crop.name}.`
                });
            }
        }

        if (advisories.length === 0) {
            advisories.push({ id: 'adv-gen', type: 'general', title: 'Routine Care', description: 'Monitor for pests and maintain consistent hydration.' });
        }

        return { advisories, notifications };
    },

    async getFinancials(activeCrops: string[]): Promise<FinancialData> {
        const budgets: Record<string, CropBudget> = {};
        activeCrops.forEach(crop => {
            budgets[crop] = { cropName: crop, totalBudget: 0, spent: 0, remaining: 0, status: 'Safe', expenses: [] };
        });
        return { budgets };
    },

    async getBudgetEstimates(cropName: string, farmSizeStr: string): Promise<BudgetEstimates> {
        return {
            cropName,
            farmSize: farmSizeStr,
            tiers: {
                conservative: { label: "Low", amount: 10000, description: "Basic", colorClass: "bg-blue-50 dark:bg-blue-900/20 dark:text-blue-100" },
                standard: { label: "Standard", amount: 20000, description: "Normal", colorClass: "bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-100" },
                aggressive: { label: "High", amount: 30000, description: "Max", colorClass: "bg-purple-50 dark:bg-purple-900/20 dark:text-purple-100" }
            }
        };
    },

    async analyzeCropHealth(img: string): Promise<HealthAnalysisResult> {
        await delay(2000);
        return {
            diagnosis: "Healthy",
            status: "Healthy",
            confidence: 95,
            severity: "low",
            symptoms: [],
            recommendation: "No action needed.",
            date: new Date().toISOString()
        };
    },

    async getNotifications(): Promise<NotificationItem[]> {
        return [];
    },

    async getUserProfile(): Promise<UserProfileData> {
        try {
            const userId = await getUserId();
            const docRef = doc(db, "users", userId);
            const docSnap = await getDoc(docRef);
            return docSnap.exists() ? docSnap.data() as UserProfileData : DEFAULT_USER_PROFILE;
        } catch (e) { return DEFAULT_USER_PROFILE; }
    },

    async checkUserProfileExists(userId: string): Promise<boolean> {
        try {
            const docRef = doc(db, "users", userId);
            const docSnap = await getDoc(docRef);
            return docSnap.exists();
        } catch (e) { return false; }
    },

    async updateUserProfile(profile: UserProfileData): Promise<UserProfileData> {
        const userId = await getUserId();
        const docRef = doc(db, "users", userId);
        await setDoc(docRef, cleanFirestoreData(profile), { merge: true });
        return profile;
    },

    async createUserProfile(profile: UserProfile): Promise<void> {
        const userId = await getUserId();
        const docRef = doc(db, "users", userId);
        const finalProfile = {
            ...profile,
            id: userId,
            createdAt: new Date().toISOString()
        };
        await setDoc(docRef, cleanFirestoreData(finalProfile));
    },

    async saveSoilData(data: SoilData): Promise<void> {
        const q = query(collection(db, "soilData"), where("userId", "==", data.userId), where("lat", "==", data.lat), where("lng", "==", data.lng));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
            await updateDoc(doc(db, "soilData", snapshot.docs[0].id), cleanFirestoreData(data));
        } else {
            await addDoc(collection(db, "soilData"), cleanFirestoreData(data));
        }
    },

    async getSoilData(userId: string): Promise<SoilData | null> {
        return internalGetSoilData(userId);
    },

    async generateSoilAlerts(userId: string, soil: SoilData, selectedCrops: string[]): Promise<NotificationItem[]> {
        const alerts: NotificationItem[] = [];
        if (soil.pH < 5.5) alerts.push({ id: `ph-${Date.now()}`, type: 'warning', severity: 'high', title: 'Acidic Soil', message: 'pH is below 5.5.', timestamp: new Date().toISOString(), read: false });
        if (soil.nitrogen < 50) alerts.push({ id: `n-${Date.now()}`, type: 'warning', severity: 'medium', title: 'Low Nitrogen', message: 'N levels are low.', timestamp: new Date().toISOString(), read: false });
        for (const alert of alerts) await addDoc(collection(db, "soilAlerts"), cleanFirestoreData({ ...alert, userId }));
        return alerts;
    },

    async getCrops(): Promise<Crop[]> {
        const snap = await getDocs(collection(db, "crops"));
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as Crop));
    },

    async getStorehouseItems(): Promise<StoredCrop[]> {
        const snap = await getDocs(collection(db, "storehouse"));
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as StoredCrop));
    },

    async getHistoryRecords(): Promise<HistoryRecord[]> {
        const snap = await getDocs(collection(db, "history"));
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as HistoryRecord));
    },

    async getAvailableCrops(): Promise<string[]> {
        return Object.keys(HISTORICAL_CROP_DB);
    },

    async updateStoreItem(item: StoredCrop): Promise<StoredCrop> {
        const ref = doc(db, "storehouse", item.id);
        const { id, ...data } = item;
        await updateDoc(ref, cleanFirestoreData(data));
        return item;
    },

    async deleteStoreItem(itemId: string): Promise<void> {
        await deleteDoc(doc(db, "storehouse", itemId));
    },

    async addStoreItem(item: Omit<StoredCrop, 'id'>): Promise<StoredCrop> {
        const ref = await addDoc(collection(db, "storehouse"), cleanFirestoreData(item));
        return { id: ref.id, ...item };
    },

    async addHistoryRecord(record: Omit<HistoryRecord, 'id'>): Promise<HistoryRecord> {
        const ref = await addDoc(collection(db, "history"), cleanFirestoreData(record));
        return { id: ref.id, ...record };
    },

    async syncLocationAndSoilIntelligence(userId: string, lat: number, lng: number, crops?: string[]): Promise<{ address: string, soilData: SoilData | null }> {
        console.log(`[API] Syncing intelligence for ${userId} at ${lat}, ${lng}`);

        let address = "Unknown Location";
        try {
            // 1. Fetch Human Readable Location
            const readable = await locationService.getReadableLocation(lat, lng);
            address = readable.fullAddress;
            console.log("Address fetched:", address);
        } catch (e) {
            console.error("Address fetch failed:", e);
            address = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        }

        let soilData: SoilData | null = null;
        try {
            // 2. Fetch Soil Data (with performance check)
            const existingSoil = await this.getSoilData(userId);

            // If exists and location within ~100m, reuse
            if (existingSoil &&
                Math.abs(existingSoil.lat - lat) < 0.001 &&
                Math.abs(existingSoil.lng - lng) < 0.001) {
                console.log("[API] Reusing cached soil data for performance.");
                soilData = existingSoil;
            } else {
                soilData = await soilApiService.fetchFullSoilIntelligence(userId, lat, lng);
            }

            // 3. Save Both to Firestore
            // Save address regardless of soil success
            const userRef = doc(db, "users", userId);
            await setDoc(userRef, {
                address: address,
                location: {
                    latitude: lat,
                    longitude: lng,
                    accuracy: 0,
                    timestamp: Date.now(),
                    source: 'gps'
                }
            }, { merge: true });

            if (soilData) {
                await this.saveSoilData(soilData);
                // 4. Generate Alerts if crops provided AND soil data exists
                if (crops && crops.length > 0) {
                    await this.generateSoilAlerts(userId, soilData, crops);
                }
            }

            return { address, soilData };
        } catch (error) {
            console.log("Soil fetch failed but continuing");
            // If soil failed, we still try to save the location/address if we haven't already
            try {
                const userRef = doc(db, "users", userId);
                await setDoc(userRef, {
                    address: address,
                    location: {
                        latitude: lat,
                        longitude: lng,
                        accuracy: 0,
                        timestamp: Date.now(),
                        source: 'gps'
                    }
                }, { merge: true });
            } catch (dbError) { console.error("DB Save failed", dbError); }

            return { address, soilData: null };
        }
    }
};
