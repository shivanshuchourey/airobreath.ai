import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Wind, 
  Activity, 
  History, 
  Settings, 
  Play, 
  Pause, 
  RotateCcw, 
  ChevronRight, 
  AlertCircle,
  MapPin,
  Cloud,
  Droplets,
  Thermometer,
  Info,
  Calendar,
  Clock,
  TrendingUp,
  BarChart3,
  Leaf,
  Zap,
  Sun,
  Waves,
  Fan,
  RefreshCw,
  Bell,
  Check,
  User,
  Shield,
  BellOff,
  HelpCircle,
  LogOut,
  Moon,
  Lock,
  Mail,
  ArrowLeft,
  Trash2,
  Plus,
  Heart,
  Camera,
  Upload,
  Scan,
  CheckCircle2,
  AlertTriangle,
  CloudRain,
  BookOpen,
  Timer,
  Calculator,
  Users,
  Trophy,
  MessageSquare,
  BarChart as LucideBarChart,
  ClipboardList,
  Mic,
  Search,
  Scissors,
  ChevronLeft,
  Star,
  Share2,
  ExternalLink,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart as RechartsBarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { format, subDays, startOfDay, endOfDay, isWithinInterval, parseISO } from 'date-fns';
import { cn } from './lib/utils';
import { BREATHING_EXERCISES } from './constants';
import { BreathingSession, AirQualityData, BreathingPhase, ExerciseConfig, HistoricalAQI, HydroTowerStatus, Notification, NotificationSettings, Plant, WateringSchedule } from './types';

// --- Components ---

const NotificationOverlay = ({ 
  notifications, 
  onClose, 
  onMarkRead, 
  onClearAll,
  nightMode
}: { 
  notifications: Notification[]; 
  onClose: () => void; 
  onMarkRead: (id: string) => void;
  onClearAll: () => void;
  nightMode?: boolean;
}) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95, y: -20 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.95, y: -20 }}
    className={cn(
      "absolute top-20 right-6 w-80 backdrop-blur-xl border rounded-[32px] shadow-2xl z-[100] overflow-hidden transition-colors duration-500",
      nightMode ? "bg-slate-900/90 border-slate-800" : "bg-white/90 border-slate-200"
    )}
  >
    <div className={cn("p-6 border-b flex items-center justify-between", nightMode ? "border-slate-800" : "border-slate-100")}>
      <h3 className={cn("font-bold", nightMode ? "text-slate-100" : "text-slate-800")}>Notifications</h3>
      <button 
        onClick={onClearAll}
        className="text-[10px] font-bold text-blue-600 uppercase tracking-widest hover:text-blue-700"
      >
        Clear All
      </button>
    </div>
    <div className="max-h-[400px] overflow-y-auto p-4 space-y-3">
      {notifications.length === 0 ? (
        <div className="py-12 text-center space-y-2">
          <Bell className="w-8 h-8 text-slate-200 mx-auto" />
          <p className="text-sm text-slate-400">No new notifications</p>
        </div>
      ) : (
        notifications.map((n) => (
          <div 
            key={n.id} 
            className={cn(
              "p-4 rounded-2xl border transition-all",
              n.read 
                ? (nightMode ? "bg-slate-800/50 border-transparent opacity-40" : "bg-slate-50 border-transparent opacity-60") 
                : (nightMode ? "bg-slate-800 border-slate-700 shadow-sm" : "bg-white border-slate-100 shadow-sm")
            )}
          >
            <div className="flex justify-between items-start mb-1">
              <div className="flex items-center gap-2">
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  n.type === 'watering' ? "bg-blue-500" : 
                  n.type === 'nutrient' ? "bg-emerald-500" : 
                  n.type === 'filter' ? "bg-rose-500" : "bg-slate-400"
                )} />
                <span className={cn("text-xs font-bold", nightMode ? "text-slate-200" : "text-slate-800")}>{n.title}</span>
              </div>
              {!n.read && (
                <button 
                  onClick={() => onMarkRead(n.id)}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className={cn("text-xs leading-relaxed", nightMode ? "text-slate-400" : "text-slate-500")}>{n.message}</p>
            <div className="mt-2 text-[10px] text-slate-400 font-medium">
              {format(n.timestamp, 'MMM d, HH:mm')}
            </div>
          </div>
        ))
      )}
    </div>
    <button 
      onClick={onClose}
      className={cn(
        "w-full p-4 text-center text-xs font-bold border-t transition-colors",
        nightMode ? "text-slate-500 hover:text-slate-300 border-slate-800" : "text-slate-400 hover:text-slate-600 border-slate-100"
      )}
    >
      Close
    </button>
  </motion.div>
);

const Card = ({ children, className, nightMode, onClick }: { children: React.ReactNode; className?: string; key?: React.Key; nightMode?: boolean; onClick?: () => void }) => (
  <div 
    onClick={onClick}
    className={cn(
      "backdrop-blur-md border rounded-3xl p-6 shadow-sm transition-colors duration-500",
      nightMode 
        ? "bg-slate-900/80 border-slate-800 text-slate-100" 
        : "bg-white/80 border-slate-200 text-slate-900",
      className
    )}
  >
    {children}
  </div>
);

const Badge = ({ children, variant = 'default', className }: { children: React.ReactNode; variant?: 'default' | 'success' | 'warning' | 'error'; className?: string }) => {
  const variants = {
    default: 'bg-slate-100 text-slate-600',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-rose-100 text-rose-700',
  };
  return (
    <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-medium", variants[variant], className)}>
      {children}
    </span>
  );
};

