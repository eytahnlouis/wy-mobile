import {useEffect, useState} from "react";
import {Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View} from "react-native";
import type {Arrival} from "../../api/arrivalsService";
import {useColorScheme} from "../../hooks/use-color-scheme";
import {ARRIVALS_POLL_MS} from "../../hooks/useArrivals";
import {easeOut, motion, useReduceMotion} from "../../theme/motion";
import {arrivalKey} from "../../utils/departure";
import {shortLineName} from "../../utils/line";
import {BUS_HEIGHT, BUS_WIDTH, BusFront} from "./BusFront";

const HORIZON = 84;

/** Assez grande pour respirer, sans jamais pousser la réponse hors de l'écran. */
const sceneHeight = (windowHeight: number) => Math.round(Math.min(380, Math.max(260, windowHeight * 0.44)));

const DAY = {sky: "#D6EAF2", city: "#B4CBC0", window: "#D6EAF2", ground: "#A9C795", road: "#6B7269", mark: "#F4F4EE", pole: "#1B1F1A"};
const NIGHT = {sky: "#0E1620", city: "#1B2730", window: "#C9A94F", ground: "#17210F", road: "#2B302A", mark: "#8D9388", pole: "#8D9388"};

export const skyColor = (night: boolean) => (night ? NIGHT : DAY).sky;

// [largeur, hauteur] des immeubles, en fraction de la largeur de l'écran et en points
const CITY: [number, number][] = [[0.1, 26], [0.13, 44], [0.09, 30], [0.15, 54], [0.12, 36], [0.1, 48], [0.17, 28], [0.14, 42]];

/** Tout part du point de fuite : à l'échelle s (0 = horizon, 1 = devant toi), un point est à fuite + s × écart. */
const geometry = (width: number, height: number) => ({
    fromX: width * 0.16,
    fromY: HORIZON,
    toX: width * 0.74,
    toY: height - 12,
});

/** Échelle de chaque bus : selon son temps d'attente, sans jamais cacher celui de derrière. */
function busScales(arrivals: Arrival[], width: number) {
    const {fromX, toX} = geometry(width, 0);
    const reach = toX - fromX;
    const maxRatio = (reach - BUS_WIDTH / 2) / (reach + BUS_WIDTH / 2);
    const visible: { arrival: Arrival; scale: number }[] = [];
    let limit = 1;
    for (const arrival of arrivals) {
        const scale = Math.min(limit, Math.max(0.16, 1 / (1 + arrival.eta_seconds / 60 / 5)));
        if (scale < 0.1) break; // trop loin pour être vu : il reste dans la liste
        visible.push({arrival, scale});
        limit = scale * maxRatio;
    }
    return visible;
}

type StreetSceneProps = {
    arrivals: Arrival[];
    selectedKey: string | null;
    onSelect: (key: string) => void;
};

/**
 * La rue vue depuis l'arrêt : les bus viennent vers toi, plus ils sont gros plus ils sont proches.
 * Illustration masquée aux lecteurs d'écran : la liste des bus dessous porte les mêmes infos.
 */
