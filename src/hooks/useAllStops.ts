import {useEffect, useState} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {MOCK_STOPS, USE_MOCK_ARRIVALS} from "../api/arrivalsService";
import {transitUrl} from "../api/transitUrl";
import type {StopPoint} from "../utils/geo";
import {useRegion} from "../config/region";
import type {ErrorKey} from "../i18n";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h, cohérent avec useBusStops

/**
 * Tous les arrêts de la région, dédupliqués par stop_id.
 * HYPOTHÈSE : GET /gtfs/bus-line-stops/?region=… sans bus_line_id renvoie toutes
 * les lignes (même format que useBusStops). À confirmer côté backend.
 */
export function useAllStops() {
    const region = useRegion();
    const [stops, setStops] = useState<StopPoint[]>(USE_MOCK_ARRIVALS ? MOCK_STOPS : []);
    const [loading, setLoading] = useState(!USE_MOCK_ARRIVALS);
    const [error, setError] = useState<ErrorKey | null>(null);

    useEffect(() => {
        if (USE_MOCK_ARRIVALS) return;
        let cancelled = false;
        const cacheKey = `allstops_cache_${region}`;
        setStops([]);
        setError(null);
        setLoading(true);

        const load = async () => {
            let cached: { data: StopPoint[]; timestamp: number } | null = null;
            try {
                const raw = await AsyncStorage.getItem(cacheKey);
                if (raw) {
                    cached = JSON.parse(raw);
                    if (cancelled) return;
                    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
                        setStops(cached.data);
                        setLoading(false);
                        return;
                    }
                }
            } catch (err) {
                console.warn("Cache read failed:", err);
                cached = null;
            }

            try {
                const res = await fetch(transitUrl("/gtfs/bus-line-stops/", region));
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const rows: { stop: StopPoint }[] = await res.json();
                const byId = new Map<string, StopPoint>();
                for (const row of rows) {
                    const {stop_id, name, lat, lon} = row.stop;
                    byId.set(stop_id, {stop_id, name, lat, lon});
                }
                const data = [...byId.values()];
                if (!cancelled) setStops(data);
                await AsyncStorage.setItem(
                    cacheKey,
                    JSON.stringify({data, timestamp: Date.now()}),
                );
            } catch (err) {
                console.error("Failed to fetch stops:", err);
                if (cancelled) return;
                if (cached) {
                    setStops(cached.data);
                    setError("stopsStale");
                } else {
                    setError("stops");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [region]);

    return {stops, loading, error};
}
