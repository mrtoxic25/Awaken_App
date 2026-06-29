import { useState, useEffect, useCallback } from "react";
import {
  db,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  doc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
} from "../lib/firebase";
import { useAuth } from "./useAuth";
import { useApp } from "../context/AppContext";

interface UseFirestoreOptions<T> {
  userField?: string | null;
  demoData?: T[];
  silent?: boolean;
}

export const useFirestore = <T extends { id?: string }>(
  collectionName: string,
  options: UseFirestoreOptions<T> = {}
) => {
  const { userField = "userId", demoData = [], silent = false } = options;
  const { user, isDemo } = useAuth();
  const { showToast } = useApp();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const uid = user?.uid || null;

  useEffect(() => {
    if (isDemo) {
      setItems(demoData as T[]);
      setLoading(false);
      return;
    }
    if (!uid) {
      setItems([]);
      setLoading(false);
      return;
    }

    try {
      const collectionRef = collection(db, collectionName);
      const q = userField
        ? query(collectionRef, where(userField, "==", uid))
        : query(collectionRef);
      const unsub = onSnapshot(
        q,
        (snap) => {
          const sorted = snap.docs
            .map((d) => ({ id: d.id, ...d.data() } as T))
            .sort((a: any, b: any) => {
              const aTime = a.createdAt?.seconds || a.createdAt?.toMillis?.() || 0;
              const bTime = b.createdAt?.seconds || b.createdAt?.toMillis?.() || 0;
              return bTime - aTime;
            });
          setItems(sorted);
          setLoading(false);
        },
        (error) => {
          console.error(`Snapshot ${collectionName} error:`, error);
          setLoading(false);
          if (!silent) showToast(`Failed to load ${collectionName}`, "error");
        }
      );
      return () => unsub();
    } catch (error) {
      console.error(`Subscribe ${collectionName} error:`, error);
      setLoading(false);
    }
  }, [uid, collectionName, userField, isDemo, silent, showToast]);

  const addItem = useCallback(
    async (data: Omit<T, "id">) => {
      if (isDemo) {
        const id = `${collectionName}-${Date.now()}`;
        const item = { id, ...data } as T;
        setItems((prev) => [item, ...prev]);
        if (!silent) showToast("Saved successfully", "success");
        return id;
      }
      if (!uid) return null;
      try {
        const payload = {
          ...data,
          createdAt: serverTimestamp(),
        } as Record<string, unknown>;
        if (userField) {
          payload[userField] = uid;
        }
        const ref = await addDoc(collection(db, collectionName), payload);
        if (!silent) showToast("Saved successfully", "success");
        return ref.id;
      } catch (error) {
        console.error(`Add ${collectionName} error:`, error);
        showToast("Failed to save", "error");
        return null;
      }
    },
    [uid, collectionName, userField, isDemo, silent, showToast]
  );

  const updateItem = useCallback(
    async (id: string, data: Partial<T>) => {
      if (isDemo) {
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...data } : item)));
        return;
      }
      try {
        await updateDoc(doc(db, collectionName, id), data as Record<string, unknown>);
      } catch (error) {
        console.error(`Update ${collectionName} error:`, error);
        showToast("Failed to update", "error");
      }
    },
    [collectionName, isDemo, showToast]
  );

  const fetchItems = useCallback(async () => {
    if (isDemo || !uid) return;
    try {
      setLoading(true);
      const collectionRef = collection(db, collectionName);
      const q = userField
        ? query(collectionRef, where(userField, "==", uid))
        : query(collectionRef);
      const snap = await getDocs(q);
      const sorted = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as T))
        .sort((a: any, b: any) => {
          const aTime = a.createdAt?.seconds || a.createdAt?.toMillis?.() || 0;
          const bTime = b.createdAt?.seconds || b.createdAt?.toMillis?.() || 0;
          return bTime - aTime;
        });
      setItems(sorted);
    } catch (error) {
      console.error(`Fetch ${collectionName} error:`, error);
    } finally {
      setLoading(false);
    }
  }, [uid, collectionName, userField, isDemo]);

  return { items, loading, fetchItems, addItem, updateItem, setItems };
};
