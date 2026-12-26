import React, {useCallback, useEffect, useRef, useState} from "react";
import {Alert, Animated, StyleSheet, Text, View} from "react-native";
import {useKeepAwake} from "expo-keep-awake";
import * as Location from "expo-location";
import {useRouter} from "expo-router";
import useTracking, {TrackingMessage} from "../hooks/useTracking";
import {type Messages, useMessages} from "../i18n";
import {easeOut, motion} from "../theme/motion";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";
import {Appear} from "./ui/Appear";
import {PressableScale} from "./ui/PressableScale";

interface DriverControlsProps {
    isTracking: boolean;
    setIsTracking: (val: boolean) => void;
    isFull: boolean;
    setIsFull: (val: boolean) => void;
    /** UUID de la ligne ; null tant qu'aucune destination n'est choisie. */
    busLineId: string | null;
}

type ServerErrorCode = keyof Messages["driver"]["serverErrors"];

/** Monté seulement pendant le trajet : écran verrouillé, le GPS et la connexion s'interrompraient. */
const KeepScreenOn = () => {
    useKeepAwake();
    return null;
};

/** Maquette p.2 / p.8 — bouton PLEIN, barre verte et bouton START / STOP. */
export const DriverControls = ({isTracking, setIsTracking, isFull, setIsFull, busLineId}: DriverControlsProps) => {
    const {styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const router = useRouter();
    const lastCoords = useRef<{ latitude: number; longitude: number } | null>(null);
    const isFullRef = useRef(isFull);
    // Lu dans le suivi GPS, qui ne doit pas redémarrer au changement de langue
    const tRef = useRef(t);
    useEffect(() => {
        tRef.current = t;
    }, [t]);

    const handleMessage = useCallback(
        (msg: TrackingMessage) => {
            const text = msg.type === "error" && t.driver.serverErrors[msg.code as ServerErrorCode];
            if (text) {
                setIsTracking(false);
                // Sans session valable, cet écran ne peut plus rien partager : retour à la connexion
                const buttons =
                    msg.code === "authentication_required"
                        ? [{text: t.login.submit, onPress: () => router.replace("/login")}]
                        : undefined;
                Alert.alert(t.driver.sharingStopped, text, buttons);
            }
        },
        [router, setIsTracking, t],
    );

    // Connecté uniquement en service : STOP ferme la connexion, aucune position ne peut plus partir
    const {sendLocation, isConnected} = useTracking({
        busLineId: isTracking ? busLineId : null,
        onBusUpdate: handleMessage,
    });

    // Suivi GPS pendant le trajet
    useEffect(() => {
        if (!isTracking) return;
        let subscription: Location.LocationSubscription | null = null;
        let cancelled = false;

        (async () => {
            const {status} = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") {
                Alert.alert(tRef.current.driver.locationDenied, tRef.current.driver.locationDeniedDetail);
                setIsTracking(false);
                return;
            }
            const sub = await Location.watchPositionAsync(
                {accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 3000},
                (location) => {
                    if (cancelled) return;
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
            // Oubliée à la fin du service, pour ne pas être renvoyée au trajet suivant
            lastCoords.current = null;
        };
    }, [isTracking, sendLocation, setIsTracking]);

    // PLEIN ou (re)connexion : envoyé tout de suite, sans attendre que le bus bouge de 10 m
    useEffect(() => {
        isFullRef.current = isFull;
        if (isTracking && lastCoords.current) {
            sendLocation(lastCoords.current.latitude, lastCoords.current.longitude, isFull);
        }
    }, [isFull, isConnected]); // eslint-disable-line react-hooks/exhaustive-deps

    // Fondu entre les deux états du bouton PLEIN
    const [fullness] = useState(() => new Animated.Value(isFull ? 1 : 0));
    useEffect(() => {
        Animated.timing(fullness, {
            toValue: isFull ? 1 : 0,
            duration: motion.fast,
            easing: easeOut,
            useNativeDriver: true,
        }).start();
    }, [fullness, isFull]);

    const toggleTracking = () => {
        if (!busLineId) {
            Alert.alert(t.driver.destination, t.driver.chooseDestinationFirst);
            return;
        }
        setIsTracking(!isTracking);
    };

    return (
        <View style={styles.container} pointerEvents="box-none">
            {isTracking && <KeepScreenOn/>}
            <PressableScale
                style={styles.fullPill}
                onPress={() => setIsFull(!isFull)}
                accessibilityRole="switch"
                accessibilityLabel={t.driver.full}
                accessibilityState={{checked: isFull}}
            >
                <Text style={styles.fullText}>{t.driver.full}</Text>
                <Animated.View pointerEvents="none" style={[styles.fullPillActive, {opacity: fullness}]}>
                    <Text style={[styles.fullText, styles.fullTextActive]}>{t.driver.full}</Text>
                </Animated.View>
            </PressableScale>

            <View style={styles.barRow} pointerEvents="box-none">
                <View style={styles.bar}/>
                <PressableScale
                    style={[styles.startStop, !busLineId && styles.disabled]}
                    pressedScale={0.92}
                    onPress={toggleTracking}
                    accessibilityRole="button"
                >
                    <Appear key={isTracking ? "stop" : "start"} distance={0}>
                        <Text style={styles.startStopText}>{isTracking ? "STOP" : "START"}</Text>
                    </Appear>
                </PressableScale>
            </View>

            {isTracking && !isConnected && (
                <Appear><Text style={styles.offline}>{t.driver.connecting}</Text></Appear>
            )}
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
    fullPillActive: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 27,
        backgroundColor: c.text,
        alignItems: "center",
        justifyContent: "center",
    },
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
        backgroundColor: c.line,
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
