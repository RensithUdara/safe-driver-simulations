import type { DeviceGps, HazardZone } from "../types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.error || `Request failed: ${response.status}`);
  }

  return body as T;
}

export async function fetchHazardsFromApi(): Promise<HazardZone[]> {
  const body = await request<{ hazards: HazardZone[] }>("/api/hazards");
  return body.hazards;
}

export async function fetchGpsFromApi(macAddress: string): Promise<DeviceGps | null> {
  const body = await request<{ gps: DeviceGps | null }>(
    `/api/devices/${encodeURIComponent(macAddress)}/gps`,
  );
  return body.gps;
}

export async function writeGpsToApi(macAddress: string, gps: DeviceGps): Promise<void> {
  await request(`/api/devices/${encodeURIComponent(macAddress)}/gps`, {
    method: "POST",
    body: JSON.stringify(gps),
  });
}

export async function registerDeviceWithApi(
  macAddress: string,
  vehicleRegNo: string,
): Promise<void> {
  await request(`/api/devices/${encodeURIComponent(macAddress)}/register`, {
    method: "POST",
    body: JSON.stringify({ vehicleRegNo }),
  });
}
