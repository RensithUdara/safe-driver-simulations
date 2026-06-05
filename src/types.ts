export type LatLng = {
  lat: number;
  lng: number;
};

export type HazardZone = {
  id: string;
  name: string;
  type: string;
  location: string;
  latitude: number;
  longitude: number;
  radius: number;
};

export type DeviceGps = {
  latitude: number;
  longitude: number;
  speed: number;
  active_speed: boolean;
  timestamp: number | string;
};

export type SimulatorStatus = "idle" | "running" | "paused" | "complete";

export type WarningEvent = {
  id: string;
  hazardName: string;
  hazardType: string;
  distanceMeters: number;
  triggeredAt: string;
};
