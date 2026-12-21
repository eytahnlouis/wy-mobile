import {useEffect, useState} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface BusLine {
    id: string; // UUID
    name: string;
    region: string | null;
}

const CACHE_KEY = "buslines_cache";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h, cohérent avec le cache backend

/** Lignes de bus, avec cache local 24h et repli sur le cache expiré hors ligne. */
export function useBusLines() {
    const [lines, setLines] = useState<BusLine[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        const fetchLines = async () => {
            let cached: { data: BusLine[]; timestamp: number } | null = null;
            try {
                const raw = await AsyncStorage.getItem(CACHE_KEY);
                cached = raw ? JSON.parse(raw) : null;
                if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
                    if (!cancelled) setLines(cached.data);
                    return;
                }
            } catch (err) {
                console.warn("Bus lines cache read failed:", err);
            }

            try {
                const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/gtfs/buslines/`);
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data: BusLine[] = await response.json();
                if (!cancelled) setLines(data);
                await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({data, timestamp: Date.now()}));
            } catch (err) {
                console.error("Failed to fetch bus lines:", err);
                if (cancelled) return;
                if (cached) {
                    setLines(cached.data);
                    setError("Liste peut-être obsolète (hors ligne)");
                } else {
                    setError("Impossible de charger les lignes");
                }
            }
        };

        fetchLines().finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, []);

    return {lines, loading, error};
}
