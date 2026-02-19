import { collection, addDoc, getDocs, query, limit, CollectionReference, Timestamp } from "firebase/firestore";
import { db, cleanFirestoreData } from "./firebase";
import { Crop } from "../types/firestore";

const SEED_KEY = "firestore_seeded_v3";

export const seedFirestore = async () => {
    if (localStorage.getItem(SEED_KEY)) return;

    // Auth wait removed


    try {
        const cropsRef = collection(db, "crops") as CollectionReference<Crop>;
        const currentCropsSnap = await getDocs(cropsRef);
        const existingCropNames = new Set(currentCropsSnap.docs.map(doc => doc.data().name.toLowerCase()));

        const seedCrops: Crop[] = [
            { name: "Rice", variety: "Basmati", icon: "🌾", stage: "Vegetative", healthScore: 92, createdAt: Timestamp.fromDate(new Date()) },
            { name: "Winter Wheat", variety: "Kundan", icon: "🌾", stage: "Seeding", healthScore: 88, createdAt: Timestamp.fromDate(new Date()) },
            { name: "Corn", variety: "Sweet Corn", icon: "🌽", stage: "Flowering", healthScore: 95, createdAt: Timestamp.fromDate(new Date()) },
            { name: "Potato", variety: "Kufri", icon: "🥔", stage: "Harvest", healthScore: 84, createdAt: Timestamp.fromDate(new Date()) }
        ];

        let seededCount = 0;
        for (const crop of seedCrops) {
            if (!existingCropNames.has(crop.name.toLowerCase())) {
                await addDoc(cropsRef, cleanFirestoreData(crop));
                seededCount++;
            }
        }

        if (seededCount > 0) {
            console.log(`Firestore seeded with ${seededCount} new premium crops!`);
        }
        localStorage.setItem(SEED_KEY, "true");
    } catch (error) {
        console.error("Error seeding Firestore:", error);
    }
};
