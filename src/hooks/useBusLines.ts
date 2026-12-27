import {useEffect, useState} from "react";
import {transitUrl} from "../api/transitUrl";
import {useRegion} from "../config/region";
import type {ErrorKey} from "../i18n";
import {readCache, writeCache} from "../utils/cache";

export interface BusLine {
    id: string; // UUID
    name: string;
    region: string | null;
    route?: { coordinates: number[][] } | null; // GeoJSON LineString, [lon, lat]
}

/** Lignes de bus de la région, avec cache local 24h. */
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
            const cached = await readCache<BusLine[]>(cacheKey);
            if (cached) {
                if (!cancelled) setLines(cached);
                return;
            }

            try {
                const response = await fetch(transitUrl("/gtfs/buslines/", region));
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data: BusLine[] = await response.json();
                if (!cancelled) setLines(data);
                await writeCache(cacheKey, data);
            } catch (err) {
                console.error("Failed to fetch bus lines:", err);
                if (!cancelled) setError("lines");
            }
        };

        fetchLines().finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [region]);

    return {lines, loading, error};
}
