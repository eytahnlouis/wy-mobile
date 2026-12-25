import React, {useState} from "react";
import {ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {StatusBar} from "expo-status-bar";
import {router, useLocalSearchParams} from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import {skyColor, StreetScene} from "../components/Passenger/StreetScene";
import {Appear} from "../components/ui/Appear";
import {PressableScale} from "../components/ui/PressableScale";
import {useAllStops} from "../hooks/useAllStops";
import {useArrivals} from "../hooks/useArrivals";
import {useColorScheme} from "../hooks/use-color-scheme";
import {useNearestStops} from "../hooks/useNearestStops";
import {useMessages} from "../i18n";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {arrivalKey, bestArrival, departureAdvice, walkMinutes} from "../utils/departure";
import {formatEta} from "../utils/eta";
import {formatDistance} from "../utils/geo";
import {lineLabel, shortLineName} from "../utils/line";

/** Prochains bus : la rue vue depuis l'arrêt, et la réponse à "je pars quand ?". */
export default function PassengerScreen() {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const night = useColorScheme() === "dark";

    const {stops, loading: stopsLoading, error: stopsError} = useAllStops();
    const {nearest, loading: locLoading, error: locError, refresh} = useNearestStops(stops);
    const [pickedStopId, setPickedStopId] = useState<string | null>(null);
    // Bus touché sur la carte de l'accueil, s'il y en a un
    const {bus: initialBusKey} = useLocalSearchParams<{ bus?: string }>();
    const [pickedBusKey, setPickedBusKey] = useState<string | null>(initialBusKey ?? null);

    // Tant que rien n'est choisi : l'arrêt le plus proche, et le premier bus qu'on peut avoir
    const stop = nearest.find((s) => s.stop_id === pickedStopId) ?? nearest[0];
    const {arrivals, loading: arrivalsLoading, error: arrivalsError} = useArrivals(stop?.stop_id ?? null);
    const walk = stop ? walkMinutes(stop.distanceMeters) : 0;
    const bus = arrivals.find((a) => arrivalKey(a) === pickedBusKey) ?? bestArrival(arrivals, walk);
    const busKey = bus ? arrivalKey(bus) : null;
    const otherStops = nearest.filter((s) => s.stop_id !== stop?.stop_id);

    const loading = stop
        ? arrivalsLoading && !bus
        : !locError && (stopsLoading || locLoading || stops.length > 0);
    const problem = stop ? arrivalsError : (locError ?? stopsError);

    const renderAnswer = () => {
        if (loading) return <ActivityIndicator style={styles.loader} color={c.accent} accessibilityLabel={t.common.loading}/>;
        if (!bus) {
            return (
                <Appear>
                    <Text style={styles.headline}>
                        {problem ? t.errors[problem] : stop ? t.passenger.emptyStreet : t.passenger.noStop}
                    </Text>
                </Appear>
            );
        }
        return (
            <View accessibilityLiveRegion="polite">
                {/* Rejoué quand on choisit un autre bus, pas à chaque mise à jour des horaires */}
                <Appear key={busKey} distance={6}>
                    <Text style={styles.headline}>{departureAdvice(bus, walk, t)}</Text>
                    <Text style={styles.detail}>
                        {bus.direction
                            ? t.passenger.busTo(lineLabel(bus.line_name, t), bus.direction)
                            : lineLabel(bus.line_name, t)}
                        {", "}
                        {bus.eta_seconds < 60
                            ? t.passenger.passesInUnderAMinute
                            : t.passenger.passesIn(formatEta(bus.eta_seconds))}
                    </Text>
                    {problem && <Text style={styles.stale}>{t.home.stale}</Text>}
                </Appear>
            </View>
        );
    };

    return (
        <View style={styles.screen}>
            <SafeAreaView edges={["top"]} style={{backgroundColor: skyColor(night)}}>
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.iconButton}
                        onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))}
                        accessibilityRole="button"
                        accessibilityLabel={t.common.back}
                    >
                        <Feather name="arrow-left" size={24} color={c.cardText}/>
                    </TouchableOpacity>
                    <View style={styles.stopInfo}>
                        <Text style={styles.stopName} numberOfLines={2} accessibilityRole="header">
                            {stop?.name ?? t.home.title}
                        </Text>
                        {stop && (
                            <Text style={styles.walk}>
                                {walk === 0 ? t.passenger.atStop : t.passenger.walk(walk)}
                            </Text>
                        )}
                    </View>
                    <TouchableOpacity
                        style={styles.iconButton}
                        onPress={() => {
                            setPickedStopId(null);
                            refresh();
                        }}
                        disabled={locLoading}
                        accessibilityRole="button"
                        accessibilityLabel={t.passenger.refreshPosition}
                    >
                        <Feather name="navigation" size={22} color={c.cardText}/>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            <StreetScene
                key={stop?.stop_id ?? "none"}
                arrivals={arrivals}
                selectedKey={busKey}
                onSelect={setPickedBusKey}
            />

            <SafeAreaView edges={["bottom"]} style={styles.panel}>
                <ScrollView contentContainerStyle={styles.panelContent}>
                    {renderAnswer()}

                    {arrivals.length > 0 && (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed}>
                            <View style={styles.buses} accessibilityRole="radiogroup">
                                {arrivals.map((a, i) => {
                                    const key = arrivalKey(a);
                                    const selected = key === busKey;
                                    return (
                                        <Appear key={key} index={i}>
                                            <PressableScale
                                                pressedScale={0.94}
                                                style={[styles.bus, selected && styles.busSelected]}
                                                onPress={() => setPickedBusKey(key)}
                                                accessibilityRole="radio"
                                                accessibilityState={{checked: selected}}
                                                accessibilityLabel={[
                                                    lineLabel(a.line_name, t),
                                                    a.direction && t.bus.direction(a.direction),
                                                    formatEta(a.eta_seconds),
                                                    a.full && t.bus.full,
                                                    t.bus.plate(a.plate),
                                                ].filter(Boolean).join(", ")}
                                            >
                                                <Text style={[styles.busLine, selected && styles.busTextSelected]}>
                                                    {shortLineName(a.line_name)}
                                                </Text>
                                                <Text style={[styles.busEta, selected && styles.busTextSelected]}>
                                                    {a.full ? t.bus.full : formatEta(a.eta_seconds)}
                                                </Text>
                                            </PressableScale>
                                        </Appear>
                                    );
                                })}
                            </View>
                        </ScrollView>
                    )}

                    {!stop && locError && (
                        <PressableScale style={styles.retry} onPress={refresh} accessibilityRole="button">
                            <Text style={styles.retryText}>{t.common.retry}</Text>
                        </PressableScale>
                    )}

                    {otherStops.length > 0 && (
                        <Appear style={styles.others}>
                            <Text style={styles.othersTitle}>{t.passenger.otherStops}</Text>
                            {otherStops.map((s) => (
                                <TouchableOpacity
                                    key={s.stop_id}
                                    style={styles.other}
                                    onPress={() => {
                                        setPickedStopId(s.stop_id);
                                        setPickedBusKey(null);
                                    }}
                                    accessibilityRole="button"
                                >
                                    <Text style={styles.otherName} numberOfLines={1}>{s.name}</Text>
                                    <Text style={styles.otherDistance}>{formatDistance(s.distanceMeters)}</Text>
                                </TouchableOpacity>
                            ))}
                        </Appear>
                    )}
                </ScrollView>
            </SafeAreaView>

            <StatusBar style="auto"/>
        </View>
    );
}

