import { Timestamp } from "firebase/firestore";

export interface Crop {
    id?: string;
    name: string;
    variety: string;
    icon: string;
    stage: 'Seeding' | 'Vegetative' | 'Flowering' | 'Harvest';
    healthScore: number;
    createdAt?: Timestamp;
}
