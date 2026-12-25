import {useEffect, useState} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {transitUrl} from "../api/transitUrl";
import {useRegion} from "../config/region";
import type {ErrorKey} from "../i18n";

export interface BusLine {
    id: string; // UUID
    name: string;
    region: string | null;
    route?: { coordinates: number[][] } | null; // GeoJSON LineString, [lon, lat]
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h, cohérent avec le cache backend

/** Lignes de bus de la région, avec cache local 24h et repli sur le cache expiré hors ligne. */
export function useBusLines() {
    const region = useRegion();
    const [lines, setLines] = useState<BusLine[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<ErrorKey | null>(null);

    useEffect(() => {
        let cancelled = false;
        const cacheKey = `buslines_cache_${region}`;
        setLines([]);
        setError(null);
        setLoading(true);

        const fetchLines = async () => {
            let cached: { data: BusLine[]; timestamp: number } | null = null;
            try {
                const raw = await AsyncStorage.getItem(cacheKey);
                cached = raw ? JSON.parse(raw) : null;
                if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
                    if (!cancelled) setLines(cached.data);
                    return;
                }
            } catch (err) {
                console.warn("Bus lines cache read failed:", err);
            }

            try {
                const response = await fetch(transitUrl("/gtfs/buslines/", region));
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data: BusLine[] = await response.json();
                if (!cancelled) setLines(data);
                await AsyncStorage.setItem(cacheKey, JSON.stringify({data, timestamp: Date.now()}));
            } catch (err) {
                console.error("Failed to fetch bus lines:", err);
                if (cancelled) return;
                if (cached) {
                    setLines(cached.data);
                    setError("linesStale");
                } else {
                    setError("lines");
                }
            }
        };

        fetchLines().finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [region]);

    return {lines, loading, error};
}
