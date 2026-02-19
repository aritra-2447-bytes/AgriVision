
import React, { useState, useEffect } from 'react';
import { WeatherData } from '../types';
import { 
  CloudSun, 
  CloudRain, 
  Sun, 
  CloudLightning, 
  X, 
  Droplets, 
  Wind, 
  Umbrella,
  MapPin,
  ThermometerSun,
  Moon,
  ChevronDown
} from 'lucide-react';

interface WeatherDetailProps {
  weather: WeatherData;
  locationName: string;
  onClose: () => void;
  isGlobalDarkMode?: boolean;
}

export const WeatherDetail: React.FC<WeatherDetailProps> = ({ weather, locationName, onClose, isGlobalDarkMode = true }) => {
  const [isDark, setIsDark] = useState(isGlobalDarkMode);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const toggleTheme = () => setIsDark(!isDark);

  const getWeatherIcon = (condition: string, size: number = 24) => {
    switch (condition) {
      case 'Rain': return <CloudRain size={size} className="text-blue-400" />;
      case 'Storm': return <CloudLightning size={size} className="text-purple-400" />;
      case 'Sunny': return <Sun size={size} className="text-amber-400" />;
      default: return <CloudSun size={size} className={isDark ? "text-slate-400" : "text-slate-500"} />;
    }
  };

  const current = weather.current;
  const timeSinceUpdate = Math.max(0, Math.floor((Date.now() - weather.lastUpdated) / 60000));

  const sheetClass = isDark ? "bg-slate-900 text-white border-t border-white/10" : "bg-white text-slate-800 border-t border-slate-100";
  const cardClass = isDark ? "bg-white/5 border-white/5" : "bg-slate-50 border-slate-100";
  const textMutedClass = isDark ? "text-slate-400" : "text-slate-500";
  const textPrimaryClass = isDark ? "text-white" : "text-slate-800";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose}></div>

        <div className={`relative w-full max-w-md rounded-t-3xl shadow-2xl overflow-hidden animate-slide-up ${sheetClass}`} style={{ maxHeight: '90vh' }}>
            <div className="flex justify-center pt-3 pb-1 cursor-pointer" onClick={onClose}>
                <div className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700"></div>
            </div>

            <div className="flex justify-between items-center px-6 py-4 border-b border-transparent">
                <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-emerald-500" />
                    <div>
                        <h2 className={`text-lg font-bold leading-none ${textPrimaryClass} truncate max-w-[200px]`}>{locationName || "Unknown Location"}</h2>
                        <p className={`text-xs ${textMutedClass}`}>Updated {timeSinceUpdate} min ago</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={toggleTheme} className={`p-2 rounded-full transition-colors ${isDark ? "bg-white/10 hover:bg-white/20" : "bg-slate-100 hover:bg-slate-200"}`}>
                        {isDark ? <Sun size={20} className="text-amber-300" /> : <Moon size={20} className="text-indigo-500" />}
                    </button>
                    <button onClick={onClose} className={`p-2 rounded-full transition-colors ${isDark ? "bg-white/10 hover:bg-white/20" : "bg-slate-100 hover:bg-slate-200"}`}>
                        <ChevronDown size={20} />
                    </button>
                </div>
            </div>

            <div className="scroll-y-native scrollbar-hide max-h-[75vh] pb-10">
                <div className="p-6 space-y-6">
                    <div className="flex flex-col items-center justify-center py-2">
                        {getWeatherIcon(current.condition, 80)}
                        <div className={`text-6xl font-bold mt-4 mb-2 ${textPrimaryClass}`}>{current.temp}°</div>
                        <div className={`text-lg font-medium px-4 py-1 rounded-full ${isDark ? "text-slate-300 bg-white/10" : "text-slate-600 bg-slate-100"}`}>
                            {current.description}
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <div className={`${cardClass} rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-1 border`}>
                            <Droplets size={24} className="text-sky-400 mb-1" />
                            <span className={`text-xl font-bold ${textPrimaryClass}`}>{current.humidity}%</span>
                            <span className={`text-[10px] uppercase ${textMutedClass}`}>Humidity</span>
                        </div>
                        <div className={`${cardClass} rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-1 border`}>
                            <Wind size={24} className="text-emerald-400 mb-1" />
                            <span className={`text-xl font-bold ${textPrimaryClass}`}>{current.windSpeed}</span>
                            <span className={`text-[10px] uppercase ${textMutedClass}`}>km/h Wind</span>
                        </div>
                        <div className={`${cardClass} rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-1 border`}>
                            <Umbrella size={24} className="text-indigo-400 mb-1" />
                            <span className={`text-xl font-bold ${textPrimaryClass}`}>{weather.daily[0]?.rainChance || 0}%</span>
                            <span className={`text-[10px] uppercase ${textMutedClass}`}>Rain Prob</span>
                        </div>
                    </div>

                    <div>
                        <h3 className={`text-sm font-bold uppercase tracking-wider mb-4 ${textMutedClass}`}>7-Day Forecast</h3>
                        <div className="space-y-3">
                            {weather.daily.map((day, idx) => (
                                <div key={idx} className={`flex items-center justify-between p-4 rounded-2xl border ${cardClass}`}>
                                    <span className={`w-12 font-bold ${textPrimaryClass}`}>{day.day}</span>
                                    <div className="flex items-center gap-2 flex-1 justify-center">
                                        {getWeatherIcon(day.condition, 20)}
                                        <span className={`text-sm w-16 text-center ${textMutedClass}`}>{day.condition}</span>
                                    </div>
                                    <div className="flex items-center gap-4 w-24 justify-end">
                                        <div className="flex flex-col items-end">
                                            <span className={`text-lg font-bold ${textPrimaryClass}`}>{day.temp}°</span>
                                            <span className={`text-xs ${textMutedClass}`}>{day.minTemp}°</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};
