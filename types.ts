
// Domain Models

export interface Crop {
  id: string;
  name: string;
  variety: string;
  icon: string; // URL or identifier
}

export interface UserProfile {
  id?: string;
  name: string;
  phone: string;
  // We store the structured land size now
  landSize: {
    value: number;
    unit: string;
  };
  cropsToGrow: string[];
  previousCrops: string[];
  gpsLocation: {
    lat: number;
    lng: number;
  };
  createdAt: string;
}


export interface CurrentWeather {
  temp: number;
  condition: 'Sunny' | 'Cloudy' | 'Rain' | 'Storm' | 'Snow' | 'Fog';
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  description: string;
}

export interface DailyForecast {
  day: string;
  date: string;
  temp: number; // Max temp
  minTemp: number;
  condition: 'Sunny' | 'Cloudy' | 'Rain' | 'Storm' | 'Snow' | 'Fog';
  humidity: number;
  windSpeed: number;
  rainChance: number;
  precipitation: number;
}

export interface WeatherData {
  current: CurrentWeather;
  daily: DailyForecast[];
  hourly: any[];
  lastUpdated: number;
  source: 'Open-Meteo';
}

export interface SoilDetails {
  ph: number;
  organicCarbon: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  clay: number;
  silt: number;
  sand: number;
  cec?: number; // Cation Exchange Capacity
  soilTypeWRB?: string; // World Reference Base classification
  texture?: string;
  confidence?: 'High' | 'Medium' | 'Low';
}

export interface SoilData {
  userId: string;
  lat: number;
  lng: number;
  pH: number;
  nitrogen: number;
  organicCarbon: number;
  cec: number;
  clay: number;
  sand: number;
  silt: number;
  texture: string;
  soilTypeWRB: string;
  elevation: number;
  slopeEstimate: number;
  createdAt: string; // ISO String
}


export type IrrigationType = 'Drip Irrigation' | 'Sprinkler Irrigation' | 'Canal Irrigation' | 'Borewell' | 'Rain-fed' | 'Terras Irrigation' | 'Mixed';

export interface FarmLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  source: 'gps' | 'manual';
  village?: string; // New field for village name
}

// --------------------------------------------------------
// 1️⃣ FARMER INPUT STRUCTURE
// --------------------------------------------------------
export interface FarmerInput {
  location: FarmLocation | null;
  crop: {
    name: string;
    landSize: number;
    landUnit: 'Acres' | 'Hectares';
    irrigationType: IrrigationType;
    sowingDate: string; // ISO Date
  } | null;
  profile: UserProfileData | null; // Legacy profile data wrapper
}

// --------------------------------------------------------
// 2️⃣ SYSTEM INPUT STRUCTURE
// --------------------------------------------------------
export interface HistoricalCropData {
  name: string;
  durationDays: number;
  waterRequirement: 'Low' | 'Medium' | 'High';
  heatTolerance: number; // Max temp in C
  optimalPH: [number, number]; // Range [min, max]
}

export interface MarketData {
  cropName: string;
  currentPrice: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  lastUpdated: string;
}

export interface GovScheme {
  id: string;
  name: string;
  description: string;
  eligibility: string;
}

export interface SystemInput {
  weather: WeatherData | null;
  soil: SoilDetails | null;
  fullSoilData?: SoilData | null; // Detailed ISRIC + Terrain data
  marketPrices: MarketData[];
  historicalCropData: HistoricalCropData | null; // Data for the specific selected crop
  govSchemes: GovScheme[];
  soilMoistureEstimate: number; // 0-100 calculated index
}

// --------------------------------------------------------
// 3️⃣ INTELLIGENCE OUTPUT
// --------------------------------------------------------
export interface FarmIntelligence {
  farmer: FarmerInput;
  system: SystemInput;
  insights: {
    advisories: Advisory[];
    notifications: NotificationItem[];
    lastComputed: number;
  };
}

export interface UserProfileData {
  name: string;
  age: number;
  countryCode: string;
  phoneNumber: string;
  address: string;
  location?: FarmLocation;
  farmSize: string;
  experience: number;
  farmType: 'Irrigated' | 'Rainfed' | 'Mixed';
  irrigationType: IrrigationType;
  sowingDate?: string; // Added field for sowing date
  primaryCrops: string[];
  lastCropPlanted: string;

  soilType: string;
  soilSource: 'manual' | 'gps' | 'auto-filled';
  soilDetails: SoilDetails;
  profileImage?: string;
}

export interface Advisory {
  id: string;
  type: 'general' | 'finance' | 'agronomy';
  title: string;
  description: string;
  actionLabel?: string;
}

export interface NotificationItem {
  id: string;
  type: 'alert' | 'warning' | 'info';
  severity: 'low' | 'medium' | 'high';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  relatedCropId?: string;
}

// Legacy / Helper Types
export type ExpenseCategory = 'Seeds' | 'Fertilizer' | 'Pesticide' | 'Labor' | 'Irrigation' | 'Equipment' | 'Transportation' | 'Storage' | 'Other';

export interface Expense {
  id: string;
  category: ExpenseCategory;
  description?: string;
  amount: number;
  date: string;
}

export interface CropBudget {
  cropName: string;
  totalBudget: number;
  spent: number;
  remaining: number;
  expenses: Expense[];
  status: 'Safe' | 'Warning' | 'Critical';
}

export interface FinancialData {
  budgets: Record<string, CropBudget>;
}

export interface StoredCrop {
  id: string;
  cropName: string;
  harvestDate: string;
  quantity: number;
  unit: 'Kg' | 'Ton' | 'Quintal';
  storageType: 'Warehouse' | 'Cold Storage' | 'Open Storage';
  moisture: number;
  expectedPrice: number;
  notes?: string;
  relatedBudget?: CropBudget;
}

export interface HistoryRecord {
  id: string;
  cropName: string;
  season: 'Kharif' | 'Rabi' | 'Zaid';
  year: number;
  landArea: number;
  landUnit: 'Acres' | 'Hectares';
  expenses: {
    seeds: number;
    fertilizer: number;
    labor: number;
    irrigation: number;
    others: number;
  };
  yield: number;
  revenue: number;
  notes?: string;
}

export interface HealthAnalysisResult {
  diagnosis: string;
  status: 'Healthy' | 'Mild Stress' | 'Disease Risk';
  confidence: number;
  severity: 'low' | 'medium' | 'high';
  symptoms: string[];
  recommendation: string;
  date: string;
}

export interface BudgetTier {
  label: string;
  amount: number;
  description: string;
  colorClass: string;
}

export interface BudgetEstimates {
  cropName: string;
  farmSize: string;
  tiers: {
    conservative: BudgetTier;
    standard: BudgetTier;
    aggressive: BudgetTier;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

export interface LocationPrefillData {
  soilData: any;
  weatherSummary: any;
  advisoryHints: any;
}

export interface SmartPrefillData {
  locationName: string;
  agroZone: string;
  soilType: string;
  soilDetails: SoilDetails;
  suggestedCrops: string[];
  rainfallAvg: string;
  sourceConfidence: 'High' | 'Medium' | 'Low';
}

export interface DashboardState {
  intelligence: FarmIntelligence;
  crops: Crop[];
  selectedCropId: string | null;
  financials: FinancialData | null;
  storehouse: StoredCrop[];
  history: HistoryRecord[];
  isLoading: boolean;
  error: string | null;
}
