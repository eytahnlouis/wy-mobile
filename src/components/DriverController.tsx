import React, {useCallback, useEffect, useRef} from "react";
import {Alert, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import * as Location from "expo-location";
import useTracking, {TrackingMessage} from "../hooks/useTracking";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

interface DriverControlsProps {
    isTracking: boolean;
    setIsTracking: (val: boolean) => void;
    isFull: boolean;
    setIsFull: (val: boolean) => void;
    /** UUID de la ligne ; null tant qu'aucune destination n'est choisie. */
    busLineId: string | null;
}

const SERVER_ERRORS: Record<string, string> = {
    authentication_required: "Votre session a expiré. Reconnectez-vous pour partager votre position.",
    forbidden: "Votre compte n'est pas encore validé comme conducteur.",
    region_denied: "Cette ligne n'est pas dans votre région.",
};

/** Maquette p.2 / p.8 — bouton PLEIN, barre verte et bouton START / STOP. */
export const DriverControls = ({isTracking, setIsTracking, isFull, setIsFull, busLineId}: DriverControlsProps) => {
    const {styles} = useThemedStyles(createStyles);
    const lastCoords = useRef<{ latitude: number; longitude: number } | null>(null);
    const isFullRef = useRef(isFull);

    const handleMessage = useCallback(
        (msg: TrackingMessage) => {
            if (msg.type === "error" && SERVER_ERRORS[msg.code]) {
                setIsTracking(false);
                Alert.alert("Partage interrompu", SERVER_ERRORS[msg.code]);
            }
        },
        [setIsTracking],
    );

    const {sendLocation, isConnected} = useTracking({busLineId, onBusUpdate: handleMessage});

    // Suivi GPS pendant le trajet
    useEffect(() => {
        if (!isTracking) return;
        let subscription: Location.LocationSubscription | null = null;
        let cancelled = false;

        (async () => {
            const {status} = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") {
                Alert.alert("Localisation refusée", "Autorisez la localisation pour démarrer le trajet.");
                setIsTracking(false);
                return;
            }
            const sub = await Location.watchPositionAsync(
                {accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 3000},
                (location) => {
                    lastCoords.current = location.coords;
                    sendLocation(location.coords.latitude, location.coords.longitude, isFullRef.current);
                },
            );
            if (cancelled) sub.remove();
            else subscription = sub;
        })().catch((err) => console.warn(err));

        return () => {
            cancelled = true;
            subscription?.remove();
        };
    }, [isTracking, sendLocation, setIsTracking]);

    // PLEIN : envoyé tout de suite, sans attendre que le bus bouge de 10 m
    useEffect(() => {
        isFullRef.current = isFull;
        if (isTracking && lastCoords.current) {
            sendLocation(lastCoords.current.latitude, lastCoords.current.longitude, isFull);
        }
    }, [isFull]); // eslint-disable-line react-hooks/exhaustive-deps

    const toggleTracking = () => {
        if (!busLineId) {
            Alert.alert("Destination", "Choisissez d'abord votre destination.");
            return;
        }
        setIsTracking(!isTracking);
    };

    return (
        <View style={styles.container} pointerEvents="box-none">
            <TouchableOpacity
                style={[styles.fullPill, isFull && styles.fullPillActive]}
                onPress={() => setIsFull(!isFull)}
                accessibilityRole="switch"
                accessibilityState={{checked: isFull}}
            >
                <Text style={[styles.fullText, isFull && styles.fullTextActive]}>PLEIN</Text>
            </TouchableOpacity>

            <View style={styles.barRow} pointerEvents="box-none">
                <View style={styles.bar}/>
                <TouchableOpacity
                    style={[styles.startStop, !busLineId && styles.disabled]}
                    onPress={toggleTracking}
                    accessibilityRole="button"
                >
                    <Text style={styles.startStopText}>{isTracking ? "STOP" : "START"}</Text>
                </TouchableOpacity>
            </View>

            {isTracking && !isConnected && <Text style={styles.offline}>Connexion au serveur…</Text>}
        </View>
    );
};

const CIRCLE = 100;

const createStyles = (c: Theme) => StyleSheet.create({
    container: {
        alignItems: "center",
    },
    fullPill: {
        width: "48%",
        height: 54,
        borderRadius: 27,
        backgroundColor: c.surface,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 24,
        shadowColor: wy.black,
        shadowOpacity: 0.25,
        shadowOffset: {width: 0, height: 4},
        shadowRadius: 8,
        elevation: 6,
    },
    fullPillActive: {backgroundColor: c.text},
    fullText: {fontSize: 22, fontWeight: "800", letterSpacing: 1, color: c.text},
    fullTextActive: {color: c.textInverse},
    barRow: {
        width: "100%",
        height: CIRCLE,
        alignItems: "center",
        justifyContent: "center",
    },
    bar: {
        position: "absolute",
        left: 0,
        right: 0,
        height: 18,
        backgroundColor: wy.lineGreen,
    },
    startStop: {
        width: CIRCLE,
        height: CIRCLE,
        borderRadius: CIRCLE / 2,
        backgroundColor: wy.red,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: wy.black,
        shadowOpacity: 0.2,
        shadowOffset: {width: 0, height: 4},
        shadowRadius: 6,
        elevation: 6,
    },
    disabled: {opacity: 0.6},
    startStopText: {color: wy.white, fontSize: 22, fontWeight: "800"},
    offline: {marginTop: 6, fontSize: 12, fontWeight: "600", color: c.text},
});
