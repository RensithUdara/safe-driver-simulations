import { collection, onSnapshot } from "firebase/firestore";
import type { HazardZone } from "../types";
import { fetchHazardsFromApi } from "./api";
import { firestoreDb } from "./firebase";

function toHazard(id: string, value: Record<string, unknown>): HazardZone | null {
  const latitude = Number(value.latitude);
  const longitude = Number(value.longitude);
  const radius = Number(value.radius);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(radius)) {
    return null;
  }

  return {
    id,
    name: String(value.name ?? `Hazard ${id}`),
    type: String(value.type ?? "hazard"),
    location: String(value.location ?? "Unknown location"),
    latitude,
    longitude,
    radius,
  };
}

export function listenToHazards(
  onChange: (hazards: HazardZone[]) => void,
  onError: (message: string) => void,
) {
  if (!firestoreDb) {
    let isMounted = true;

    const poll = () => {
      fetchHazardsFromApi()
        .then((hazards) => {
          if (isMounted) {
            onChange(hazards);
          }
        })
        .catch((error: Error) => onError(`Local API hazards unavailable: ${error.message}`));
    };

    poll();
    const intervalId = window.setInterval(poll, 2500);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }

  return onSnapshot(
    collection(firestoreDb, "hazards"),
    (snapshot) => {
      const hazards = snapshot.docs
        .map((doc) => toHazard(doc.id, doc.data()))
        .filter((hazard): hazard is HazardZone => Boolean(hazard));

      onChange(hazards);
    },
    (error) => onError(error.message),
  );
}
