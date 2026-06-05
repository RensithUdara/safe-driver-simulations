import type { HazardZone, LatLng } from "../types";

const EARTH_RADIUS_METERS = 6371000;

const toRadians = (value: number) => (value * Math.PI) / 180;

export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function findNearestHazard(
  position: LatLng,
  hazards: HazardZone[],
): { hazard: HazardZone; distance: number; isInside: boolean } | null {
  if (hazards.length === 0) {
    return null;
  }

  const nearest = hazards
    .map((hazard) => ({
      hazard,
      distance: distanceMeters(position, {
        lat: hazard.latitude,
        lng: hazard.longitude,
      }),
    }))
    .sort((a, b) => a.distance - b.distance)[0];

  return {
    ...nearest,
    isInside: nearest.distance <= nearest.hazard.radius,
  };
}

export function formatMeters(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(2)} km`;
  }

  return `${Math.round(value)} m`;
}
