import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ThingSpeak configuration
const CHANNEL_ID = "3016373";
const READ_API_KEY = "352S3YASIH47C4EP";
const BASE_URL = `https://api.thingspeak.com/channels/${CHANNEL_ID}/feeds.json`;

// Sensor definitions
export const SENSORS = [
  {
    key: "field1",
    name: "CO2",
    unit: "ppm",
    icon: "molecule-co2",
    thresholds: { moderate: 1000, danger: 2000 },
  },
  {
    key: "field2",
    name: "Temperature",
    unit: "°C",
    icon: "thermometer",
    thresholds: { moderate: 30, danger: 40 },
  },
  {
    key: "field3",
    name: "Humidity",
    unit: "%",
    icon: "water-percent",
    thresholds: { moderate: 70, danger: 90 },
  },
  {
    key: "field4",
    name: "Smoke",
    unit: "ppm",
    icon: "smoke",
    thresholds: { moderate: 200, danger: 400 },
  },
  {
    key: "field5",
    name: "Ammonia",
    unit: "ppm",
    icon: "flask",
    thresholds: { moderate: 25, danger: 50 },
  },
  {
    key: "field6",
    name: "Benzene",
    unit: "ppm",
    icon: "hexagon-outline",
    thresholds: { moderate: 1, danger: 5 },
  },
  {
    key: "field7",
    name: "Dust",
    unit: "µg/m³",
    icon: "grain",
    thresholds: { moderate: 35, danger: 75 },
  },
  {
    key: "field8",
    name: "LPG",
    unit: "ppm",
    icon: "fire",
    thresholds: { moderate: 1000, danger: 2000 },
  },
];

export type SensorStatus = "safe" | "moderate" | "danger" | "unknown";

export interface SensorReading {
  key: string;
  name: string;
  unit: string;
  icon: string;
  value: number | null;
  status: SensorStatus;
  thresholds: { moderate: number; danger: number };
}

export interface FeedEntry {
  created_at: string;
  field1?: string;
  field2?: string;
  field3?: string;
  field4?: string;
  field5?: string;
  field6?: string;
  field7?: string;
  field8?: string;
}

export interface AQIInfo {
  value: number;
  label: string;
  status: SensorStatus;
}

export interface Warning {
  sensor: string;
  message: string;
  symptoms: string[];
  status: SensorStatus;
}

export interface Settings {
  theme: "dark" | "light" | "system";
  refreshInterval: number; // seconds
  autoRefresh: boolean;
  notifications: boolean;
  fontSize: "small" | "medium" | "large";
  useImperial: boolean;
}

