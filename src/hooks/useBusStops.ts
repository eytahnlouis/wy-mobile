import {useEffect, useState} from "react";
import {transitUrl} from "../api/transitUrl";
import {useRegion} from "../config/region";
import type {ErrorKey} from "../i18n";
import {readCache, writeCache} from "../utils/cache";

interface BusStop {
    id: string;
    name: string;
    lat: number;
    lon: number;
}

interface BusLineStop {
    id: number;
    bus_line: string;
    stop: BusStop;
    sequence: number;
}

export function useBusStops(busLineId: string | null) {
    const region = useRegion();
    const [stops, setStops] = useState<BusLineStop[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<ErrorKey | null>(null);

    useEffect(() => {
        if (busLineId === null) {
            setStops([]);
            return;
        }

        const cacheKey = `buslinestops_cache_${busLineId}`;

        const fetchStops = async () => {
            setLoading(true);
            setError(null);
            const cached = await readCache<BusLineStop[]>(cacheKey);
            if (cached) {
                setStops(cached);
                setLoading(false);
                return;
            }

            try {
                const response = await fetch(
                    transitUrl("/gtfs/bus-line-stops/", region, {bus_line_id: busLineId})
                );
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data = await response.json();
                setStops(data);
                await writeCache(cacheKey, data);
            } catch (err) {
                console.error("Failed to fetch bus stops:", err);
                setError("stops");
            } finally {
                setLoading(false);
            }
        };

        fetchStops();
    }, [busLineId, region]);

    return {stops, loading, error};
}