export function StreetScene({arrivals, selectedKey, onSelect}: StreetSceneProps) {
    const {width, height: windowHeight} = useWindowDimensions();
    const height = sceneHeight(windowHeight);
    const night = useColorScheme() === "dark";
    const p = night ? NIGHT : DAY;
    const {fromX, fromY, toX, toY} = geometry(width, height);
    const depth = height - HORIZON;
    const roadTop = width * 0.2;
    const roadLeft = width * 0.14;
    const roadRight = width * 1.5;

    return (
        <View
            style={[styles.scene, {height, backgroundColor: p.sky}]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        >
            <View style={[styles.city, {bottom: depth}]}>
                {CITY.map(([w, h], i) => (
                    <View key={i} style={[styles.building, {width: width * w, height: h, backgroundColor: p.city}]}>
                        {i % 2 === 1 && <View style={[styles.window, {backgroundColor: p.window}]}/>}
                        {i % 3 === 0 && <View style={[styles.window, styles.windowRight, {backgroundColor: p.window}]}/>}
                    </View>
                ))}
            </View>
            <View style={[styles.ground, {backgroundColor: p.ground}]}/>

            {/* Route : un triangle fait avec les bordures, pour ne pas ajouter react-native-svg */}
            <View
                style={{
                    position: "absolute",
                    top: HORIZON,
                    left: roadLeft,
                    width: 0,
                    height: 0,
                    borderLeftWidth: roadTop - roadLeft,
                    borderRightWidth: roadRight - roadTop,
                    borderBottomWidth: depth,
                    borderLeftColor: "transparent",
                    borderRightColor: "transparent",
                    borderBottomColor: p.road,
                }}
            />
            {[0.2, 0.3, 0.44, 0.64, 0.92].map((s) => (
                <View
                    key={s}
                    style={{
                        position: "absolute",
                        left: roadTop + (width * 1.02 - roadTop) * s,
                        top: HORIZON + depth * s - 14 * s,
                        width: 44 * s,
                        height: 5 * s,
                        borderRadius: 2,
                        backgroundColor: p.mark,
                        transform: [{rotate: `${Math.atan2(depth, width * 1.02 - roadTop)}rad`}],
                    }}
                />
            ))}

            {/* Le plus proche est dessiné en dernier, devant les autres */}
            {busScales(arrivals, width)
                .map((visible, rank) => ({...visible, rank}))
                .reverse()
                .map(({arrival, scale, rank}) => {
                    const key = arrivalKey(arrival);
                    return (
                        <DrivingBus
                            key={key}
                            arrival={arrival}
                            scale={scale}
                            pinLift={rank > 1 ? 26 : 0}
                            from={{x: fromX, y: fromY}}
                            to={{x: toX, y: toY}}
                            night={night}
                            selected={key === selectedKey}
                            onPress={() => onSelect(key)}
                        />
                    );
                })}

            <View style={styles.pole}>
                <View style={styles.poleSign}>
                    <Text style={styles.poleText}>BUS</Text>
                </View>
                <View style={[styles.poleStick, {backgroundColor: p.pole}]}/>
            </View>
        </View>
    );
}

type Point = { x: number; y: number };
type DrivingBusProps = {
    arrival: Arrival;
    scale: number;
    /** Décale le numéro vers le haut quand les bus se resserrent au loin. */
    pinLift: number;
    from: Point;
    to: Point;
    night: boolean;
    selected: boolean;
    onPress: () => void;
};

function DrivingBus({arrival, scale, pinLift, from, to, night, selected, onPress}: DrivingBusProps) {
    const reduceMotion = useReduceMotion();
    // Le bus arrive d'un peu plus loin, en fondu, plutôt que de surgir à sa place
    const [progress] = useState(() => new Animated.Value(reduceMotion ? scale : scale * 0.8));
    const [opacity] = useState(() => new Animated.Value(0));
    const [entered, setEntered] = useState(false);

    useEffect(() => {
        const fade = Animated.timing(opacity, {toValue: 1, duration: motion.base, useNativeDriver: true});
        fade.start();
        return () => fade.stop();
    }, [opacity]);

    // Roule en continu jusqu'à la prochaine mise à jour des horaires
    useEffect(() => {
        if (reduceMotion) {
            progress.setValue(scale);
            return;
        }
        const drive = Animated.timing(progress, {
            toValue: scale,
            // Un peu plus long que l'intervalle : le bus ne s'arrête pas en attendant la réponse du serveur
            duration: entered ? ARRIVALS_POLL_MS * 1.15 : ENTER_MS,
            easing: entered ? Easing.linear : easeOut,
            useNativeDriver: true,
        });
        drive.start(({finished}) => {
            if (finished) setEntered(true);
        });
        return () => drive.stop();
    }, [progress, scale, reduceMotion, entered]);

    const along = (start: number, end: number) =>
        progress.interpolate({inputRange: [0, 1], outputRange: [start, end]});

    return (
        <>
            <Animated.View
                style={[
                    styles.bus,
                    {
                        opacity,
                        transform: [
                            {translateX: along(from.x - BUS_WIDTH / 2, to.x - BUS_WIDTH / 2)},
                            // L'échelle s'applique au centre : on remonte d'une demi-hauteur pour garder les roues au sol
                            {translateY: along(from.y - BUS_HEIGHT / 2, to.y - BUS_HEIGHT)},
                            {scale: progress},
                        ],
                    },
                ]}
            >
                <Pressable onPress={onPress} hitSlop={20}>
                    <BusFront
                        lineName={arrival.line_name}
                        plate={arrival.plate}
                        direction={arrival.direction}
                        full={arrival.full}
                        night={night}
                    />
                </Pressable>
            </Animated.View>

            {/* De loin la girouette est illisible : le numéro flotte au-dessus, à taille fixe */}
            <Animated.View style={[StyleSheet.absoluteFill, {opacity}]} pointerEvents="none">
                <Animated.View
                    style={[
                        styles.pin,
                        {
                            // S'efface en approchant, quand la girouette devient lisible
                            opacity: progress.interpolate({
                                inputRange: [0.55, 0.65],
                                outputRange: [1, 0],
                                extrapolate: "clamp",
                            }),
                            transform: [
                                {translateX: along(from.x - PIN_WIDTH / 2, to.x - PIN_WIDTH / 2)},
                                {translateY: along(from.y - 28 - pinLift, to.y - BUS_HEIGHT - 28 - pinLift)},
                            ],
                        },
                    ]}
                >
                    <Text style={[styles.pinText, selected && styles.pinSelected]} numberOfLines={1}>
                        {shortLineName(arrival.line_name)}
                    </Text>
                </Animated.View>
            </Animated.View>
        </>
    );
}

const PIN_WIDTH = 100;
const ENTER_MS = 700;

const styles = StyleSheet.create({
    scene: {overflow: "hidden"},
    city: {position: "absolute", left: 0, right: 0, flexDirection: "row", alignItems: "flex-end"},
    building: {borderTopLeftRadius: 2, borderTopRightRadius: 2},
    window: {position: "absolute", top: 8, left: 8, width: 5, height: 7, borderRadius: 1},
    windowRight: {left: undefined, right: 8, top: 14},
    ground: {position: "absolute", left: 0, right: 0, top: HORIZON, bottom: 0},
    bus: {position: "absolute", left: 0, top: 0, width: BUS_WIDTH, height: BUS_HEIGHT},
    pin: {position: "absolute", left: 0, top: 0, width: PIN_WIDTH, alignItems: "center"},
    pinText: {
        minWidth: 24,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
        overflow: "hidden",
        textAlign: "center",
        fontSize: 13,
        color: "#FFFFFF",
        backgroundColor: "#1B1F1A",
        fontFamily: "MPLUS1p-Bold",
    },
    pinSelected: {color: "#1B1F1A", backgroundColor: "#FFB52E"},
    pole: {position: "absolute", left: 16, bottom: 0, alignItems: "center"},
    poleSign: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#FFD700",
        borderWidth: 3,
        borderColor: "#1B1F1A",
        alignItems: "center",
        justifyContent: "center",
    },
    poleText: {fontSize: 11, color: "#1B1F1A", fontFamily: "MPLUS1p-Bold"},
    poleStick: {width: 5, height: 96},
});
