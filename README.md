# SafeDriver Hazard Zone Warning Simulation

Browser demo for the university panel presentation. It shows a simulated bus device moving on a map, writes GPS updates to Firebase Realtime Database, reads hazard circles from Firestore, and plays a voice warning when the bus enters a hazard zone.

## What It Demonstrates

- Device MAC address is used as the Realtime Database key.
- Bus GPS is written to `devices/{MAC_ADDRESS}/gps`.
- Hazards are read from the Firestore `hazards` collection.
- Hazard radius is drawn as a map circle.
- Warning state changes from safe to approaching to inside hazard zone.
- Browser voice warning plays once when entering the zone.

## Firebase Paths

Realtime Database:

```text
devices/{MAC_ADDRESS}/gps
  latitude
  longitude
  speed
  active_speed
  timestamp
```

Firestore:

```text
hazards/{hazardId}
  latitude
  longitude
  radius
  name
  type
  location
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env`.

3. Fill Firebase Web config and Google Maps key:

```text
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_DATABASE_URL=https://safe-driver-system-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=safe-driver-system
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_GOOGLE_MAPS_API_KEY=
```

4. Start the local Firebase Admin API. This uses the backend service account by default:

```bash
npm run server
```

Default Admin SDK path:

```text
../firebase-admin-sdk/serviceAccountKey.json
```

5. Start the map UI in a second terminal:

```bash
npm run dev
```

6. Open the local URL shown by Vite.

If port `5173` is already used, Vite will choose another port such as `5174`.

## Presentation Flow

1. Enter or keep the demo MAC address, for example `48:89:E7:FA:15:AE`.
2. Click **Start**.
3. Watch the bus marker move along the route.
4. Show Firebase Realtime Database updating under `devices/{MAC}/gps`.
5. When the bus reaches the hazard circle, the warning panel turns red and voice alert plays.
6. Use **Reset** to replay the demonstration.

## Notes

- If Firebase Web config is missing, run `npm run server`; the UI will use the local Admin API fallback for hazards and GPS writes.
- If Google Maps key is missing, paste it into the key field in the UI and save it.
- The included demo route is centered around the hazard shown in the provided screenshot:

```text
7.512029010662847, 80.41453433614016
radius: 500m
```