const GUTTER = 20;

const createStyles = (c: Theme) => StyleSheet.create({
    screen: {flex: 1, backgroundColor: c.card},
    header: {flexDirection: "row", alignItems: "flex-start", paddingHorizontal: 8, paddingTop: 8},
    iconButton: {width: 48, height: 48, alignItems: "center", justifyContent: "center"},
    stopInfo: {flex: 1, alignItems: "center", paddingTop: 6},
    stopName: {fontSize: 22, lineHeight: 28, textAlign: "center", color: c.cardText, fontFamily: "MPLUS1p-Bold"},
    walk: {marginTop: 2, fontSize: 14, color: c.cardText},
    panel: {flex: 1, backgroundColor: c.card},
    panelContent: {paddingHorizontal: GUTTER, paddingTop: 20, paddingBottom: 24, gap: 20},
    loader: {height: 72},
    headline: {fontSize: 32, lineHeight: 40, color: c.cardText, fontFamily: "MPLUS1p-Bold"},
    detail: {marginTop: 4, fontSize: 16, lineHeight: 22, color: c.cardMuted},
    stale: {marginTop: 6, fontSize: 13, color: c.alertText},
    bleed: {marginHorizontal: -GUTTER, flexGrow: 0},
    buses: {flexDirection: "row", gap: 10, paddingHorizontal: GUTTER},
    bus: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 16,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: c.separator,
    },
    busSelected: {backgroundColor: c.brand, borderColor: c.brand},
    busLine: {fontSize: 18, color: c.accent, fontFamily: "MPLUS1p-Bold"},
    busEta: {fontSize: 15, color: c.cardText},
    busTextSelected: {color: "#FFFFFF"},
    retry: {
        alignSelf: "flex-start",
        minHeight: 48,
        paddingHorizontal: 24,
        borderRadius: 24,
        backgroundColor: c.brand,
        justifyContent: "center",
    },
    retryText: {color: "#FFFFFF", fontSize: 16, fontWeight: "700"},
    others: {marginTop: 4},
    othersTitle: {fontSize: 14, color: c.cardMuted, marginBottom: 4},
    other: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: c.separator,
    },
    otherName: {flexShrink: 1, fontSize: 16, fontWeight: "600", color: c.cardText},
    otherDistance: {fontSize: 14, color: c.cardMuted},
});
