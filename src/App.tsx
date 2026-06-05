import {
  AlertTriangle,
  Bus,
  KeyRound,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { demoHazard, demoRoute, routeCenter } from "./data/demoRoute";
import { findNearestHazard, formatMeters } from "./lib/geo";
import { loadGoogleMaps } from "./lib/googleMaps";
import { speakHazardWarning } from "./lib/speech";
import { ensureDemoDevice, listenToDeviceGps, writeSimulatedGps } from "./services/deviceService";
import { isFirebaseConfigured } from "./services/firebase";
import { listenToHazards } from "./services/hazardService";
import type { DeviceGps, HazardZone, LatLng, SimulatorStatus, WarningEvent } from "./types";

const DEFAULT_MAC = "48:89:E7:FA:15:AE";
const DEFAULT_REG_NO = "NB-8888";
const MAP_KEY_STORAGE = "safedriver-hazard-demo-google-map-key";

function toGps(position: LatLng, speed: number): DeviceGps {
  return {
    latitude: Number(position.lat.toFixed(7)),
    longitude: Number(position.lng.toFixed(7)),
    speed,
    active_speed: speed > 0,
    timestamp: Date.now(),
  };
}

export function App() {
  const [macAddress, setMacAddress] = useState(DEFAULT_MAC);
  const [vehicleRegNo, setVehicleRegNo] = useState(DEFAULT_REG_NO);
  const [status, setStatus] = useState<SimulatorStatus>("idle");
  const [routeIndex, setRouteIndex] = useState(0);
  const [tickMs, setTickMs] = useState(900);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [remoteGps, setRemoteGps] = useState<DeviceGps | null>(null);
  const [hazards, setHazards] = useState<HazardZone[]>([demoHazard]);
  const [firebaseError, setFirebaseError] = useState("");
  const [mapError, setMapError] = useState("");
  const [warningHistory, setWarningHistory] = useState<WarningEvent[]>([]);
  const [mapApiKey, setMapApiKey] = useState(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || localStorage.getItem(MAP_KEY_STORAGE) || "",
  );
  const lastTriggeredHazardRef = useRef<string | null>(null);

  const simulatedPosition = demoRoute[routeIndex] ?? demoRoute[0];
  const currentPosition = remoteGps
    ? { lat: Number(remoteGps.latitude), lng: Number(remoteGps.longitude) }
    : simulatedPosition;

  const nearest = useMemo(
    () => findNearestHazard(currentPosition, hazards.length ? hazards : [demoHazard]),
    [currentPosition, hazards],
  );

  const activeHazard = nearest?.isInside ? nearest.hazard : null;
  const isApproaching = Boolean(nearest && !nearest.isInside && nearest.distance <= nearest.hazard.radius + 300);

  useEffect(() => {
    const unsubscribe = listenToHazards(
      (items) => setHazards(items.length ? items : [demoHazard]),
      (message) => {
        setFirebaseError(`Firestore hazards unavailable: ${message}`);
        setHazards([demoHazard]);
      },
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = listenToDeviceGps(
      macAddress.trim(),
      setRemoteGps,
      (message) => setFirebaseError(`Realtime Database GPS unavailable: ${message}`),
    );

    return unsubscribe;
  }, [macAddress]);

  useEffect(() => {
    if (!activeHazard) {
      lastTriggeredHazardRef.current = null;
      return;
    }

    if (lastTriggeredHazardRef.current === activeHazard.id) {
      return;
    }

    lastTriggeredHazardRef.current = activeHazard.id;

    if (voiceEnabled) {
      speakHazardWarning(activeHazard.type, activeHazard.name);
    }

    setWarningHistory((items) => [
      {
        id: `${activeHazard.id}-${Date.now()}`,
        hazardName: activeHazard.name,
        hazardType: activeHazard.type,
        distanceMeters: nearest?.distance ?? 0,
        triggeredAt: new Date().toLocaleTimeString(),
      },
      ...items.slice(0, 5),
    ]);
  }, [activeHazard, nearest?.distance, voiceEnabled]);

  useEffect(() => {
    if (status !== "running") {
      return;
    }

    const id = window.setInterval(() => {
      setRouteIndex((current) => {
        const nextIndex = current + 1;

        if (nextIndex >= demoRoute.length) {
          setStatus("complete");
          return current;
        }

        const nextPosition = demoRoute[nextIndex];
        const speed = Math.round(32 + nextIndex * 1.8);

        writeSimulatedGps(macAddress.trim(), toGps(nextPosition, speed)).catch((error: Error) =>
          setFirebaseError(`GPS write failed: ${error.message}`),
        );

        return nextIndex;
      });
    }, tickMs);

    return () => window.clearInterval(id);
  }, [macAddress, status, tickMs]);

  const startSimulation = async () => {
    setFirebaseError("");
    setRemoteGps(null);
    setStatus("running");

    try {
      await ensureDemoDevice(macAddress.trim(), vehicleRegNo.trim());
      await writeSimulatedGps(macAddress.trim(), toGps(demoRoute[routeIndex], 28));
    } catch (error) {
      setFirebaseError(error instanceof Error ? error.message : "Firebase write failed");
    }
  };

  const resetSimulation = async () => {
    setStatus("idle");
    setRouteIndex(0);
    setRemoteGps(null);
    lastTriggeredHazardRef.current = null;
    setWarningHistory([]);

    try {
      await writeSimulatedGps(macAddress.trim(), toGps(demoRoute[0], 0));
    } catch (error) {
      setFirebaseError(error instanceof Error ? error.message : "Firebase write failed");
    }
  };

  const saveMapKey = () => {
    localStorage.setItem(MAP_KEY_STORAGE, mapApiKey.trim());
    window.location.reload();
  };

  return (
    <main className="app-shell">
      <section className="control-panel">
        <div className="brand-block">
          <div className="brand-mark">
            <Bus size={24} />
          </div>
          <div>
            <p className="eyebrow">SafeDriver demonstration</p>
            <h1>Hazard zone warning simulator</h1>
          </div>
        </div>

        <div className="panel-section">
          <label>
            Device MAC address
            <input value={macAddress} onChange={(event) => setMacAddress(event.target.value.toUpperCase())} />
          </label>
          <label>
            Vehicle registration
            <input value={vehicleRegNo} onChange={(event) => setVehicleRegNo(event.target.value.toUpperCase())} />
          </label>
        </div>

        <div className="panel-section">
          <div className="button-row">
            <button className="primary-button" onClick={startSimulation} disabled={status === "running"}>
              <Play size={18} />
              Start
            </button>
            <button onClick={() => setStatus("paused")} disabled={status !== "running"}>
              <Pause size={18} />
              Pause
            </button>
            <button onClick={resetSimulation}>
              <RotateCcw size={18} />
              Reset
            </button>
          </div>
          <label>
            Simulation step speed
            <input
              type="range"
              min="350"
              max="1600"
              step="50"
              value={tickMs}
              onChange={(event) => setTickMs(Number(event.target.value))}
            />
          </label>
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={voiceEnabled}
              onChange={(event) => setVoiceEnabled(event.target.checked)}
            />
            <span>
              <Volume2 size={16} />
              Voice warning
            </span>
          </label>
        </div>

        <div className={`warning-panel ${activeHazard ? "danger" : isApproaching ? "approach" : ""}`}>
          <div className="warning-icon">
            <AlertTriangle size={22} />
          </div>
          <div>
            <p className="status-label">{activeHazard ? "Inside hazard zone" : isApproaching ? "Approaching hazard" : "Safe route"}</p>
            <h2>{activeHazard?.name ?? nearest?.hazard.name ?? "No active hazard"}</h2>
            <p>
              {nearest
                ? `${formatMeters(nearest.distance)} from ${nearest.hazard.type} zone`
                : "Waiting for hazard data"}
            </p>
          </div>
        </div>

        <div className="metrics-grid">
          <Metric label="Simulation" value={status} />
          <Metric label="Route point" value={`${routeIndex + 1}/${demoRoute.length}`} />
          <Metric label="Speed" value={`${Math.round(remoteGps?.speed ?? (status === "running" ? 35 : 0))} km/h`} />
          <Metric label="Hazards" value={`${hazards.length}`} />
        </div>

        <div className="panel-section compact">
          <p className="section-title">Live Firebase paths</p>
          <code>devices/{macAddress || "MAC"}/gps</code>
          <code>hazards</code>
          <p className={isFirebaseConfigured ? "ok-text" : "muted-text"}>
            {isFirebaseConfigured
              ? "Firebase Web config detected"
              : "Using local Admin API fallback when server is running"}
          </p>
        </div>

        <div className="panel-section compact">
          <label>
            Google Maps key
            <div className="key-row">
              <input
                type="password"
                value={mapApiKey}
                onChange={(event) => setMapApiKey(event.target.value)}
                placeholder="Paste browser key"
              />
              <button aria-label="Save Google Maps key" onClick={saveMapKey}>
                <KeyRound size={18} />
              </button>
            </div>
          </label>
        </div>

        {(firebaseError || mapError) && (
          <div className="error-panel">
            {firebaseError && <p>{firebaseError}</p>}
            {mapError && <p>{mapError}</p>}
          </div>
        )}

        <div className="panel-section compact history">
          <p className="section-title">Warning history</p>
          {warningHistory.length === 0 ? (
            <p className="muted-text">No warning triggered yet.</p>
          ) : (
            warningHistory.map((item) => (
              <div className="history-item" key={item.id}>
                <strong>{item.hazardType}</strong>
                <span>{item.triggeredAt}</span>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="map-stage">
        <MapView
          apiKey={mapApiKey.trim()}
          position={currentPosition}
          hazards={hazards.length ? hazards : [demoHazard]}
          activeHazardId={activeHazard?.id ?? null}
          route={demoRoute}
          onError={setMapError}
        />
        <div className="map-overlay">
          <MapPin size={18} />
          <span>
            {currentPosition.lat.toFixed(6)}, {currentPosition.lng.toFixed(6)}
          </span>
        </div>
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MapView({
  apiKey,
  position,
  hazards,
  activeHazardId,
  route,
  onError,
}: {
  apiKey: string;
  position: LatLng;
  hazards: HazardZone[];
  activeHazardId: string | null;
  route: LatLng[];
  onError: (message: string) => void;
}) {
  const mapEl = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const busMarkerRef = useRef<google.maps.Marker | null>(null);
  const circlesRef = useRef<google.maps.Circle[]>([]);
  const hazardMarkersRef = useRef<google.maps.Marker[]>([]);
  const routeRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!apiKey) {
      onError("Google Maps key is required for the live map.");
      return;
    }

    loadGoogleMaps(apiKey)
      .then(() => {
        if (!mapEl.current || mapRef.current) {
          return;
        }

        mapRef.current = new google.maps.Map(mapEl.current, {
          center: routeCenter,
          zoom: 15,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          clickableIcons: false,
          styles: [
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] },
          ],
        });

        routeRef.current = new google.maps.Polyline({
          path: route,
          strokeColor: "#2563eb",
          strokeOpacity: 0.9,
          strokeWeight: 5,
          map: mapRef.current,
        });

        busMarkerRef.current = new google.maps.Marker({
          map: mapRef.current,
          position,
          title: "Simulated SafeDriver bus",
          icon: {
            path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
            scale: 7,
            fillColor: "#0f172a",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
            rotation: 45,
          },
        });

        onError("");
      })
      .catch((error: Error) => onError(error.message));
  }, [apiKey, onError, position, route]);

  useEffect(() => {
    if (!mapRef.current || !busMarkerRef.current) {
      return;
    }

    busMarkerRef.current.setPosition(position);
    mapRef.current.panTo(position);
  }, [position]);

  useEffect(() => {
    if (!mapRef.current) {
      return;
    }

    circlesRef.current.forEach((circle) => circle.setMap(null));
    hazardMarkersRef.current.forEach((marker) => marker.setMap(null));

    circlesRef.current = hazards.map((hazard) => {
      const isActive = hazard.id === activeHazardId;

      return new google.maps.Circle({
        map: mapRef.current,
        center: { lat: hazard.latitude, lng: hazard.longitude },
        radius: hazard.radius,
        strokeColor: isActive ? "#dc2626" : "#f59e0b",
        strokeOpacity: 0.95,
        strokeWeight: isActive ? 4 : 2,
        fillColor: isActive ? "#dc2626" : "#f59e0b",
        fillOpacity: isActive ? 0.24 : 0.14,
      });
    });

    hazardMarkersRef.current = hazards.map(
      (hazard) =>
        new google.maps.Marker({
          map: mapRef.current,
          position: { lat: hazard.latitude, lng: hazard.longitude },
          title: hazard.name,
          label: {
            text: hazard.type.slice(0, 1).toUpperCase(),
            color: "#ffffff",
            fontWeight: "700",
          },
        }),
    );
  }, [activeHazardId, hazards]);

  return (
    <div className="map-wrap">
      {!apiKey && (
        <div className="map-placeholder">
          <KeyRound size={28} />
          <strong>Paste a Google Maps key to render the live route map.</strong>
        </div>
      )}
      <div className="map-canvas" ref={mapEl} />
    </div>
  );
}
