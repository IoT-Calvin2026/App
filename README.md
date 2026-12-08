# Garden Guard App

Garden Guard is a static web app hosted by Firebase. The dashboard reads
Firestore directly with the Firebase Web SDK without sign-in. No custom
server/API is required.

## Firestore data

The dashboard reads `event`, `motion_detection`, and `sensor_reading` in the
`garden-guard-2ef76` project without sign-in. Client-side writes are denied by
[`firestore.rules`](./firestore.rules).
The Live Feed resolves each motion record's `imagePath` under
`detections/` in the configured Firebase Storage bucket. Those images are
publicly readable under [`storage.rules`](./storage.rules).

The web app is registered in Firebase. Its client configuration is in
[`public/api.js`](./public/api.js); Firebase web API keys identify the project
and are expected to be present in browser code. Firestore Security Rules control
access; hiding this configuration does not secure the data.

## Firebase setup

1. Deploy the read-only rules for Firestore and Storage:

   ```bash
   firebase deploy --only firestore:rules,storage
   ```

   The deployed project must allow anonymous reads on `event`,
   `motion_detection`, and `sensor_reading`, plus objects under `detections/`.

4. Run locally with the Firebase Hosting emulator:

   ```bash
   firebase emulators:start --only hosting
   ```

   The browser reads Firestore directly on page load. Use DevTools → Network to
   inspect Firestore and Storage requests.

Public reads expose the contents of the configured collections to anyone.
Review the deployed rules before sharing the app broadly, especially if these
collections contain private camera images or garden data.

## Deploy hosting

```bash
firebase deploy --only hosting
```