interface AppContextType {
  sensors: SensorReading[];
  historicalData: FeedEntry[];
  aqi: AQIInfo;
  warnings: Warning[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  lastUpdated: Date | null;
  settings: Settings;
  refreshData: () => Promise<void>;
  updateSettings: (settings: Partial<Settings>) => void;
}

const defaultSettings: Settings = {
  theme: "dark",
  refreshInterval: 30,
  autoRefresh: true,
  notifications: true,
  fontSize: "medium",
  useImperial: false,
};

const AppContext = createContext<AppContextType | null>(null);

// Calculate sensor status
function getSensorStatus(
  value: number | null,
  thresholds: { moderate: number; danger: number }
): SensorStatus {
  if (value === null) return "unknown";
  if (value >= thresholds.danger) return "danger";
  if (value >= thresholds.moderate) return "moderate";
  return "safe";
}

// Calculate AQI based on CO2 and dust (simplified)
function calculateAQI(sensors: SensorReading[]): AQIInfo {
  const co2 = sensors.find((s) => s.key === "field1")?.value;
  const dust = sensors.find((s) => s.key === "field7")?.value;
  const smoke = sensors.find((s) => s.key === "field4")?.value;

  let aqiValue = 50; // default good
  if (co2 !== null && co2 !== undefined) {
    if (co2 > 2000) aqiValue = Math.max(aqiValue, 200);
    else if (co2 > 1000) aqiValue = Math.max(aqiValue, 150);
    else if (co2 > 700) aqiValue = Math.max(aqiValue, 100);
  }
  if (dust !== null && dust !== undefined) {
    if (dust > 75) aqiValue = Math.max(aqiValue, 200);
    else if (dust > 35) aqiValue = Math.max(aqiValue, 150);
    else if (dust > 12) aqiValue = Math.max(aqiValue, 100);
  }
  if (smoke !== null && smoke !== undefined) {
    if (smoke > 400) aqiValue = Math.max(aqiValue, 200);
    else if (smoke > 200) aqiValue = Math.max(aqiValue, 150);
  }

  let label = "Good";
  let status: SensorStatus = "safe";
  if (aqiValue >= 200) {
    label = "Very Unhealthy";
    status = "danger";
  } else if (aqiValue >= 150) {
    label = "Unhealthy";
    status = "danger";
  } else if (aqiValue >= 100) {
    label = "Sensitive";
    status = "moderate";
  } else if (aqiValue >= 51) {
    label = "Moderate";
    status = "moderate";
  }

  return { value: aqiValue, label, status };
}

// Generate warnings
function generateWarnings(sensors: SensorReading[]): Warning[] {
  const warnings: Warning[] = [];

  const warningMessages: Record<
    string,
    { moderate: { msg: string; symptoms: string[] }; danger: { msg: string; symptoms: string[] } }
  > = {
    field1: {
      moderate: {
        msg: "CO2 levels elevated",
        symptoms: ["Drowsiness", "Headache", "Reduced concentration"],
      },
      danger: {
        msg: "Dangerous CO2 levels detected",
        symptoms: ["Severe headache", "Dizziness", "Loss of consciousness"],
      },
    },
    field2: {
      moderate: {
        msg: "High temperature detected",
        symptoms: ["Discomfort", "Heat stress risk"],
      },
      danger: {
        msg: "Extreme temperature — heat hazard",
        symptoms: ["Heat stroke", "Hyperthermia", "Organ damage"],
      },
    },
    field3: {
      moderate: {
        msg: "High humidity detected",
        symptoms: ["Discomfort", "Mold growth risk"],
      },
      danger: {
        msg: "Very high humidity — health risk",
        symptoms: ["Respiratory issues", "Mold exposure"],
      },
    },
    field4: {
      moderate: {
        msg: "Smoke detected",
        symptoms: ["Eye irritation", "Coughing"],
      },
      danger: {
        msg: "Dangerous smoke levels",
        symptoms: ["Severe respiratory damage", "Carbon monoxide risk"],
      },
    },
    field5: {
      moderate: {
        msg: "Ammonia levels elevated",
        symptoms: ["Eye and throat irritation"],
      },
      danger: {
        msg: "Dangerous ammonia concentration",
        symptoms: ["Burns to eyes/lungs", "Severe respiratory distress"],
      },
    },
    field6: {
      moderate: {
        msg: "Benzene detected",
        symptoms: ["Dizziness", "Headache"],
      },
      danger: {
        msg: "Hazardous benzene levels — carcinogen",
        symptoms: ["Bone marrow damage", "Cancer risk", "Immune suppression"],
      },
    },
    field7: {
      moderate: {
        msg: "Dust/PM2.5 elevated",
        symptoms: ["Irritated airways", "Reduced lung function"],
      },
      danger: {
        msg: "Hazardous dust concentration",
        symptoms: ["Lung disease", "Cardiovascular effects"],
      },
    },
    field8: {
      moderate: {
        msg: "LPG gas detected",
        symptoms: ["Dizziness", "Nausea"],
      },
      danger: {
        msg: "Dangerous LPG leak — fire/explosion risk",
        symptoms: ["Asphyxiation", "Explosion hazard", "Severe burns"],
      },
    },
  };

  for (const sensor of sensors) {
    if (sensor.status === "moderate" || sensor.status === "danger") {
      const msgs = warningMessages[sensor.key];
      if (msgs) {
        const level = sensor.status === "danger" ? msgs.danger : msgs.moderate;
        warnings.push({
          sensor: sensor.name,
          message: level.msg,
          symptoms: level.symptoms,
          status: sensor.status,
        });
      }
    }
  }

  return warnings;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [sensors, setSensors] = useState<SensorReading[]>(
    SENSORS.map((s) => ({
      ...s,
      value: null,
      status: "unknown" as SensorStatus,
    }))
  );
  const [historicalData, setHistoricalData] = useState<FeedEntry[]>([]);
  const [aqi, setAqi] = useState<AQIInfo>({ value: 0, label: "Loading", status: "unknown" });
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load settings from AsyncStorage
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const stored = await AsyncStorage.getItem("@airsense_settings");
        if (stored) {
          setSettings((prev) => ({ ...prev, ...JSON.parse(stored) }));
        }
      } catch (e) {
        // ignore
      }
    };
    loadSettings();
  }, []);

  const refreshData = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      // Fetch latest 100 entries
      const response = await fetch(
        `${BASE_URL}?api_key=${READ_API_KEY}&results=100`
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const feeds: FeedEntry[] = data.feeds || [];

      setHistoricalData(feeds);

      // Parse latest entry
      if (feeds.length > 0) {
        const latest = feeds[feeds.length - 1];
        const updatedSensors: SensorReading[] = SENSORS.map((s) => {
          const raw = latest[s.key as keyof FeedEntry];
          const value = raw !== undefined && raw !== null ? parseFloat(raw) : null;
          const status = getSensorStatus(
            isNaN(value as number) ? null : value,
            s.thresholds
          );
          return { ...s, value: isNaN(value as number) ? null : value, status };
        });

        setSensors(updatedSensors);
        setAqi(calculateAQI(updatedSensors));
        setWarnings(generateWarnings(updatedSensors));
        setLastUpdated(new Date());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch data");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Auto-refresh
  useEffect(() => {
    refreshData();
    if (settings.autoRefresh) {
      intervalRef.current = setInterval(refreshData, settings.refreshInterval * 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [settings.autoRefresh, settings.refreshInterval, refreshData]);

  const updateSettings = useCallback(
    async (newSettings: Partial<Settings>) => {
      const updated = { ...settings, ...newSettings };
      setSettings(updated);
      try {
        await AsyncStorage.setItem("@airsense_settings", JSON.stringify(updated));
      } catch (e) {
        // ignore
      }
    },
    [settings]
  );

  return (
    <AppContext.Provider
      value={{
        sensors,
        historicalData,
        aqi,
        warnings,
        isLoading,
        isRefreshing,
        error,
        lastUpdated,
        settings,
        refreshData,
        updateSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
