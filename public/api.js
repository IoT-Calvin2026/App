import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  DocumentReference,
  Timestamp,
  collection,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const firebaseConfig = {
  apiKey: "AIzaSyA2FwirDyje3V7_x-3ISakWI5ZetYQMnp4",
  authDomain: "garden-guard-2ef76.firebaseapp.com",
  projectId: "garden-guard-2ef76",
  storageBucket: "garden-guard-2ef76.firebasestorage.app",
  messagingSenderId: "225507975608",
  appId: "1:225507975608:web:bc1fd11972996724f96f4d",
  measurementId: "G-D3KNKQQBZ5",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const serializeValue = (value) => {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof DocumentReference) return value.path;
  if (Array.isArray(value)) return value.map(serializeValue);
  if (value && value.constructor === Object) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, serializeValue(item)]),
    );
  }
  return value;
};

const serializeDocument = (document) => ({
  id: document.id,
  ...serializeValue(document.data()),
});

const collectionDocuments = async (name) => {
  const snapshot = await getDocs(
    query(collection(db, name), limit(25)),
  );
  return snapshot.docs.map(serializeDocument);
};

const latestDocument = async (name) => {
  for (const field of ["createdAt", "timestamp"]) {
    const snapshot = await getDocs(
      query(
        collection(db, name),
        orderBy(field, "desc"),
        limit(1),
      ),
    );
    if (!snapshot.empty) return serializeDocument(snapshot.docs[0]);
  }
  return null;
};

const motionDocuments = async () => {
  const snapshot = await getDocs(
    query(collection(db, "motion_detection"), limit(25)),
  );
  return Promise.all(
    snapshot.docs.map(async (motionDocument) => {
      const data = motionDocument.data();
      const eventReference = data.eventID ?? data.eventId;
      let event = null;
      let eventLookupError = null;

      if (eventReference instanceof DocumentReference) {
        try {
          const eventDocument = await getDoc(eventReference);
          if (eventDocument.exists()) {
            event = serializeValue(eventDocument.data());
          }
        } catch (error) {
          eventLookupError = error.code || error.message;
          console.error(
            `Firebase event lookup failed for motion ${motionDocument.id}:`,
            error,
          );
        }
      }

      return {
        id: motionDocument.id,
        ...serializeValue(data),
        event,
        eventLookupError,
      };
    }),
  );
};

const imageUrl = (imagePath) => {
  if (typeof imagePath !== "string" || !imagePath.trim()) return null;
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  const path = imagePath.replace(/^\/+/, "");
  return `https://firebasestorage.googleapis.com/v0/b/${firebaseConfig.storageBucket}/o/${encodeURIComponent(path)}?alt=media`;
};

export const gardenGuardApi = {
  health: async () => {
    await Promise.all([
      getDocs(query(collection(db, "event"), limit(1))),
      getDocs(query(collection(db, "motion_detection"), limit(1))),
      getDocs(query(collection(db, "sensor_reading"), limit(1))),
    ]);
    return { status: "ok", firestore: "connected" };
  },
  events: () => collectionDocuments("event"),
  motion: motionDocuments,
  soilMoisture: () => collectionDocuments("sensor_reading"),
  imageUrl,
  latestReadings: async () => ({
    soilMoisture: await latestDocument("sensor_reading"),
    motion: await latestDocument("motion_detection"),
    events: await latestDocument("event"),
  }),
};