const WateringScheduleModal = ({ 
  plant, 
  onClose, 
  onSave 
}: { 
  plant: Plant; 
  onClose: () => void; 
  onSave: (schedule: WateringSchedule) => void;
}) => {
  const [schedule, setSchedule] = useState<WateringSchedule>(plant.schedule || {
    enabled: true,
    frequency: 'daily',
    time: '08:00',
    intervalHours: 12
  });

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[400] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-[32px] w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Watering Schedule</h3>
              <p className="text-xs text-slate-400">{plant.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-8 space-y-8">
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                schedule.enabled ? "bg-emerald-100 text-emerald-600" : "bg-slate-200 text-slate-400"
              )}>
                <Check className="w-5 h-5" />
              </div>
              <span className="font-bold text-slate-700">Enable Schedule</span>
            </div>
            <button 
              onClick={() => setSchedule(prev => ({ ...prev, enabled: !prev.enabled }))}
              className={cn(
                "w-12 h-6 rounded-full relative transition-colors duration-300",
                schedule.enabled ? "bg-emerald-500" : "bg-slate-300"
              )}
            >
              <div className={cn(
                "absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300",
                schedule.enabled ? "left-7" : "left-1"
              )} />
            </button>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Frequency</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'daily', label: 'Daily', icon: <Sun className="w-4 h-4" /> },
                { id: 'interval', label: 'Interval', icon: <RotateCcw className="w-4 h-4" /> }
              ].map(mode => (
                <button
                  key={mode.id}
                  onClick={() => setSchedule(prev => ({ ...prev, frequency: mode.id as any }))}
                  className={cn(
                    "p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all",
                    schedule.frequency === mode.id 
                      ? "border-blue-500 bg-blue-50 text-blue-600" 
                      : "border-slate-100 bg-white text-slate-400 hover:border-slate-200"
                  )}
                >
                  {mode.icon}
                  <span className="text-xs font-bold">{mode.label}</span>
                </button>
              ))}
            </div>
          </div>

          {schedule.frequency === 'daily' ? (
            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Watering Time</label>
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="time" 
                  value={schedule.time}
                  onChange={(e) => setSchedule(prev => ({ ...prev, time: e.target.value }))}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-slate-100 bg-slate-50 outline-none focus:border-blue-500 font-bold text-slate-800"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Interval (Hours)</label>
              <div className="relative">
                <RotateCcw className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="number" 
                  min="1"
                  max="72"
                  value={schedule.intervalHours}
                  onChange={(e) => setSchedule(prev => ({ ...prev, intervalHours: parseInt(e.target.value) }))}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-slate-100 bg-slate-50 outline-none focus:border-blue-500 font-bold text-slate-800"
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-6 bg-slate-50 flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 py-4 text-slate-500 font-bold hover:text-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={() => onSave(schedule)}
            className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all"
          >
            Save Schedule
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

const ScanSeedOverlay = ({ onScan, onClose }: { onScan: (name: string) => void; onClose: () => void }) => (
  <motion.div 
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-[300] bg-slate-900/90 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center"
  >
    <div className="w-full max-w-xs aspect-square border-2 border-emerald-500/50 rounded-[3rem] relative overflow-hidden mb-8">
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/10 to-transparent" />
      <motion.div 
        animate={{ top: ['0%', '100%', '0%'] }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        className="absolute left-0 right-0 h-0.5 bg-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.8)] z-10"
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <Scan className="w-12 h-12 text-emerald-400/30" />
      </div>
    </div>
    <h2 className="text-2xl font-black text-white mb-2">Scan Seed Pod</h2>
    <p className="text-slate-400 text-sm mb-8">Align the QR code on your Airobreath seed pod within the frame.</p>
    
    <div className="grid grid-cols-2 gap-4 w-full max-w-xs">
      <button 
        onClick={() => onScan('Lavender')}
        className="p-4 bg-white/10 hover:bg-white/20 rounded-2xl text-white text-xs font-bold transition-colors"
      >
        Simulate Scan
      </button>
      <button 
        onClick={onClose}
        className="p-4 bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 rounded-2xl text-xs font-bold transition-colors"
      >
        Cancel
      </button>
    </div>
  </motion.div>
);

// --- Main App ---

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isScanningSeed, setIsScanningSeed] = useState(false);
  const [isSchedulingPlantId, setIsSchedulingPlantId] = useState<string | null>(null);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'plants' | 'tower' | 'settings' | 'exercise' | 'library' | 'chat'>('dashboard');
  const [weather, setWeather] = useState({ temp: 24, condition: 'Sunny', humidity: 45, city: 'San Francisco' });
  const [challenges, setChallenges] = useState([
    { id: '1', title: 'Morning Calm', goal: '5 sessions', progress: 3, icon: <Sun className="w-4 h-4" /> },
    { id: '2', title: 'Deep Breather', goal: '10 mins', progress: 7, icon: <Wind className="w-4 h-4" /> },
  ]);
  const [maintenanceLogs, setMaintenanceLogs] = useState([
    { id: '1', task: 'Filter Cleaned', date: '2026-04-01', status: 'done' },
    { id: '2', task: 'Nutrient Refill', date: '2026-04-05', status: 'done' },
  ]);
  const [selectedExercise, setSelectedExercise] = useState<string | null>(null);
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [isExercising, setIsExercising] = useState(false);
  const [aqiData, setAqiData] = useState<AirQualityData | null>(null);
  const [sessions, setSessions] = useState<BreathingSession[]>([]);
  const [locationError, setLocationError] = useState<string | null>(null);
  
  // Tower State
  const [towerStatus, setTowerStatus] = useState<HydroTowerStatus>({
    waterLevel: 85,
    nutrientLevel: 92,
    fanSpeed: 45,
    lightsOn: true,
    pumpActive: true,
    filterLife: 78,
    plantHealth: 95,
    purifiedVolume: 1240,
    leafTemp: 24.5,
    towerHumidity: 62,
    mistIntensity: 45,
    purificationMode: 'Auto',
    growthStage: 'Vegetative',
    moistureTarget: 65,
    plants: [
      { id: '1', name: 'Basil', species: 'Ocimum basilicum', health: 98, moisture: 68, growthStage: 'Vegetative', lastWatered: Date.now() - 3600000, plantedAt: Date.now() - 1209600000, schedule: { enabled: true, frequency: 'daily', time: '08:00' } },
      { id: '2', name: 'Mint', species: 'Mentha', health: 92, moisture: 62, growthStage: 'Vegetative', lastWatered: Date.now() - 7200000, plantedAt: Date.now() - 1814400000, schedule: { enabled: true, frequency: 'interval', intervalHours: 12 } },
      { id: '3', name: 'Lettuce', species: 'Lactuca sativa', health: 95, moisture: 70, growthStage: 'Seedling', lastWatered: Date.now() - 1800000, plantedAt: Date.now() - 604800000, schedule: { enabled: false, frequency: 'daily', time: '09:00' } },
      { id: '4', name: 'Kale', species: 'Brassica oleracea', health: 88, moisture: 58, growthStage: 'Vegetative', lastWatered: Date.now() - 10800000, plantedAt: Date.now() - 2419200000, schedule: { enabled: true, frequency: 'daily', time: '07:30' } },
    ]
  });

  const waterPlant = useCallback((plantId: string) => {
    setTowerStatus(prev => ({
      ...prev,
      plants: prev.plants.map(p => p.id === plantId ? {
        ...p,
        lastWatered: Date.now(),
        moisture: Math.min(100, p.moisture + 30)
      } : p)
    }));
    
    // Notification will be triggered by the moisture check useEffect or we can add it here
    const plant = towerStatus.plants.find(p => p.id === plantId);
    if (plant) {
      setNotifications(prev => [{
        id: `watered-${Date.now()}`,
        type: 'watering',
        title: 'Plant Watered',
        message: `${plant.name} has been watered successfully.`,
        timestamp: Date.now(),
        read: false,
        plantId: plant.id
      }, ...prev]);
    }
  }, [towerStatus.plants]);

  // Background Scheduling Logic
  useEffect(() => {
    const checkSchedules = () => {
      const now = new Date();
      const currentTime = format(now, 'HH:mm');
      
      towerStatus.plants.forEach(plant => {
        if (!plant.schedule?.enabled) return;
        
        let shouldWater = false;
        
        if (plant.schedule.frequency === 'daily') {
          if (plant.schedule.time === currentTime) {
            const timeSinceLastWatered = Date.now() - plant.lastWatered;
            if (timeSinceLastWatered > 61000) {
              shouldWater = true;
            }
          }
        } else if (plant.schedule.frequency === 'interval' && plant.schedule.intervalHours) {
          const intervalMs = plant.schedule.intervalHours * 3600000;
          if (Date.now() - plant.lastWatered >= intervalMs) {
            shouldWater = true;
          }
        }
        
        if (shouldWater) {
          waterPlant(plant.id);
        }
      });
    };

    const interval = setInterval(checkSchedules, 60000);
    return () => clearInterval(interval);
  }, [towerStatus.plants, waterPlant]);

  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      type: 'system',
      title: 'System Online',
      message: 'HydroTower is connected and monitoring air quality.',
      timestamp: Date.now() - 86400000,
      read: true
    }
  ]);

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    wateringThreshold: 40,
    nutrientInterval: 14,
    filterThreshold: 20,
    enabled: true
  });

  const [showNotifications, setShowNotifications] = useState(false);

  // Notification Logic
  useEffect(() => {
    if (!notificationSettings.enabled) return;

    const newNotifications: Notification[] = [];

    // Check Watering
    towerStatus.plants.forEach(plant => {
      if (plant.moisture < notificationSettings.wateringThreshold) {
        const exists = notifications.some(n => n.type === 'watering' && n.plantId === plant.id && !n.read);
        if (!exists) {
          newNotifications.push({
            id: `water-${plant.id}-${Date.now()}`,
            type: 'watering',
            title: 'Watering Required',
            message: `${plant.name} moisture is low (${plant.moisture}%).`,
            timestamp: Date.now(),
            read: false,
            plantId: plant.id
          });
        }
      }
    });

    // Check Nutrients (simplified logic based on lastWatered or similar for demo)
    if (towerStatus.nutrientLevel < 20) {
      const exists = notifications.some(n => n.type === 'nutrient' && !n.read);
      if (!exists) {
        newNotifications.push({
          id: `nutrient-${Date.now()}`,
          type: 'nutrient',
          title: 'Low Nutrients',
          message: 'Nutrient levels are below 20%. Please replenish.',
          timestamp: Date.now(),
          read: false
        });
      }
    }

    // Check Filter
    if (towerStatus.filterLife < notificationSettings.filterThreshold) {
      const exists = notifications.some(n => n.type === 'filter' && !n.read);
      if (!exists) {
        newNotifications.push({
          id: `filter-${Date.now()}`,
          type: 'filter',
          title: 'Filter Replacement',
          message: `Filter life is at ${towerStatus.filterLife}%. Order a replacement soon.`,
          timestamp: Date.now(),
          read: false
        });
      }
    }

    if (newNotifications.length > 0) {
      setNotifications(prev => [...newNotifications, ...prev]);
    }
  }, [towerStatus, notificationSettings, notifications]);

  const markAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const clearNotifications = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter(n => !n.read).length;
  const [nightMode, setNightMode] = useState(false);

  const selectedPlant = useMemo(() => 
    towerStatus.plants.find(p => p.id === selectedPlantId),
    [towerStatus.plants, selectedPlantId]
  );

  const [milestone, setMilestone] = useState<{ title: string; message: string; icon: React.ReactNode } | null>(null);
  const [prevGrowthStage, setPrevGrowthStage] = useState(towerStatus.growthStage);

  // Detect growth stage changes
  useEffect(() => {
    if (towerStatus.growthStage !== prevGrowthStage) {
      const milestones: Record<string, { title: string; message: string; icon: React.ReactNode }> = {
        'Seedling': { 
          title: 'New Beginnings!', 
          message: 'Your seeds have sprouted. The journey to clean air begins.', 
          icon: <Leaf className="w-8 h-8 text-emerald-500" /> 
        },
        'Vegetative': { 
          title: 'Growing Strong!', 
          message: 'Lush green leaves are now actively filtering your air.', 
          icon: <TrendingUp className="w-8 h-8 text-blue-500" /> 
        },
        'Flowering': { 
          title: 'Blooming Marvel!', 
          message: 'Your tower is in full bloom. Oxygen production is at its peak.', 
          icon: <Sun className="w-8 h-8 text-amber-500" /> 
        },
        'Harvest': { 
          title: 'Ready for Harvest!', 
          message: 'Peak maturity reached. Your air has never been fresher.', 
          icon: <Zap className="w-8 h-8 text-purple-500" /> 
        }
      };
      setMilestone(milestones[towerStatus.growthStage]);
      setPrevGrowthStage(towerStatus.growthStage);
      
      // Auto-dismiss after 5 seconds
      const timer = setTimeout(() => setMilestone(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [towerStatus.growthStage, prevGrowthStage]);

  // Trends state
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });
  const [historicalData, setHistoricalData] = useState<HistoricalAQI[]>([]);

  // Generate mock historical data
  const generateHistoricalData = useCallback(() => {
    const data: HistoricalAQI[] = [];
    const start = parseISO(dateRange.start);
    const end = parseISO(dateRange.end);
    
    let current = start;
    while (current <= end) {
      data.push({
        timestamp: current.getTime(),
        aqi: Math.floor(Math.random() * 80) + 20,
        pm25: Math.random() * 20 + 5,
        pm10: Math.random() * 30 + 10,
      });
      current = new Date(current.getTime() + 24 * 60 * 60 * 1000);
    }
    setHistoricalData(data);
  }, [dateRange]);

  useEffect(() => {
    generateHistoricalData();
  }, [generateHistoricalData]);
  useEffect(() => {
    const saved = localStorage.getItem('airobreath_sessions');
    if (saved) {
      try {
        setSessions(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse sessions", e);
      }
    }
  }, []);

  // Save sessions to localStorage
  useEffect(() => {
    localStorage.setItem('airobreath_sessions', JSON.stringify(sessions));
  }, [sessions]);

  // Fetch AQI Data
  useEffect(() => {
    const fetchAQI = async (lat: number, lon: number) => {
      try {
        // Using a public API for demonstration. In a real app, use a proper key.
        // This is a mock response that simulates real data based on location
        // Since we don't have a specific API key for OpenWeather or WAQI here, 
        // we simulate a realistic response.
        const mockData: AirQualityData = {
          aqi: Math.floor(Math.random() * 60) + 20,
          city: "Current Location",
          pollutants: {
            pm25: 12.5,
            pm10: 22.1,
            o3: 35.4,
            no2: 8.2
          },
          status: 'Good'
        };
        
        if (mockData.aqi > 150) mockData.status = 'Poor';
        else if (mockData.aqi > 100) mockData.status = 'Moderate';
        else if (mockData.aqi > 50) mockData.status = 'Fair';
        else mockData.status = 'Good';

        setAqiData(mockData);
      } catch (err) {
        console.error("AQI Fetch Error", err);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          fetchAQI(pos.coords.latitude, pos.coords.longitude);
        },
        (err) => {
          console.warn("Geolocation denied", err);
          setLocationError("Location access denied. Showing generic data.");
          fetchAQI(0, 0); // Fallback
        }
      );
    }
  }, []);

  const ai = useMemo(() => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }), []);

  const analyzePlant = async (plantId: string, base64Image: string) => {
    setIsScanning(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image.split(',')[1],
              },
            },
            {
              text: `Analyze this plant image. Provide a health assessment in JSON format with the following structure:
              {
                "healthScore": number (0-100),
                "status": string (short summary),
                "issues": [
                  {
                    "title": string,
                    "explanation": string,
                    "severity": "low" | "medium" | "high"
                  }
                ],
                "recommendations": [
                  {
                    "action": string,
                    "details": string,
                    "libraryLink": string (optional, one of: "Nutrient Deficiency", "Pest Management", "Light Optimization", "Pruning Basics")
                  }
                ]
              }`,
            },
          ],
        },
        config: {
          responseMimeType: "application/json",
        },
      });

      const result = JSON.parse(response.text || '{}');
      
      setTowerStatus(prev => ({
        ...prev,
        plants: prev.plants.map(p => p.id === plantId ? {
          ...p,
          health: result.healthScore || p.health,
          photoUrl: base64Image,
          analysis: {
            ...result,
            timestamp: Date.now()
          }
        } : p)
      }));
    } catch (error) {
      console.error("Plant Analysis Error:", error);
    } finally {
      setIsScanning(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, plantId: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        analyzePlant(plantId, base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCompleteSession = (session: BreathingSession) => {
    setSessions(prev => [session, ...prev]);
    setIsExercising(false);
    setSelectedExercise(null);
    setActiveTab('dashboard');
  };

  if (!isLoggedIn) {
    return (
      <div className={cn(
        "min-h-screen transition-colors duration-500 font-sans selection:bg-blue-100 flex items-center justify-center p-6",
        nightMode ? "bg-slate-950 text-slate-100" : "bg-[#F8FAFC] text-slate-900"
      )}>
        <div className="max-w-md w-full space-y-8">
          <div className="text-center space-y-4">
            <div className="w-20 h-20 bg-blue-600 rounded-[32px] flex items-center justify-center mx-auto shadow-2xl shadow-blue-200 rotate-12">
              <Wind className="w-10 h-10 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-black tracking-tight">AiroBreath</h1>
              <p className="text-slate-500 font-medium">Breathe better, live better.</p>
            </div>
          </div>

          <Card nightMode={nightMode} className="p-8 space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input 
                    type="email" 
                    placeholder="name@example.com"
                    className={cn(
                      "w-full pl-12 pr-4 py-4 rounded-2xl border-2 transition-all outline-none font-bold",
                      nightMode 
                        ? "bg-slate-800 border-slate-700 text-white focus:border-blue-500" 
                        : "bg-slate-50 border-slate-100 text-slate-900 focus:border-blue-500"
                    )}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    className={cn(
                      "w-full pl-12 pr-4 py-4 rounded-2xl border-2 transition-all outline-none font-bold",
                      nightMode 
                        ? "bg-slate-800 border-slate-700 text-white focus:border-blue-500" 
                        : "bg-slate-50 border-slate-100 text-slate-900 focus:border-blue-500"
                    )}
                  />
                </div>
              </div>
            </div>

            <button 
              onClick={() => setIsLoggedIn(true)}
              className="w-full py-5 bg-blue-600 text-white rounded-[24px] font-black text-lg shadow-xl shadow-blue-200 hover:bg-blue-700 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              Sign In
            </button>

            <div className="text-center">
              <button className="text-sm font-bold text-slate-400 hover:text-blue-600 transition-colors">
                Forgot password?
              </button>
            </div>
          </Card>

          <div className="text-center">
            <p className="text-sm text-slate-500 font-medium">
              Don't have an account? <button className="text-blue-600 font-bold">Sign Up</button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen transition-colors duration-500 font-sans selection:bg-blue-100",
      nightMode ? "bg-slate-950 text-slate-100" : "bg-[#F8FAFC] text-slate-900"
    )}>
      {/* Background Decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={cn("absolute -top-[10%] -left-[10%] w-[40%] h-[40%] blur-[120px] rounded-full", nightMode ? "bg-blue-900/20" : "bg-blue-100/50")} />
        <div className={cn("absolute top-[20%] -right-[5%] w-[30%] h-[30%] blur-[100px] rounded-full", nightMode ? "bg-emerald-900/20" : "bg-emerald-50/50")} />
        <div className={cn("absolute -bottom-[10%] left-[20%] w-[50%] h-[50%] blur-[150px] rounded-full", nightMode ? "bg-purple-900/10" : "bg-purple-50/30")} />
      </div>

      <div className="relative max-w-md mx-auto min-h-screen flex flex-col">
        {/* Milestone Notification */}
        <AnimatePresence>
          {milestone && (
            <motion.div
              initial={{ opacity: 0, y: -100, x: '-50%' }}
              animate={{ opacity: 1, y: 20, x: '-50%' }}
              exit={{ opacity: 0, y: -100, x: '-50%' }}
              className="fixed top-0 left-1/2 z-[200] w-[calc(100%-48px)] max-w-sm"
            >
              <div className="bg-white rounded-[32px] p-6 shadow-2xl border border-emerald-100 flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center shrink-0">
                  {milestone.icon}
                </div>
                <div className="flex-1">
                  <h4 className="font-extrabold text-slate-800 text-lg leading-tight">{milestone.title}</h4>
                  <p className="text-sm text-slate-500 mt-1">{milestone.message}</p>
                </div>
                <button 
                  onClick={() => setMilestone(null)}
                  className="p-2 text-slate-300 hover:text-slate-500"
                >
                  <RotateCcw className="w-5 h-5 rotate-45" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <header className="px-6 pt-8 pb-4 flex items-center justify-between relative">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
              <Wind className="w-6 h-6 text-blue-500" />
              AiroBreath
            </h1>
            <p className="text-sm text-slate-500">Breathe better, live better.</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-full bg-white shadow-sm border border-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              className={cn(
                "p-2 rounded-full bg-white shadow-sm border border-slate-100 transition-colors",
                activeTab === 'settings' ? "text-blue-600 border-blue-100" : "text-slate-400 hover:text-slate-600"
              )}
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>

          <AnimatePresence>
            {showNotifications && (
              <NotificationOverlay 
                notifications={notifications}
                onClose={() => setShowNotifications(false)}
                onMarkRead={markAsRead}
                onClearAll={clearNotifications}
                nightMode={nightMode}
              />
            )}

            {isScanningSeed && (
              <ScanSeedOverlay 
                onClose={() => setIsScanningSeed(false)}
                onScan={(name) => {
                  const newPlant: Plant = {
                    id: Date.now().toString(),
                    name: name,
                    species: `${name} Hybrid`,
                    health: 100,
                    moisture: 75,
                    growthStage: 'Seedling',
                    lastWatered: Date.now(),
                    plantedAt: Date.now()
                  };
                  setTowerStatus(prev => ({
                    ...prev,
                    plants: [newPlant, ...prev.plants]
                  }));
                  setIsScanningSeed(false);
                  
                  setNotifications(prev => [{
                    id: `new-${Date.now()}`,
                    type: 'system',
                    title: 'New Plant Added',
                    message: `${name} has been successfully added to your tower.`,
                    timestamp: Date.now(),
                    read: false
                  }, ...prev]);
                }}
              />
            )}

            {isSchedulingPlantId && (
              <WateringScheduleModal 
                plant={towerStatus.plants.find(p => p.id === isSchedulingPlantId)!}
                onClose={() => setIsSchedulingPlantId(null)}
                onSave={(schedule) => {
                  setTowerStatus(prev => ({
                    ...prev,
                    plants: prev.plants.map(p => p.id === isSchedulingPlantId ? { ...p, schedule } : p)
                  }));
                  setIsSchedulingPlantId(null);
                  
                  // Add notification
                  const plantName = towerStatus.plants.find(p => p.id === isSchedulingPlantId)?.name;
                  setNotifications(prev => [{
                    id: `schedule-${Date.now()}`,
                    type: 'system',
                    title: 'Schedule Updated',
                    message: `Watering schedule for ${plantName} has been updated.`,
                    timestamp: Date.now(),
                    read: false
                  }, ...prev]);
                }}
              />
            )}
          </AnimatePresence>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-6 pb-32">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                {/* Hero Section */}
                <div className="relative h-48 rounded-[2rem] overflow-hidden group">
                  <img 
                    src="https://picsum.photos/seed/hydroponics/800/400" 
                    alt="Hydroponics" 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-900/80 to-transparent flex flex-col justify-center px-8">
                    <h1 className="text-3xl font-black text-white mb-2 leading-tight">Welcome back,<br />Green Thumb!</h1>
                    <p className="text-emerald-100/80 text-sm font-medium">Your tower is purifying 420m³ of air daily.</p>
                  </div>
                </div>

                {/* Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Weather Widget */}
                  <Card className="md:col-span-1 bg-gradient-to-br from-blue-500 to-indigo-600 text-white border-none shadow-lg shadow-blue-100">
                    <div className="flex justify-between items-start mb-4">
                      <CloudRain className="w-6 h-6" />
                      <Badge className="bg-white/20 text-white border-none">{weather.city}</Badge>
                    </div>
                    <div className="text-4xl font-black mb-1">{weather.temp}°C</div>
                    <div className="text-xs font-bold text-blue-100 uppercase tracking-wider">{weather.condition}</div>
                    <div className="mt-4 flex items-center gap-2 text-[10px] font-bold text-blue-100/60">
                      <Droplets className="w-3 h-3" /> {weather.humidity}% Humidity
                    </div>
                  </Card>

                  {/* AQI Widget */}
                  <Card className="md:col-span-2 relative overflow-hidden group">
                    <div className="absolute -right-8 -top-8 w-32 h-32 bg-emerald-50 rounded-full group-hover:scale-110 transition-transform duration-500" />
                    <div className="relative z-10">
                      <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-2 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                          <MapPin className="w-3 h-3" /> Live Air Quality
                        </div>
                        <Badge variant="success" className="bg-emerald-500 text-white border-none">Optimal</Badge>
                      </div>
                      <div className="flex items-end gap-4">
                        <div className="text-6xl font-black text-slate-800 leading-none">{aqiData?.aqi || 12}</div>
                        <div className="pb-1">
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">AQI Index</div>
                          <div className="text-sm font-bold text-emerald-600">Pure & Fresh</div>
                        </div>
                      </div>
                      <div className="mt-6 h-12 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={[
                            { t: 1, v: 10 }, { t: 2, v: 15 }, { t: 3, v: 12 }, { t: 4, v: 18 }, { t: 5, v: 12 }
                          ]}>
                            <Area type="monotone" dataKey="v" stroke="#10B981" fill="#10B981" fillOpacity={0.1} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </Card>

                  {/* Challenges Widget */}
                  <Card className="md:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Daily Challenges</h3>
                      <Trophy className="w-4 h-4 text-amber-500" />
                    </div>
                    <div className="space-y-3">
                      {challenges.map(c => (
                        <div key={c.id} className="p-3 bg-slate-50 rounded-2xl">
                          <div className="flex justify-between items-center mb-2">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-slate-600 shadow-sm">
                                {c.icon}
                              </div>
                              <span className="text-sm font-bold text-slate-700">{c.title}</span>
                            </div>
                            <span className="text-[10px] font-black text-slate-400">{c.progress}/{c.goal.split(' ')[0]}</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{ width: `${(c.progress / parseInt(c.goal)) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  {/* AI Expert Chat Widget */}
                  <Card 
                    onClick={() => setActiveTab('chat')}
                    className="md:col-span-1 bg-slate-900 text-white border-none flex flex-col justify-between p-6 cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500 flex items-center justify-center">
                      <MessageSquare className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-black mb-1">Ask Botanist</h3>
                      <p className="text-xs text-slate-400 font-medium">Get AI-powered advice for your garden.</p>
                    </div>
                  </Card>

                  {/* Community Feed Widget */}
                  <Card className="md:col-span-3 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Community Trending</h3>
                      <Share2 className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                      {[1, 2, 3, 4].map(i => (
                        <div key={i} className="shrink-0 w-40 space-y-2">
                          <div className="aspect-square rounded-2xl overflow-hidden relative">
                            <img 
                              src={`https://picsum.photos/seed/plant${i}/200/200`} 
                              alt="Community" 
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute top-2 right-2 p-1.5 bg-white/20 backdrop-blur-md rounded-full text-white">
                              <Heart className="w-3 h-3 fill-current" />
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-slate-200" />
                            <span className="text-[10px] font-bold text-slate-600">User_{i}42</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  {/* AiroBreath Academy (PPT Section) */}
                  <Card className="md:col-span-3 bg-emerald-900 text-white border-none overflow-hidden relative">
                    <div className="absolute right-0 top-0 w-1/2 h-full opacity-20">
                      <img 
                        src="https://picsum.photos/seed/assembly/400/400" 
                        alt="Academy" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="relative z-10 p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <BookOpen className="w-5 h-5 text-emerald-400" />
                        <h3 className="text-xs font-black uppercase tracking-widest">AiroBreath Academy</h3>
                      </div>
                      <div className="space-y-4 max-w-md">
                        <h2 className="text-2xl font-black leading-tight text-balance">Assembly Guide: Prototype v1</h2>
                        <div className="flex gap-2 mb-4">
                          {[1, 2, 3, 4, 5].map(step => (
                            <div key={step} className="w-8 h-1 bg-white/20 rounded-full overflow-hidden">
                              <div className={cn("h-full bg-emerald-400", step === 1 ? "w-full" : "w-0")} />
                            </div>
                          ))}
                        </div>
                        <p className="text-emerald-100/60 text-sm font-medium">Step 1: Connect Smart Core & Power. Ensure the base is level before locking the backbone.</p>
                        <button className="px-6 py-2.5 bg-emerald-500 text-white rounded-xl font-bold text-sm hover:bg-emerald-400 transition-colors flex items-center gap-2">
                          Next Step <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Voice Control Overlay (Mock) */}
                <AnimatePresence>
                  {isVoiceActive && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="fixed bottom-32 left-1/2 -translate-x-1/2 z-[200] w-64 p-6 glass-dark rounded-[2.5rem] flex flex-col items-center gap-4 text-center"
                    >
                      <div className="relative">
                        <div className="absolute inset-0 bg-emerald-500/20 rounded-full animate-ping" />
                        <div className="relative w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/40">
                          <Mic className="w-8 h-8 text-white" />
                        </div>
                      </div>
                      <div>
                        <p className="text-white font-black">Listening...</p>
                        <p className="text-emerald-400/60 text-xs font-medium italic">"Water the Basil tower"</p>
                      </div>
                      <button 
                        onClick={() => setIsVoiceActive(false)}
                        className="text-white/40 text-[10px] font-bold uppercase tracking-widest hover:text-white transition-colors"
                      >
                        Cancel
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Floating Voice Button */}
                <button 
                  onClick={() => setIsVoiceActive(true)}
                  className="fixed bottom-28 right-6 w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-2xl z-[100] hover:scale-110 active:scale-95 transition-all"
                >
                  <Mic className="w-6 h-6" />
                </button>
              </motion.div>
            )}

            {activeTab === 'plants' && (
              <motion.div
                key="plants"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 pb-24"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">My Plants</h2>
                    <p className="text-sm text-slate-500">Manage your hydroponic garden</p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setIsScanningSeed(true)}
                      className="p-3 bg-slate-900 text-white rounded-2xl shadow-lg hover:bg-slate-800 transition-colors flex items-center gap-2"
                    >
                      <Scan className="w-5 h-5" />
                      <span className="text-xs font-bold hidden sm:inline">Scan Pod</span>
                    </button>
                    <button className="p-3 bg-emerald-500 text-white rounded-2xl shadow-lg shadow-emerald-200 hover:bg-emerald-600 transition-colors">
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Nutrient Assistant */}
                <Card className="bg-emerald-900 text-white border-none overflow-hidden relative">
                  <div className="relative z-10 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Zap className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-[10px] font-black uppercase tracking-widest">Nutrient Assistant</h3>
                    </div>
                    <div className="flex items-end justify-between mb-4">
                      <div>
                        <div className="text-3xl font-black">{towerStatus.nutrientLevel}%</div>
                        <div className="text-[10px] text-emerald-100/60 font-bold uppercase">Current Reservoir</div>
                      </div>
                      <button className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 transition-colors">
                        Refill Guide
                      </button>
                    </div>
                    <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-400" style={{ width: `${towerStatus.nutrientLevel}%` }} />
                    </div>
                    <p className="mt-4 text-[10px] text-emerald-100/60 font-medium italic">
                      "Next scheduled dose in 4 days. Add 25ml of Airo-Grow A."
                    </p>
                  </div>
                  <Droplets className="absolute -right-4 -bottom-4 w-24 h-24 text-emerald-800/30" />
                </Card>

                {/* Moisture Control Global */}
                <Card nightMode={nightMode} className="bg-blue-50 border-blue-100">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600">
                        <Droplets className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-blue-900">Moisture Control</h3>
                        <p className="text-xs text-blue-700">Target moisture for all plants</p>
                      </div>
                    </div>
                    <div className="text-xl font-bold text-blue-800">{towerStatus.moistureTarget}%</div>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={towerStatus.moistureTarget}
                    onChange={(e) => setTowerStatus(prev => ({ ...prev, moistureTarget: parseInt(e.target.value) }))}
                    className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                  <div className="flex justify-between mt-2 text-[10px] font-bold text-blue-400 uppercase">
                    <span>Dry</span>
                    <span>Optimal</span>
                    <span>Wet</span>
                  </div>
                </Card>

                {/* Plant List */}
                <div className="grid grid-cols-1 gap-4">
                  {towerStatus.plants.map((plant) => (
                    <Card 
                      key={plant.id} 
                      nightMode={nightMode}
                      className="group hover:border-emerald-200 transition-all cursor-pointer"
                      onClick={() => setSelectedPlantId(plant.id)}
                    >
                      <div className="flex gap-4">
                        <div className="w-20 h-20 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 overflow-hidden">
                          <img 
                            src={`https://picsum.photos/seed/${plant.name}/200/200`} 
                            alt={plant.name}
                            className="w-full h-full object-cover opacity-80 group-hover:scale-110 transition-transform"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-bold text-slate-800">{plant.name}</h3>
                              <p className="text-xs italic text-slate-400">{plant.species}</p>
                            </div>
                            <Badge variant={plant.health > 90 ? 'success' : 'warning'}>
                              {plant.health}% Health
                            </Badge>
                          </div>
                          
                          <div className="mt-4 grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                                <span>Moisture</span>
                                <span>{plant.moisture}%</span>
                              </div>
                              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div 
                                  className={cn("h-full transition-all duration-500", plant.moisture < 40 ? "bg-amber-500" : "bg-blue-500")} 
                                  style={{ width: `${plant.moisture}%` }} 
                                />
                              </div>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="text-[10px] font-bold text-slate-400 uppercase">Stage</div>
                              <div className="text-xs font-bold text-slate-700">{plant.growthStage}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-4 pt-4 border-t border-slate-50 flex justify-between items-center">
                        <div className="text-[10px] text-slate-400">
                          Last watered: {format(plant.lastWatered, 'HH:mm')}
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsSchedulingPlantId(plant.id);
                            }}
                            className={cn(
                              "p-1.5 rounded-lg transition-colors relative",
                              plant.schedule?.enabled ? "bg-emerald-50 text-emerald-600" : "bg-slate-50 text-slate-400 hover:text-slate-600"
                            )}
                          >
                            <Clock className="w-4 h-4" />
                            {plant.schedule?.enabled && (
                              <div className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white" />
                            )}
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              waterPlant(plant.id);
                            }}
                            className="px-3 py-1.5 text-xs font-bold text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                          >
                            Water Now
                          </button>
                          <button className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                            Profile
                          </button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>

                {/* Plant Analytics Section */}
                <Card nightMode={nightMode}>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold text-slate-800">Growth Analytics</h2>
                    <BarChart3 className="w-5 h-5 text-slate-400" />
                  </div>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsBarChart data={towerStatus.plants}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                        <XAxis dataKey="name" fontSize={10} axisLine={false} tickLine={false} />
                        <YAxis hide />
                        <Tooltip 
                          cursor={{ fill: '#F8FAFC' }}
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              return (
                                <div className="bg-white p-2 border border-slate-100 rounded-xl shadow-sm text-xs">
                                  <div className="font-bold">{payload[0].payload.name}</div>
                                  <div className="text-emerald-600">Health: {payload[0].payload.health}%</div>
                                  <div className="text-blue-600">Moisture: {payload[0].payload.moisture}%</div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar dataKey="health" fill="#10B981" radius={[4, 4, 0, 0]} barSize={20} />
                        <Bar dataKey="moisture" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={20} />
                      </RechartsBarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-4 mt-4">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Health</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Moisture</span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            )}

            {selectedPlant && (
              <motion.div
                key="plant-profile"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="fixed inset-0 z-[150] bg-slate-50 overflow-y-auto"
              >
                <div className={cn(
                  "min-h-screen pb-24",
                  nightMode ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"
                )}>
                  {/* Profile Header */}
                  <div className="relative h-72">
                    <img 
                      src={`https://picsum.photos/seed/${selectedPlant.name}/800/600`} 
                      alt={selectedPlant.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <button 
                      onClick={() => setSelectedPlantId(null)}
                      className="absolute top-8 left-6 p-3 bg-white/20 backdrop-blur-md rounded-2xl text-white hover:bg-white/30 transition-all"
                    >
                      <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div className="absolute bottom-8 left-6 right-6">
                      <div className="flex justify-between items-end">
                        <div>
                          <h2 className="text-3xl font-black text-white">{selectedPlant.name}</h2>
                          <p className="text-white/70 font-medium italic">{selectedPlant.species}</p>
                        </div>
                        <Badge variant="success" className="bg-emerald-500 text-white border-none px-4 py-2 text-sm">
                          {selectedPlant.health}% Healthy
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 -mt-6 space-y-6 relative z-10">
                    {/* Quick Stats */}
                    <div className="grid grid-cols-3 gap-4">
                      <Card nightMode={nightMode} className="p-4 text-center space-y-1">
                        <Droplets className="w-5 h-5 text-blue-500 mx-auto" />
                        <div className="text-lg font-black">{selectedPlant.moisture}%</div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase">Moisture</div>
                      </Card>
                      <Card nightMode={nightMode} className="p-4 text-center space-y-1">
                        <Zap className="w-5 h-5 text-amber-500 mx-auto" />
                        <div className="text-lg font-black">{selectedPlant.growthStage}</div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase">Stage</div>
                      </Card>
                      <Card nightMode={nightMode} className="p-4 text-center space-y-1">
                        <Calendar className="w-5 h-5 text-emerald-500 mx-auto" />
                        <div className="text-lg font-black">{Math.floor((Date.now() - selectedPlant.plantedAt) / 86400000)}d</div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase">Age</div>
                      </Card>
                    </div>

                    {/* Watering Schedule Card */}
                    <Card nightMode={nightMode} className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600">
                            <Clock className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-800">Watering Schedule</h3>
                            <p className="text-xs text-slate-400">
                              {selectedPlant.schedule?.enabled 
                                ? (selectedPlant.schedule.frequency === 'daily' 
                                    ? `Daily at ${selectedPlant.schedule.time}` 
                                    : `Every ${selectedPlant.schedule.intervalHours} hours`)
                                : 'Schedule Disabled'}
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => setIsSchedulingPlantId(selectedPlant.id)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-colors"
                        >
                          Edit
                        </button>
                      </div>
                    </Card>

                    {/* Care Instructions */}
                    <Card nightMode={nightMode} className="space-y-4">
                      <h3 className="font-black text-slate-800 uppercase tracking-widest text-xs">Care Instructions</h3>
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center shrink-0">
                            <Droplets className="w-4 h-4" />
                          </div>
                          <p className="text-sm text-slate-500">Maintain moisture between 60-75% for optimal growth. Water every 2-3 days.</p>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                            <Sun className="w-4 h-4" />
                          </div>
                          <p className="text-sm text-slate-500">Requires 14-16 hours of light daily. Keep leaf temperature around 24°C.</p>
                        </div>
                      </div>
                    </Card>

                    {/* AI Health Scan */}
                    <Card nightMode={nightMode} className="space-y-4 overflow-hidden relative">
                      <div className="flex items-center justify-between">
                        <h3 className="font-black text-slate-800 uppercase tracking-widest text-xs">AI Health Scan</h3>
                        <Scan className={cn("w-4 h-4 text-blue-500", isScanning && "animate-pulse")} />
                      </div>

                      {selectedPlant.photoUrl ? (
                        <div className="relative aspect-video rounded-2xl overflow-hidden group">
                          <img 
                            src={selectedPlant.photoUrl} 
                            alt="Plant scan" 
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <label className="cursor-pointer p-3 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-all">
                              <Camera className="w-6 h-6" />
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={(e) => handlePhotoUpload(e, selectedPlant.id)}
                              />
                            </label>
                          </div>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center gap-3 py-10 border-2 border-dashed border-slate-200 rounded-3xl cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-all">
                          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center">
                            <Camera className="w-6 h-6" />
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-bold text-slate-800">Upload Plant Photo</p>
                            <p className="text-[10px] text-slate-400 font-medium">AI will analyze health & issues</p>
                          </div>
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handlePhotoUpload(e, selectedPlant.id)}
                          />
                        </label>
                      )}

                      {isScanning && (
                        <div className="space-y-3 animate-pulse">
                          <div className="h-4 bg-slate-100 rounded-full w-3/4" />
                          <div className="h-4 bg-slate-100 rounded-full w-1/2" />
                        </div>
                      )}

                      {selectedPlant.analysis && !isScanning && (
                        <div className="space-y-6 pt-2">
                          <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                            </div>
                            <div>
                              <div className="text-[10px] font-black text-emerald-900 uppercase tracking-widest">Overall Status</div>
                              <div className="text-sm font-bold text-emerald-700">{selectedPlant.analysis.status}</div>
                            </div>
                          </div>

                          {selectedPlant.analysis.issues && selectedPlant.analysis.issues.length > 0 && (
                            <div className="space-y-3">
                              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Detected Issues</div>
                              <div className="space-y-3">
                                {selectedPlant.analysis.issues.map((issue: any, idx: number) => (
                                  <div key={idx} className="p-4 bg-white border border-slate-100 rounded-2xl space-y-2 shadow-sm">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <AlertTriangle className={cn(
                                          "w-4 h-4",
                                          issue.severity === 'high' ? "text-rose-500" : 
                                          issue.severity === 'medium' ? "text-amber-500" : "text-blue-500"
                                        )} />
                                        <span className="font-bold text-slate-800 text-sm">{issue.title}</span>
                                      </div>
                                      <span className={cn(
                                        "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter",
                                        issue.severity === 'high' ? "bg-rose-50 text-rose-600" : 
                                        issue.severity === 'medium' ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"
                                      )}>
                                        {issue.severity} Severity
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-500 leading-relaxed font-medium">
                                      {issue.explanation}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="space-y-3">
                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">AI Recommendations</div>
                            <div className="space-y-3">
                              {selectedPlant.analysis.recommendations.map((rec: any, idx: number) => (
                                <div key={idx} className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl space-y-3">
                                  <div className="flex items-start gap-3">
                                    <div className="w-6 h-6 rounded-lg bg-blue-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                                      <Zap className="w-3.5 h-3.5" />
                                    </div>
                                    <div className="space-y-1">
                                      <div className="font-bold text-slate-800 text-sm">{rec.action}</div>
                                      <p className="text-xs text-slate-600 leading-relaxed font-medium">{rec.details}</p>
                                    </div>
                                  </div>
                                  {rec.libraryLink && (
                                    <button 
                                      onClick={() => setActiveTab('library')}
                                      className="w-full py-2 bg-white border border-blue-200 rounded-xl text-[10px] font-black text-blue-600 uppercase tracking-widest hover:bg-blue-500 hover:text-white hover:border-blue-500 transition-all flex items-center justify-center gap-2"
                                    >
                                      Read Guide: {rec.libraryLink}
                                      <ChevronRight className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </Card>

                    {/* Historical Data */}
                    <Card nightMode={nightMode} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-black text-slate-800 uppercase tracking-widest text-xs">Historical Data</h3>
                        <TrendingUp className="w-4 h-4 text-slate-400" />
                      </div>
                      <div className="h-40 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={[
                            { day: 'Mon', health: 85, moisture: 60 },
                            { day: 'Tue', health: 88, moisture: 65 },
                            { day: 'Wed', health: 92, moisture: 70 },
                            { day: 'Thu', health: 90, moisture: 55 },
                            { day: 'Fri', health: 95, moisture: 68 },
                            { day: 'Sat', health: 98, moisture: 72 },
                            { day: 'Sun', health: 98, moisture: 68 },
                          ]}>
                            <defs>
                              <linearGradient id="colorHealth" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <Area type="monotone" dataKey="health" stroke="#10B981" fillOpacity={1} fill="url(#colorHealth)" />
                            <Tooltip />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>

                    {/* Manual Adjustments */}
                    <div className="grid grid-cols-2 gap-4">
                      <button className="flex items-center justify-center gap-2 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-lg shadow-blue-200">
                        <Droplets className="w-5 h-5" />
                        Water Now
                      </button>
                      <button className="flex items-center justify-center gap-2 py-4 bg-rose-500 text-white rounded-2xl font-black shadow-lg shadow-rose-200">
                        <Trash2 className="w-5 h-5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'tower' && (
              <motion.div
                key="tower"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 pb-24 relative"
              >
                {/* Subtle Background Elements */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none overflow-hidden -z-10">
                  <Leaf className="w-64 h-64 absolute -top-20 -right-20 rotate-12" />
                  <Waves className="w-64 h-64 absolute bottom-40 -left-20 -rotate-12" />
                  <Wind className="w-48 h-48 absolute top-1/2 right-0 opacity-50" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">HydroTower</h2>
                  <p className="text-slate-500 font-medium">Smart Purification & Growth System</p>
                </div>

                {/* Hero Stats Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <Card className="p-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-xl shadow-blue-100">
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                        <Waves className="w-6 h-6" />
                      </div>
                      <Badge className="bg-white/20 text-white border-none backdrop-blur-md">Live</Badge>
                    </div>
                    <div className="text-3xl font-black mb-1">{towerStatus.waterLevel}%</div>
                    <div className="text-[10px] font-bold text-blue-100 uppercase tracking-wider">Water Reservoir</div>
                    <div className="w-full h-1.5 bg-white/20 rounded-full mt-4 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${towerStatus.waterLevel}%` }}
                        className="h-full bg-white" 
                      />
                    </div>
                  </Card>

                  <Card className="p-6 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-none shadow-xl shadow-emerald-100">
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                        <Leaf className="w-6 h-6" />
                      </div>
                      <Badge className="bg-white/20 text-white border-none backdrop-blur-md">Optimal</Badge>
                    </div>
                    <div className="text-3xl font-black mb-1">{towerStatus.plantHealth}%</div>
                    <div className="text-[10px] font-bold text-emerald-100 uppercase tracking-wider">Plant Vitality</div>
                    <div className="w-full h-1.5 bg-white/20 rounded-full mt-4 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${towerStatus.plantHealth}%` }}
                        className="h-full bg-white" 
                      />
                    </div>
                  </Card>
                </div>

                {/* Advanced Scheduling (Feature 3) */}
                <Card className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Advanced Scheduling</h3>
                    <Timer className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: 'Water Pump', time: '08:00 - 20:00', active: true },
                      { label: 'Growth Lights', time: '06:00 - 22:00', active: true },
                      { label: 'Air Filter', time: '24/7', active: true }
                    ].map((s, i) => (
                      <div key={i} className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl">
                        <div>
                          <div className="text-sm font-bold text-slate-800">{s.label}</div>
                          <div className="text-[10px] font-medium text-slate-400">{s.time}</div>
                        </div>
                        <div className={cn("w-8 h-4 rounded-full relative transition-colors", s.active ? "bg-emerald-500" : "bg-slate-200")}>
                          <div className={cn("absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all", s.active ? "right-0.5" : "left-0.5")} />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Nutrient Calculator (Feature 4) */}
                <Card className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest text-balance">Nutrient Calculator</h3>
                    <Calculator className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                    <div className="text-xs font-bold text-blue-800 mb-2">Recommended Additives</div>
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="text-2xl font-black text-blue-900">15ml</div>
                        <div className="text-[10px] font-bold text-blue-600 uppercase">FloraGro A+B</div>
                      </div>
                      <button className="px-4 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest">Calculate</button>
                    </div>
                  </div>
                </Card>

                {/* Module Diagnostics Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-1">Module Diagnostics</h3>
                  <Card className="p-2 divide-y divide-slate-100">
                    {/* Mist Module */}
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center">
                          <CloudRain className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-800">Mist Module</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Cooling & Fogging</div>
                        </div>
                      </div>
                      <Badge variant="success">Active</Badge>
                    </div>

                    {/* Bio-Filter */}
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center">
                          <Shield className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-800">Bio-Filter</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Air Purification</div>
                        </div>
                      </div>
                      <div className="text-sm font-bold text-emerald-600">94%</div>
                    </div>

                    {/* Smart Core */}
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
                          <Zap className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-800">Smart Core</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Power & Logic</div>
                        </div>
                      </div>
                      <Badge className="bg-slate-100 text-slate-600 border-none">Connected</Badge>
                    </div>
                  </Card>
                </div>

                {/* Smart Control Center */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Smart Control Center</h3>
                    <div className="flex gap-2">
                      {['Auto', 'Turbo', 'Silent', 'Eco'].map(mode => (
                        <button 
                          key={mode}
                          onClick={() => setTowerStatus(prev => ({ ...prev, purificationMode: mode as any }))}
                          className={cn(
                            "px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-tighter transition-all",
                            towerStatus.purificationMode === mode 
                              ? "bg-emerald-500 text-white shadow-lg shadow-emerald-200" 
                              : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                          )}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      onClick={() => setTowerStatus(prev => ({ ...prev, lightsOn: !prev.lightsOn }))}
                      className={cn(
                        "p-6 rounded-[32px] border-2 transition-all duration-300 flex flex-col items-center gap-3 relative overflow-hidden group",
                        towerStatus.lightsOn 
                          ? "bg-amber-50 border-amber-200 text-amber-600 shadow-lg shadow-amber-100" 
                          : "bg-white border-slate-100 text-slate-400 grayscale"
                      )}
                    >
                      <div className={cn(
                        "absolute inset-0 bg-gradient-to-br from-amber-200/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity",
                        towerStatus.lightsOn && "opacity-100"
                      )} />
                      <Sun className={cn("w-10 h-10 relative z-10 transition-transform duration-500", towerStatus.lightsOn && "scale-110")} />
                      <span className="font-black text-[10px] uppercase tracking-widest relative z-10">Grow Lights</span>
                      <div className="text-[8px] font-bold opacity-60 relative z-10">{towerStatus.lightsOn ? 'ON' : 'OFF'}</div>
                    </button>

                    <button 
                      onClick={() => setTowerStatus(prev => ({ ...prev, pumpActive: !prev.pumpActive }))}
                      className={cn(
                        "p-6 rounded-[32px] border-2 transition-all duration-300 flex flex-col items-center gap-3 relative overflow-hidden group",
                        towerStatus.pumpActive 
                          ? "bg-blue-50 border-blue-200 text-blue-600 shadow-lg shadow-blue-100" 
                          : "bg-white border-slate-100 text-slate-400 grayscale"
                      )}
                    >
                      <div className={cn(
                        "absolute inset-0 bg-gradient-to-br from-blue-200/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity",
                        towerStatus.pumpActive && "opacity-100"
                      )} />
                      <Waves className={cn("w-10 h-10 relative z-10 transition-transform duration-500", towerStatus.pumpActive && "animate-pulse")} />
                      <span className="font-black text-[10px] uppercase tracking-widest relative z-10">Water Pump</span>
                      <div className="text-[8px] font-bold opacity-60 relative z-10">{towerStatus.pumpActive ? 'ACTIVE' : 'PAUSED'}</div>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card className="p-6 space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
                            towerStatus.fanSpeed > 0 ? "bg-purple-100 text-purple-600" : "bg-slate-100 text-slate-400"
                          )}>
                            <Fan className={cn("w-6 h-6", towerStatus.fanSpeed > 0 && "animate-spin")} style={{ animationDuration: `${3 - (towerStatus.fanSpeed / 100) * 2.5}s` }} />
                          </div>
                          <div>
                            <div className="font-bold text-slate-800">Purification Fan</div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase">Variable Speed</div>
                          </div>
                        </div>
                        <div className="text-xl font-black text-slate-800">{towerStatus.fanSpeed}%</div>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={towerStatus.fanSpeed}
                        onChange={(e) => setTowerStatus(prev => ({ ...prev, fanSpeed: parseInt(e.target.value) }))}
                        className="w-full h-3 bg-slate-100 rounded-full appearance-none cursor-pointer accent-emerald-500"
                      />
                    </Card>

                    <Card className="p-6 space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
                            towerStatus.mistIntensity > 0 ? "bg-cyan-100 text-cyan-600" : "bg-slate-100 text-slate-400"
                          )}>
                            <Cloud className={cn("w-6 h-6", towerStatus.mistIntensity > 0 && "animate-bounce")} />
                          </div>
                          <div>
                            <div className="font-bold text-slate-800">Mist Intensity</div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase">Ultrasonic Humidifier</div>
                          </div>
                        </div>
                        <div className="text-xl font-black text-slate-800">{towerStatus.mistIntensity}%</div>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={towerStatus.mistIntensity}
                        onChange={(e) => setTowerStatus(prev => ({ ...prev, mistIntensity: parseInt(e.target.value) }))}
                        className="w-full h-3 bg-slate-100 rounded-full appearance-none cursor-pointer accent-cyan-500"
                      />
                    </Card>
                  </div>
                </div>

                {/* Maintenance & Impact */}
                <div className="space-y-4">
                  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-1">Maintenance & Impact</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <Card className="p-4 flex items-center justify-between bg-slate-900 text-white border-none">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-rose-400">
                          <RefreshCw className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="font-bold">Filter Life</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">HEPA + Carbon</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-xl font-black">{towerStatus.filterLife}%</div>
                          <div className="text-[8px] font-bold text-slate-500 uppercase">Remaining</div>
                        </div>
                        <div className="w-1.5 h-10 bg-white/10 rounded-full overflow-hidden">
                          <div className="w-full bg-rose-500 transition-all duration-1000" style={{ height: `${towerStatus.filterLife}%`, marginTop: `${100 - towerStatus.filterLife}%` }} />
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6 bg-emerald-950 text-white border-none overflow-hidden relative">
                      <div className="relative z-10">
                        <div className="flex items-center gap-2 text-emerald-400 mb-2">
                          <Zap className="w-4 h-4" />
                          <span className="text-[10px] font-black uppercase tracking-widest">Purification Impact</span>
                        </div>
                        <div className="text-4xl font-black mb-2 tracking-tighter">{towerStatus.purifiedVolume.toLocaleString()} m³</div>
                        <p className="text-[10px] text-emerald-100/60 font-medium leading-relaxed max-w-[200px]">
                          Total air purified since installation. Equivalent to 240 Olympic swimming pools.
                        </p>
                      </div>
                      <Wind className="absolute -right-8 -bottom-8 w-48 h-48 text-emerald-900/30 rotate-12" />
                    </Card>
                  </div>
                </div>

                {/* Notification Settings Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-1">Notification Reminders</h3>
                  <Card className="p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
                          notificationSettings.enabled ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-400"
                        )}>
                          <Bell className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-800">Smart Reminders</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Push Notifications</div>
                        </div>
                      </div>
                      <button 
                        onClick={() => setNotificationSettings(prev => ({ ...prev, enabled: !prev.enabled }))}
                        className={cn(
                          "w-12 h-6 rounded-full transition-colors relative",
                          notificationSettings.enabled ? "bg-emerald-500" : "bg-slate-200"
                        )}
                      >
                        <div className={cn(
                          "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                          notificationSettings.enabled ? "left-7" : "left-1"
                        )} />
                      </button>
                    </div>

                    <div className="space-y-6 pt-4 border-t border-slate-100">
                      <div className="space-y-3">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-500 uppercase">Watering Threshold</span>
                          <span className="text-blue-600">{notificationSettings.wateringThreshold}% Moisture</span>
                        </div>
                        <input 
                          type="range" 
                          min="10" 
                          max="80" 
                          value={notificationSettings.wateringThreshold}
                          onChange={(e) => setNotificationSettings(prev => ({ ...prev, wateringThreshold: parseInt(e.target.value) }))}
                          className="w-full h-2 bg-slate-100 rounded-full appearance-none cursor-pointer accent-blue-500"
                        />
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-500 uppercase">Filter Alert</span>
                          <span className="text-rose-600">{notificationSettings.filterThreshold}% Life</span>
                        </div>
                        <input 
                          type="range" 
                          min="5" 
                          max="50" 
                          value={notificationSettings.filterThreshold}
                          onChange={(e) => setNotificationSettings(prev => ({ ...prev, filterThreshold: parseInt(e.target.value) }))}
                          className="w-full h-2 bg-slate-100 rounded-full appearance-none cursor-pointer accent-rose-500"
                        />
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-500 uppercase">Nutrient Interval</span>
                          <span className="text-emerald-600">{notificationSettings.nutrientInterval} Days</span>
                        </div>
                        <input 
                          type="range" 
                          min="7" 
                          max="30" 
                          value={notificationSettings.nutrientInterval}
                          onChange={(e) => setNotificationSettings(prev => ({ ...prev, nutrientInterval: parseInt(e.target.value) }))}
                          className="w-full h-2 bg-slate-100 rounded-full appearance-none cursor-pointer accent-emerald-500"
                        />
                      </div>
                    </div>
                  </Card>
                </div>
              </motion.div>
            )}

            {activeTab === 'exercise' && (
              <motion.div
                key="exercise"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 pb-24"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">Guided Breathing</h2>
                    <p className="text-sm text-slate-500">Choose a technique for your session</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center">
                    <Activity className="w-6 h-6" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {Object.entries(BREATHING_EXERCISES).map(([id, ex]) => (
                    <button
                      key={id}
                      onClick={() => {
                        setSelectedExercise(id);
                        setIsExercising(true);
                      }}
                      className="group relative p-6 bg-white border border-slate-100 rounded-[32px] text-left hover:border-blue-200 hover:shadow-xl transition-all"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="space-y-1">
                          <h3 className="font-bold text-slate-800 text-lg">{ex.name}</h3>
                          <p className="text-sm text-slate-500 leading-relaxed">{ex.description}</p>
                        </div>
                        <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg", ex.color)}>
                          <Play className="w-6 h-6 fill-current" />
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Badge className="bg-slate-50 text-slate-600 border-none px-4 py-1.5">{ex.inhale}s In</Badge>
                        {ex.holdIn && <Badge className="bg-slate-50 text-slate-600 border-none px-4 py-1.5">{ex.holdIn}s Hold</Badge>}
                        <Badge className="bg-slate-50 text-slate-600 border-none px-4 py-1.5">{ex.exhale}s Out</Badge>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'library' && (
              <motion.div
                key="library"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 pb-24"
              >
                <div className="space-y-2">
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Plant Library</h2>
                  <p className="text-slate-500 font-medium">Explore species for your HydroTower</p>
                </div>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Search species..." 
                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-1">Care Guides</h3>
                  <div className="space-y-3">
                    {[
                      { title: 'Nutrient Deficiency', icon: <Droplets className="w-4 h-4" />, color: 'bg-blue-50 text-blue-500' },
                      { title: 'Pest Management', icon: <Shield className="w-4 h-4" />, color: 'bg-rose-50 text-rose-500' },
                      { title: 'Light Optimization', icon: <Sun className="w-4 h-4" />, color: 'bg-amber-50 text-amber-500' },
                      { title: 'Pruning Basics', icon: <Scissors className="w-4 h-4" />, color: 'bg-emerald-50 text-emerald-500' }
                    ].map((guide, i) => (
                      <Card key={i} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer group">
                        <div className="flex items-center gap-4">
                          <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", guide.color)}>
                            {guide.icon}
                          </div>
                          <div className="font-bold text-slate-800 text-sm">{guide.title}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
                      </Card>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-1">Species Explorer</h3>
                  <div className="grid grid-cols-2 gap-4">
                  {[
                    { name: 'Thai Basil', difficulty: 'Easy', time: '4 weeks' },
                    { name: 'Cherry Tomato', difficulty: 'Medium', time: '8 weeks' },
                    { name: 'Kale', difficulty: 'Easy', time: '5 weeks' },
                    { name: 'Peppermint', difficulty: 'Easy', time: '3 weeks' }
                  ].map((p, i) => (
                    <Card key={i} className="p-4 space-y-3">
                      <img 
                        src={`https://picsum.photos/seed/lib${i}/200/200`} 
                        alt={p.name} 
                        className="w-full aspect-square object-cover rounded-xl"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{p.name}</h4>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[10px] font-bold text-emerald-600">{p.difficulty}</span>
                          <span className="text-[10px] font-bold text-slate-400">{p.time}</span>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

            {activeTab === 'chat' && (
              <motion.div
                key="chat"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex flex-col h-[calc(100vh-200px)] pb-24"
              >
                <div className="space-y-2 mb-6">
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Ask Botanist</h2>
                  <p className="text-slate-500 font-medium">AI Expert Plant Care</p>
                </div>
                <div className="flex-1 bg-white rounded-[2.5rem] border border-slate-100 p-6 overflow-y-auto space-y-4 shadow-sm">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center text-white shrink-0">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl rounded-tl-none text-sm font-medium text-slate-700">
                      Hello! I'm your AI Botanist. How can I help your garden thrive today?
                    </div>
                  </div>
                </div>
                <div className="mt-4 relative">
                  <input 
                    type="text" 
                    placeholder="Ask about nutrients, light, or health..." 
                    className="w-full pl-6 pr-16 py-5 bg-white border border-slate-100 rounded-[2rem] text-sm font-medium shadow-lg focus:outline-none"
                  />
                  <button className="absolute right-2 top-2 w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30">
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </div>
              </motion.div>
            )}
            {activeTab === 'settings' && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 pb-24"
              >
                <div className="space-y-2">
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Settings</h2>
                  <p className="text-slate-500 font-medium">Manage your AiroBreath experience</p>
                </div>

                {/* User Profile */}
                <Card nightMode={nightMode} className="p-6 flex items-center gap-4 bg-gradient-to-br from-slate-800 to-slate-900 text-white border-none shadow-xl">
                  <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center text-blue-400">
                    <User className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="font-black text-lg">Shivanshu Choure</div>
                    <div className="text-xs text-slate-400 font-bold uppercase tracking-widest">Pro Member</div>
                  </div>
                  <button className="ml-auto p-2 bg-white/10 rounded-xl text-white/60 hover:text-white transition-colors">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </Card>

                {/* Settings Groups */}
                <div className="space-y-4">
                  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-1">Preferences</h3>
                  <Card nightMode={nightMode} className={cn("p-2 divide-y", nightMode ? "divide-slate-800" : "divide-slate-100")}>
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center">
                          <Bell className="w-5 h-5" />
                        </div>
                        <div>
                          <div className={cn("font-bold", nightMode ? "text-slate-100" : "text-slate-800")}>Notifications</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Alerts & Reminders</div>
                        </div>
                      </div>
                      <button 
                        onClick={() => setNotificationSettings(prev => ({ ...prev, enabled: !prev.enabled }))}
                        className={cn(
                          "w-10 h-5 rounded-full transition-colors relative",
                          notificationSettings.enabled ? "bg-emerald-500" : "bg-slate-200"
                        )}
                      >
                        <div className={cn(
                          "absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all",
                          notificationSettings.enabled ? "left-5.5" : "left-0.5"
                        )} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-500 flex items-center justify-center">
                          <Shield className="w-5 h-5" />
                        </div>
                        <div>
                          <div className={cn("font-bold", nightMode ? "text-slate-100" : "text-slate-800")}>Privacy</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Data & Security</div>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-300" />
                    </div>

                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
                          <Sun className="w-5 h-5" />
                        </div>
                        <div>
                          <div className={cn("font-bold", nightMode ? "text-slate-100" : "text-slate-800")}>Appearance</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Theme & Display</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setNightMode(!nightMode)}
                          className={cn(
                            "p-2 rounded-xl transition-colors",
                            nightMode ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-400"
                          )}
                        >
                          <Moon className="w-4 h-4" />
                        </button>
                        <Badge variant="default">{nightMode ? 'Dark' : 'Light'}</Badge>
                      </div>
                    </div>
                  </Card>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-1">Maintenance Log</h3>
                  <Card nightMode={nightMode} className="p-4 space-y-3">
                    {maintenanceLogs.map(log => (
                      <div key={log.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                            <Check className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-slate-800">{log.task}</div>
                            <div className="text-[10px] font-medium text-slate-400">{log.date}</div>
                          </div>
                        </div>
                        <Badge variant="success">Done</Badge>
                      </div>
                    ))}
                    <button className="w-full py-3 border-2 border-dashed border-slate-200 rounded-2xl text-xs font-bold text-slate-400 hover:border-blue-400 hover:text-blue-500 transition-all">
                      + Add Log Entry
                    </button>
                  </Card>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-1">Support</h3>
                  <Card nightMode={nightMode} className={cn("p-2 divide-y", nightMode ? "divide-slate-800" : "divide-slate-100")}>
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-500 flex items-center justify-center">
                          <HelpCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <div className={cn("font-bold", nightMode ? "text-slate-100" : "text-slate-800")}>Help Center</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Guides & FAQ</div>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-300" />
                    </div>

                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
                          <LogOut className="w-5 h-5" />
                        </div>
                        <div>
                          <div className={cn("font-bold", nightMode ? "text-slate-100" : "text-slate-800")}>Sign Out</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Account Session</div>
                        </div>
                      </div>
                      <button 
                        onClick={() => setIsLoggedIn(false)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
                      >
                        <LogOut className="w-5 h-5" />
                      </button>
                    </div>
                  </Card>
                </div>

                <div className="text-center pt-4">
                  <div className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">AiroBreath v2.4.0</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Navigation */}
        {!isExercising && (
          <nav className={cn(
            "fixed bottom-8 left-1/2 -translate-x-1/2 w-[calc(100%-48px)] max-w-md h-20 backdrop-blur-xl border rounded-[32px] shadow-2xl flex items-center justify-around px-4 z-50 transition-colors duration-500",
            nightMode ? "bg-slate-900/90 border-slate-800" : "bg-white/90 border-slate-200"
          )}>
            <NavButton 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')}
              icon={<Wind className="w-6 h-6" />}
              label="Home"
              nightMode={nightMode}
            />
            <NavButton 
              active={activeTab === 'tower'} 
              onClick={() => setActiveTab('tower')}
              icon={<Waves className="w-6 h-6" />}
              label="Tower"
              nightMode={nightMode}
            />
            <NavButton 
              active={activeTab === 'plants'} 
              onClick={() => setActiveTab('plants')}
              icon={<Leaf className="w-6 h-6" />}
              label="Plants"
              nightMode={nightMode}
            />
            <NavButton 
              active={activeTab === 'library'} 
              onClick={() => setActiveTab('library')}
              icon={<BookOpen className="w-6 h-6" />}
              label="Library"
              nightMode={nightMode}
            />
            <NavButton 
              active={activeTab === 'chat'} 
              onClick={() => setActiveTab('chat')}
              icon={<MessageSquare className="w-6 h-6" />}
              label="Chat"
              nightMode={nightMode}
            />
            <NavButton 
              active={activeTab === 'settings'} 
              onClick={() => setActiveTab('settings')}
              icon={<Settings className="w-6 h-6" />}
              label="Settings"
              nightMode={nightMode}
            />
          </nav>
        )}
      </div>
    </div>
  );
}

function NavButton({ active, onClick, icon, label, nightMode }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; nightMode?: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all duration-300",
        active ? "text-blue-600 scale-110" : (nightMode ? "text-slate-500 hover:text-slate-300" : "text-slate-400 hover:text-slate-600")
      )}
    >
      <div className={cn(
        "p-2 rounded-2xl transition-colors",
        active ? (nightMode ? "bg-blue-900/30" : "bg-blue-50") : "bg-transparent"
      )}>
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
    </button>
  );
}

// --- Breathing Player Component ---

function BreathingPlayer({ 
  exercise, 
  onCancel, 
  onComplete 
}: { 
  exercise: ExerciseConfig; 
  onCancel: () => void;
  onComplete: (session: BreathingSession) => void;
}) {
  const [phase, setPhase] = useState<BreathingPhase>('inhale');
  const [timeLeft, setTimeLeft] = useState(exercise.inhale);
  const [sessionTime, setSessionTime] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const totalCyclesToComplete = 5; // Complete after 5 cycles for demo

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Transition to next phase
          switch (phase) {
            case 'inhale':
              if (exercise.holdIn) {
                setPhase('hold');
                return exercise.holdIn;
              }
              setPhase('exhale');
              return exercise.exhale;
            case 'hold':
              setPhase('exhale');
              return exercise.exhale;
            case 'exhale':
              if (exercise.holdOut) {
                setPhase('rest');
                return exercise.holdOut;
              }
              setCycles(c => c + 1);
              setPhase('inhale');
              return exercise.inhale;
            case 'rest':
              setCycles(c => c + 1);
              setPhase('inhale');
              return exercise.inhale;
            default:
              return prev;
          }
        }
        return prev - 1;
      });
      setSessionTime(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, exercise, isPaused]);

  useEffect(() => {
    if (cycles >= totalCyclesToComplete) {
      onComplete({
        id: Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        duration: sessionTime,
        type: Object.keys(BREATHING_EXERCISES).find(key => BREATHING_EXERCISES[key] === exercise) as any || 'calm',
        completionRate: 1
      });
    }
  }, [cycles, totalCyclesToComplete, onComplete, sessionTime, exercise]);

  const phaseText = {
    inhale: 'Breathe In',
    hold: 'Hold',
    exhale: 'Breathe Out',
    rest: 'Rest'
  };

  const phaseSubtext = {
    inhale: 'Fill your lungs slowly',
    hold: 'Keep the air in',
    exhale: 'Release tension',
    rest: 'Prepare for next breath'
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-white z-[100] flex flex-col items-center justify-center p-6"
    >
      {/* Close Button */}
      <button 
        onClick={onCancel}
        className="absolute top-8 right-8 p-3 rounded-full bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
      >
        <RotateCcw className="w-6 h-6" />
      </button>

      {/* Progress Info */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 text-center">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Session Progress</div>
        <div className="flex gap-1 justify-center">
          {[...Array(totalCyclesToComplete)].map((_, i) => (
            <div 
              key={i} 
              className={cn(
                "w-8 h-1 rounded-full transition-all duration-500",
                i < cycles ? "bg-blue-500" : i === cycles ? "bg-blue-200" : "bg-slate-100"
              )} 
            />
          ))}
        </div>
      </div>

      {/* Visualizer */}
      <div className="relative w-72 h-72 flex items-center justify-center">
        {/* Animated Rings */}
        <AnimatePresence mode="popLayout">
          <motion.div
            key={phase}
            initial={{ scale: phase === 'inhale' ? 0.8 : 1.2, opacity: 0 }}
            animate={{ 
              scale: phase === 'inhale' ? 1.5 : (phase === 'exhale' ? 0.8 : 1.2),
              opacity: 0.2
            }}
            transition={{ duration: timeLeft, ease: "linear" }}
            className={cn("absolute inset-0 rounded-full blur-2xl", exercise.color)}
          />
        </AnimatePresence>

        {/* Main Circle */}
        <motion.div
          animate={{ 
            scale: phase === 'inhale' ? 1.4 : (phase === 'exhale' ? 0.8 : 1.2),
          }}
          transition={{ duration: timeLeft, ease: "linear" }}
          className={cn(
            "w-48 h-48 rounded-full flex flex-col items-center justify-center text-white shadow-2xl relative z-10",
            exercise.color
          )}
        >
          <div className="text-5xl font-bold tabular-nums">{timeLeft}</div>
          <div className="text-xs font-bold uppercase tracking-widest mt-1 opacity-80">Seconds</div>
        </motion.div>

        {/* Particle Effects (Simplified) */}
        <div className="absolute inset-0 pointer-events-none">
           {/* We could add SVG particles here for more flair */}
        </div>
      </div>

      {/* Text Instructions */}
      <div className="mt-20 text-center space-y-2">
        <motion.h3 
          key={phase}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl font-bold text-slate-800"
        >
          {phaseText[phase]}
        </motion.h3>
        <motion.p 
          key={`${phase}-sub`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-slate-500"
        >
          {phaseSubtext[phase]}
        </motion.p>
      </div>

      {/* Controls */}
      <div className="mt-16 flex items-center gap-8">
        <button 
          onClick={() => setIsPaused(!isPaused)}
          className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-all"
        >
          {isPaused ? <Play className="w-8 h-8 fill-current" /> : <Pause className="w-8 h-8 fill-current" />}
        </button>
      </div>

      {/* Exercise Info */}
      <div className="absolute bottom-12 left-0 right-0 px-12 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-2xl text-slate-400 text-sm">
          <Info className="w-4 h-4" />
          {exercise.name} Technique
        </div>
      </div>
    </motion.div>
  );
}
