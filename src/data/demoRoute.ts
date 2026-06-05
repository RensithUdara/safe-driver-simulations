import type { HazardZone, LatLng } from "../types";

export const demoHazard: HazardZone = {
  id: "demo-accident-kurunegala",
  name: "Hazard at 7.5120, 80.4145",
  type: "accident",
  location: "Detected Location",
  latitude: 7.512029010662847,
  longitude: 80.41453433614016,
  radius: 500,
};

export const demoRoute: LatLng[] = [
  { lat: 7.5054, lng: 80.4078 },
  { lat: 7.5062, lng: 80.4086 },
  { lat: 7.5071, lng: 80.4095 },
  { lat: 7.5081, lng: 80.4105 },
  { lat: 7.5091, lng: 80.4115 },
  { lat: 7.5101, lng: 80.4124 },
  { lat: 7.5111, lng: 80.4133 },
  { lat: 7.512, lng: 80.4142 },
  { lat: 7.5126, lng: 80.4151 },
  { lat: 7.5131, lng: 80.416 },
  { lat: 7.5138, lng: 80.4171 },
  { lat: 7.5147, lng: 80.4182 },
  { lat: 7.5156, lng: 80.4192 },
  { lat: 7.5164, lng: 80.4201 },
];

export const routeCenter: LatLng = {
  lat: demoHazard.latitude,
  lng: demoHazard.longitude,
};
