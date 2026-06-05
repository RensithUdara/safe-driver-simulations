import { onValue, ref, set, update } from "firebase/database";
import type { DeviceGps } from "../types";
import { fetchGpsFromApi, registerDeviceWithApi, writeGpsToApi } from "./api";
import { realtimeDb } from "./firebase";

export function listenToDeviceGps(
  macAddress: string,
  onChange: (gps: DeviceGps | null) => void,
  onError: (message: string) => void,
) {
  if (!realtimeDb || !macAddress) {
    let isMounted = true;

    const poll = () => {
      fetchGpsFromApi(macAddress)
        .then((gps) => {
          if (isMounted) {
            onChange(gps);
          }
        })
        .catch((error: Error) => onError(`Local API GPS unavailable: ${error.message}`));
    };

    poll();
    const intervalId = window.setInterval(poll, 1200);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }

  const gpsRef = ref(realtimeDb, `devices/${macAddress}/gps`);

  return onValue(
    gpsRef,
    (snapshot) => {
      onChange(snapshot.exists() ? (snapshot.val() as DeviceGps) : null);
    },
    (error) => onError(error.message),
  );
}

export async function writeSimulatedGps(macAddress: string, gps: DeviceGps) {
  if (!realtimeDb) {
    await writeGpsToApi(macAddress, gps);
    return;
  }

  await update(ref(realtimeDb, `devices/${macAddress}`), {
    gps,
    status: "active",
    last_updated_date_time: new Date().toISOString(),
    last_active_date_time: new Date().toISOString(),
  });
}

export async function ensureDemoDevice(macAddress: string, vehicleRegNo: string) {
  if (!realtimeDb) {
    await registerDeviceWithApi(macAddress, vehicleRegNo);
    return;
  }

  await set(ref(realtimeDb, `devices/${macAddress}/vehicle_reg_no`), vehicleRegNo);
  await update(ref(realtimeDb, `devices/${macAddress}`), {
    is_registered: true,
    is_verified: true,
    status: "active",
    last_updated_date_time: new Date().toISOString(),
  });
}
