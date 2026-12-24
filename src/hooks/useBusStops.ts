import {useEffect, useState} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {transitUrl} from "../api/transitUrl";
import {useRegion} from "../config/region";
import type {ErrorKey} from "../i18n";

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

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h, cohérent avec le reste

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
            let cachedEntry: { data: BusLineStop[]; timestamp: number } | null = null;

            try {
                const cached = await AsyncStorage.getItem(cacheKey);
                if (cached) {
                    cachedEntry = JSON.parse(cached);
                    if (cachedEntry && Date.now() - cachedEntry.timestamp < CACHE_TTL_MS) {
                        setStops(cachedEntry.data);
                        setLoading(false);
                        return;
                    }
                }
            } catch (err) {
                console.warn("Cache read failed:", err);
                cachedEntry = null;
            }

            try {
                const response = await fetch(
                    transitUrl("/gtfs/bus-line-stops/", region, {bus_line_id: busLineId})
                );
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data = await response.json();
                setStops(data);
                await AsyncStorage.setItem(
                    cacheKey,
                    JSON.stringify({data, timestamp: Date.now()})
                );
            } catch (err) {
                console.error("Failed to fetch bus stops:", err);
                if (cachedEntry) {
                    setStops(cachedEntry.data);
                    setError("stopsStale");
                } else {
                    setError("stops");
                }
            } finally {
                setLoading(false);
            }
        };

        fetchStops();
    }, [busLineId, region]);

    return {stops, loading, error};
}