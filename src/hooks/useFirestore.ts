import { useState, useCallback } from "react";
import {
    collection,
    addDoc,
    getDocs,
    updateDoc,
    deleteDoc,
    doc,
    DocumentData,
    QuerySnapshot
} from "firebase/firestore";
import { db, cleanFirestoreData } from "../lib/firebase";

export const useFirestore = <T extends DocumentData>() => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const addDocument = useCallback(async (collectionName: string, data: T) => {
        setLoading(true);
        setError(null);
        try {
            const docRef = await addDoc(collection(db, collectionName), cleanFirestoreData(data));
            return docRef.id;
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const getDocuments = useCallback(async (collectionName: string): Promise<(T & { id: string })[]> => {
        setLoading(true);
        setError(null);
        try {
            const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(collection(db, collectionName));
            const documents: (T & { id: string })[] = [];
            querySnapshot.forEach((doc) => {
                documents.push({ id: doc.id, ...doc.data() } as T & { id: string });
            });
            return documents;
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const updateDocument = useCallback(async (collectionName: string, id: string, data: Partial<T>) => {
        setLoading(true);
        setError(null);
        try {
            const docRef = doc(db, collectionName, id);
            await updateDoc(docRef as any, cleanFirestoreData(data) as any);
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const deleteDocument = useCallback(async (collectionName: string, id: string) => {
        setLoading(true);
        setError(null);
        try {
            const docRef = doc(db, collectionName, id);
            await deleteDoc(docRef);
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        addDocument,
        getDocuments,
        updateDocument,
        deleteDocument,
        loading,
        error,
    };
};
