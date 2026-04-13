export interface BreathingSession {
  id: string;
  timestamp: number;
  duration: number; // in seconds
  type: 'box' | '478' | 'calm' | 'focus';
  completionRate: number; // 0 to 1
}

export interface AirQualityData {
  aqi: number;
  city: string;
  pollutants: {
    pm25: number;
    pm10: number;
    o3: number;
    no2: number;
  };
  status: 'Good' | 'Fair' | 'Moderate' | 'Poor' | 'Very Poor';
}

export interface PlantAnalysis {
  healthScore: number;
  status: string;
  issues: string[];
  recommendations: string[];
  timestamp: number;
}

export interface WateringSchedule {
  enabled: boolean;
  frequency: 'daily' | 'interval';
  intervalHours?: number;
  time?: string; // HH:mm format
}

export interface Plant {
  id: string;
  name: string;
  species: string;
  health: number; // 0 to 100
  moisture: number; // 0 to 100
  growthStage: 'Seedling' | 'Vegetative' | 'Flowering' | 'Harvest';
  lastWatered: number; // timestamp
  plantedAt: number; // timestamp
  photoUrl?: string;
  analysis?: PlantAnalysis;
  schedule?: WateringSchedule;
}

export interface HydroTowerStatus {
  waterLevel: number; // 0 to 100
  nutrientLevel: number; // 0 to 100
  fanSpeed: number; // 0 to 100
  lightsOn: boolean;
  pumpActive: boolean;
  filterLife: number; // 0 to 100
  plantHealth: number; // 0 to 100
  purifiedVolume: number; // in m3
  leafTemp: number; // in Celsius
  towerHumidity: number; // 0 to 100
  mistIntensity: number; // 0 to 100
  purificationMode: 'Auto' | 'Turbo' | 'Silent' | 'Eco';
  growthStage: 'Seedling' | 'Vegetative' | 'Flowering' | 'Harvest';
  moistureTarget: number; // 0 to 100
  plants: Plant[];
}

export interface HistoricalAQI {
  timestamp: number;
  aqi: number;
  pm25: number;
  pm10: number;
}

export interface Notification {
  id: string;
  type: 'watering' | 'nutrient' | 'filter' | 'system';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  plantId?: string;
}

export interface NotificationSettings {
  wateringThreshold: number; // moisture %
  nutrientInterval: number; // days
  filterThreshold: number; // %
  enabled: boolean;
}

export type BreathingPhase = 'inhale' | 'hold' | 'exhale' | 'rest';

export interface ExerciseConfig {
  name: string;
  description: string;
  inhale: number;
  holdIn?: number;
  exhale: number;
  holdOut?: number;
  color: string;
}
