import {useEffect, useRef, useCallback, useState} from "react";
import {getAccessToken, isTokenExpired, refreshSession} from "../api/session";

interface UseTrackingOptions {
    busLineId: string | null;
    onBusUpdate?: (data: BusUpdateMessage) => void;
}

export interface StopEta {
    stop_id: string;
    name: string;
    eta_minutes: number;
}

/** Messages reçus du serveur (ws/tracking/), voir TrackingConsumer côté backend. */
export type TrackingMessage =
    | {
    type: "bus_update";
    bus_id: string;
    bus_line_id: string;
    location: { lat: number; lon: number };
    is_full: boolean;
    speed: number | null;
    heading: number | null;
    timestamp: string;
    etas: StopEta[];
}
    | { type: "bus_offline"; bus_id: string; bus_line_id: string }
    | { type: "subscribed"; bus_line_id: string }
    | { type: "error"; code: string; detail: string };

/** @deprecated garder pour compatibilité : utiliser TrackingMessage. */
export type BusUpdateMessage = TrackingMessage;

const useTracking = ({busLineId, onBusUpdate}: UseTrackingOptions) => {
    const ws = useRef<InstanceType<typeof globalThis.WebSocket> | null>(null);
    const retryCount = useRef(0);
    const heartbeatInterval = useRef<ReturnType<typeof setInterval> | null>(null);
    const reconnectTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Refs pour garder les valeurs à jour sans re-déclencher les callbacks/effects
    const busLineIdRef = useRef(busLineId);
    const onBusUpdateRef = useRef(onBusUpdate);
    // Numéro de la tentative en cours : une réponse arrivée après une déconnexion est ignorée
    const attemptRef = useRef(0);
    // Jeton obtenu après un refus du serveur : s'il est refusé à son tour, on n'insiste pas
    const renewedTokenRef = useRef<string | null>(null);

    const [isConnected, setIsConnected] = useState(false);

    // Mise à jour des refs à chaque render
    busLineIdRef.current = busLineId;
    onBusUpdateRef.current = onBusUpdate;

    const stopHeartBeat = useCallback(() => {
        if (heartbeatInterval.current) {
            clearInterval(heartbeatInterval.current);
            heartbeatInterval.current = null;
        }
    }, []);

    //  Fonction de déconnexion réutilisable
    const disconnect = useCallback(() => {
        attemptRef.current++;
        stopHeartBeat();

        if (reconnectTimeout.current) {
            clearTimeout(reconnectTimeout.current);
            reconnectTimeout.current = null;
        }

        if (ws.current) {
            // Désactiver onclose pour éviter que le handler de retry auto ne se déclenche
            ws.current.onclose = null;
            ws.current.close();
            ws.current = null;
        }

        setIsConnected(false);
    }, [stopHeartBeat]);

    const startHeartBeat = useCallback(() => {
        stopHeartBeat();
        heartbeatInterval.current = setInterval(() => {
            if (ws.current?.readyState === globalThis.WebSocket.OPEN) {
                ws.current.send(JSON.stringify({type: "ping"}));
            }
        }, 10000);
    }, [stopHeartBeat]);

    /** Session impossible à renouveler : on arrête tout et l'écran invite à se reconnecter. */
    const endSession = useCallback(() => {
        disconnect();
        onBusUpdateRef.current?.({
            type: "error",
            code: "authentication_required",
            detail: "Session expired",
        });
    }, [disconnect]);

    const connect = useCallback(async () => {
        if (!busLineIdRef.current) return;

        // Évite de réouvrir une socket si une connexion est déjà active/en cours
        if (
            ws.current &&
            (ws.current.readyState === globalThis.WebSocket.OPEN ||
                ws.current.readyState === globalThis.WebSocket.CONNECTING)
        ) {
            return;
        }

        const attempt = ++attemptRef.current;

        // Sans limite d'essais : après une longue zone blanche, le trajet en cours doit reprendre seul
        const scheduleReconnect = () => {
            const delay = Math.min(1000 * 2 ** retryCount.current, 30000);
            retryCount.current++;
            reconnectTimeout.current = setTimeout(connect, delay);
        };

        // Relu à chaque connexion : le jeton a pu expirer ou être renouvelé depuis la précédente
        let token: string | null;
        try {
            token = await getAccessToken();
        } catch (e) {
            console.error("Erreur de récupération du token:", e);
            if (attempt === attemptRef.current) scheduleReconnect();
            return;
        }
        if (token && isTokenExpired(token)) {
            const result = await refreshSession();
            if (result.status === "renewed") token = result.token;
            else if (result.status === "rejected") token = null;
            // "unavailable" : on tente l'ancien jeton, le serveur tranchera
        }
        if (attempt !== attemptRef.current) return;
        if (!token) {
            endSession();
            return;
        }

        const socketToken = token;
        const socketUrl = `${process.env.EXPO_PUBLIC_TRACKING_API_URL}?bus_line_id=${busLineIdRef.current}&token=${socketToken}`;

        const socket = new globalThis.WebSocket(socketUrl);
        ws.current = socket;

        /** Le serveur refuse le jeton : on le renouvelle une fois, puis on se reconnecte. */
        const renewAndReconnect = async () => {
            // Socket fermée d'abord : aucune position n'est envoyée pendant le renouvellement
            disconnect();
            if (renewedTokenRef.current === socketToken && !isTokenExpired(socketToken)) {
                endSession();
                return;
            }
            const renewal = attemptRef.current;
            const result = await refreshSession();
            if (renewal !== attemptRef.current) return;
            if (result.status === "renewed") {
                renewedTokenRef.current = result.token;
                connect();
            } else {
                endSession();
            }
        };

        socket.onopen = () => {
            setIsConnected(true);
            socket.send(
                JSON.stringify({
                    type: "init",
                    bus_line_id: busLineIdRef.current,
                })
            );
            retryCount.current = 0;
            startHeartBeat();
        };

        socket.onmessage = (event) => {
            // Une socket abandonnée peut encore livrer des messages déjà reçus
            if (ws.current !== socket) return;
            try {
                const data = JSON.parse(event.data);
                if (data.type === "error" && data.code === "authentication_required") {
                    renewAndReconnect();
                } else if (data.type !== "pong" && onBusUpdateRef.current) {
                    onBusUpdateRef.current(data);
                }
            } catch (e) {
                console.error("Failed to parse WebSocket message:", e);
            }
        };

        socket.onerror = (e) => {
            console.error("WebSocket error:", e);
        };

        socket.onclose = (e) => {
            setIsConnected(false);
            console.warn(`WebSocket closed (${e.code}), attempting reconnect...`);
            ws.current = null;
            stopHeartBeat();
            scheduleReconnect();
        };
    }, [disconnect, endSession, startHeartBeat, stopHeartBeat]);

    // Cycle de vie principal : connexion dès qu'une ligne est choisie
    useEffect(() => {
        retryCount.current = 0;
        if (busLineId) connect();

        // 🧹 Nettoyage automatique si busLineId change ou au démontage
        return () => {
            // Fin de service : sans ce message, les passagers verraient encore le bus pendant 5 min.
            // Hors réseau il ne part pas, et c'est ce délai du serveur qui retire le bus.
            if (ws.current?.readyState === globalThis.WebSocket.OPEN) {
                ws.current.send(JSON.stringify({type: "stop"}));
            }
            disconnect();
        };
    }, [busLineId, connect, disconnect]);

    const sendLocation = useCallback(
        (latitude: number, longitude: number, isFull: boolean) => {
            if (ws.current?.readyState === globalThis.WebSocket.OPEN) {
                ws.current.send(
                    JSON.stringify({
                        type: "position",
                        lat: latitude,
                        lon: longitude,
                        is_full: isFull,
                    })
                );
            }
        },
        []
    );

    // Expose sendLocation, isConnected et disconnect
    return {sendLocation, isConnected, disconnect};
};

export default useTracking;