import {useCallback, useState} from "react";
import {AppState} from "react-native";
import {useFocusEffect} from "expo-router";
import {Arrival, arrivalsService} from "../api/arrivalsService";
import type {ErrorKey} from "../i18n";

export const ARRIVALS_POLL_MS = 10_000;

const EMPTY: { stopId: string | null; arrivals: Arrival[] } = {stopId: null, arrivals: []};

/**
 * Polling des arrivées d'un arrêt. Actif seulement quand l'écran est
 * focus ET l'app au premier plan (pas de requêtes inutiles sur le serveur).
 */
export function useArrivals(stopId: string | null) {
    const [result, setResult] = useState<{ stopId: string | null; arrivals: Arrival[] }>(EMPTY);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<ErrorKey | null>(null);

    useFocusEffect(
        useCallback(() => {
            if (!stopId) {
                setResult(EMPTY);
                return;
            }

            let cancelled = false;
            let timer: ReturnType<typeof setInterval> | undefined;

            const load = async () => {
                try {
                    const data = await arrivalsService.getByStop(stopId);
                    if (cancelled) return;
                    setResult({
                        stopId,
                        arrivals: [...data.arrivals].sort((a, b) => a.eta_seconds - b.eta_seconds),
                    });
                    setError(null);
                } catch (err) {
                    if (cancelled) return;
                    console.warn("Arrivals fetch failed:", err);
                    setError("arrivals");
                } finally {
                    if (!cancelled) setLoading(false);
                }
            };

            const stopPolling = () => {
                if (timer) clearInterval(timer);
                timer = undefined;
            };
            const startPolling = () => {
                stopPolling();
                load();
                timer = setInterval(load, ARRIVALS_POLL_MS);
            };

            setLoading(true);
            startPolling();

            const sub = AppState.addEventListener("change", (state) => {
                stopPolling();
                if (state === "active") startPolling();
            });

            return () => {
                cancelled = true;
                stopPolling();
                sub.remove();
            };
        }, [stopId]),
    );

    // Au changement d'arrêt, ne pas montrer les bus de l'ancien en attendant la réponse
    const arrivals = result.stopId === stopId ? result.arrivals : EMPTY.arrivals;

    return {arrivals, loading, error};
}
