import express from "express";
import admin from "firebase-admin";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.PORT || 8787);
const DATABASE_URL =
  process.env.FIREBASE_DATABASE_URL ||
  "https://safe-driver-system-default-rtdb.firebaseio.com";
const SERVICE_ACCOUNT_PATH =
  process.env.ADMIN_SDK_PATH ||
  path.resolve(process.cwd(), "../firebase-admin-sdk/serviceAccountKey.json");

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }

  next();
});

function initFirebase() {
  if (admin.apps.length) {
    return;
  }

  if (!fs.existsSync(SERVICE_ACCOUNT_PATH)) {
    throw new Error(`Firebase Admin service account not found: ${SERVICE_ACCOUNT_PATH}`);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, "utf8"));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: DATABASE_URL,
  });
}

function normalizeGps(value) {
  if (!value) {
    return null;
  }

  return {
    latitude: Number(value.latitude),
    longitude: Number(value.longitude),
    speed: Number(value.speed || 0),
    active_speed: Boolean(value.active_speed),
    timestamp: value.timestamp || Date.now(),
  };
}

function normalizeHazard(doc) {
  const data = doc.data();
  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);
  const radius = Number(data.radius);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(radius)) {
    return null;
  }

  return {
    id: doc.id,
    name: String(data.name || `Hazard ${doc.id}`),
    type: String(data.type || "hazard"),
    location: String(data.location || "Unknown location"),
    latitude,
    longitude,
    radius,
  };
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    firebaseAdminReady: admin.apps.length > 0,
    databaseUrl: DATABASE_URL,
  });
});

app.get("/api/hazards", async (_req, res) => {
  try {
    const snapshot = await admin.firestore().collection("hazards").get();
    const hazards = snapshot.docs.map(normalizeHazard).filter(Boolean);
    res.json({ hazards });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/devices/:mac/gps", async (req, res) => {
  try {
    const snapshot = await admin.database().ref(`devices/${req.params.mac}/gps`).get();
    res.json({ gps: normalizeGps(snapshot.val()) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/devices/:mac/register", async (req, res) => {
  try {
    const vehicleRegNo = String(req.body.vehicleRegNo || "");
    const now = new Date().toISOString();

    await admin.database().ref(`devices/${req.params.mac}`).update({
      vehicle_reg_no: vehicleRegNo,
      is_registered: true,
      is_verified: true,
      status: "active",
      last_updated_date_time: now,
      last_active_date_time: now,
    });

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/devices/:mac/gps", async (req, res) => {
  try {
    const gps = normalizeGps(req.body);

    if (!gps) {
      res.status(400).json({ error: "Valid GPS body is required" });
      return;
    }

    const now = new Date().toISOString();
    await admin.database().ref(`devices/${req.params.mac}`).update({
      gps,
      status: "active",
      last_updated_date_time: now,
      last_active_date_time: now,
    });

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

try {
  initFirebase();
  app.listen(PORT, "127.0.0.1", () => {
    console.log(`SafeDriver hazard simulation API running on http://127.0.0.1:${PORT}`);
    console.log(`Using Firebase Admin SDK: ${SERVICE_ACCOUNT_PATH}`);
  });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
