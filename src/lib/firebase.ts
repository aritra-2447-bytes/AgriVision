import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// TODO: Replace these with your actual Firebase project configuration
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "your-api-key",

    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "your-project-id",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "your-storage-bucket",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "your-messaging-sender-id",
    appId: import.meta.env.VITE_FIREBASE_APP_ID || "your-app-id"
};



// Initialize Firebase safely
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);


console.log("Firebase Project ID:", import.meta.env.VITE_FIREBASE_PROJECT_ID);

if (!import.meta.env.VITE_FIREBASE_API_KEY || import.meta.env.VITE_FIREBASE_API_KEY === "your-api-key") {
    console.warn("Firebase is using fallback values! Check your .env file.");
}

import { setLogLevel } from "firebase/firestore";

// Add this after initializing your db
setLogLevel('debug'); // Choices: 'debug', 'error', 'silent'

const cleanFirestoreData = (obj: any): any => {
    return Object.fromEntries(
        Object.entries(obj).filter(([_, v]) => v !== undefined)
    );
};

export { db, cleanFirestoreData };
