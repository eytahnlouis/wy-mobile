import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {useFonts} from "expo-font";
import {router} from "expo-router";
import {Feather} from "@expo/vector-icons";
import {useAllStops} from "../../hooks/useAllStops";
import {useArrivals} from "../../hooks/useArrivals";
import {useNearestStops} from "../../hooks/useNearestStops";
import {useMessages} from "../../i18n";
import {type Theme, useThemedStyles} from "../../theme/useTheme";
import {wy} from "../../theme/wy";
import {arrivalKey} from "../../utils/departure";
import {formatDistance} from "../../utils/geo";
import {BusRow} from "./BusRow";

// `navigate` plutôt que `push` : un double appui n'empile pas deux fois l'écran
const openPassenger = (bus?: string) =>
    router.navigate({pathname: "/passenger", params: bus ? {bus} : {}});

/** Prochains bus à l'arrêt le plus proche. Toucher la carte ouvre l'écran détaillé. */
export function BusCard() {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    // On n'attend pas le chargement : les horaires s'affichent d'abord en police système.
    useFonts({
        "ZenDots-Regular": require("@/assets/fonts/ZenDots-Regular.ttf"),
        "MPLUS1p-Bold": require("@/assets/fonts/MPLUS1p-Bold.ttf"),
    });

    const {stops, loading: stopsLoading, error: stopsError} = useAllStops();
    const {nearest, error: locError, refresh} = useNearestStops(stops, 1);
    const stop = nearest[0];
    const {arrivals, loading: arrivalsLoading, error: arrivalsError} = useArrivals(
        stop?.stop_id ?? null,
    );

    const renderContent = () => {
        if (!stop) {
            if (locError) {
                return (
                    <View style={styles.state}>
                        <Text style={styles.message}>{t.errors[locError]}</Text>
                        <TouchableOpacity
                            onPress={refresh}
                            style={styles.retry}
                            accessibilityRole="button"
                        >
                            <Text style={styles.retryText}>{t.common.retry}</Text>
                        </TouchableOpacity>
                    </View>
                );
            }
            // Des arrêts mais pas encore le plus proche : la position est en cours de calcul.
            if (stopsLoading || stops.length > 0) return <Loader/>;
            return <Message text={stopsError ? t.errors[stopsError] : t.home.noStop}/>;
        }

        if (arrivals.length === 0) {
            if (arrivalsLoading) return <Loader/>;
            return <Message text={arrivalsError ? t.errors[arrivalsError] : t.home.noBus}/>;
        }

        return (
            <>
                {arrivalsError && (
                    <Text style={styles.stale}>{t.home.stale}</Text>
                )}
                <ScrollView style={styles.list}>
                    {arrivals.map((arrival, i) => (
                        <BusRow
                            key={arrivalKey(arrival)}
                            arrival={arrival}
                            first={i === 0}
                            onPress={() => openPassenger(arrivalKey(arrival))}
                        />
                    ))}
                </ScrollView>
            </>
        );
    };

    return (
        // Non accessible elle-même, pour laisser l'en-tête et chaque bus lisibles séparément
        <Pressable style={styles.card} onPress={() => openPassenger()} accessible={false}>
            <Pressable
                style={styles.header}
                onPress={() => openPassenger()}
                accessibilityRole="button"
                accessibilityLabel={stop ? t.home.titleAt(stop.name) : t.home.title}
            >
                <Text style={styles.title} numberOfLines={1}>
                    {stop?.name ?? t.home.title}
                </Text>
                {stop && <Text style={styles.distance}>{formatDistance(stop.distanceMeters)}</Text>}
                <Feather name="chevron-right" size={22} color={c.cardMuted} style={styles.chevron}/>
            </Pressable>
            {renderContent()}
        </Pressable>
    );
}

function Loader() {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    return (
        <View style={styles.state}>
            <ActivityIndicator color={c.accent} accessibilityLabel={t.home.loading}/>
        </View>
    );
}

function Message({text}: { text: string }) {
    const {styles} = useThemedStyles(createStyles);
    return (
        <View style={styles.state}>
            <Text style={styles.message}>{text}</Text>
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    card: {
        width: "100%",
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.cardBorder,
        borderRadius: 20,
        padding: 16,
        gap: 8,
        shadowColor: wy.black,
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: {width: 0, height: 4},
        elevation: 6,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    title: {
        flexShrink: 1,
        fontSize: 18,
        color: c.cardText,
        fontFamily: "MPLUS1p-Bold",
    },
    chevron: {marginLeft: "auto"},
    distance: {
        flexShrink: 0,
        fontSize: 13,
        color: c.cardMuted,
    },
    list: {
        // Un peu plus de 3 lignes : laisse deviner la suite sans recouvrir la carte.
        maxHeight: 230,
        flexGrow: 0,
    },
    state: {
        minHeight: 96,
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
    },
    message: {
        fontSize: 15,
        color: c.cardText,
        textAlign: "center",
    },
    stale: {
        fontSize: 12,
        color: c.alertText,
    },
    retry: {
        minHeight: 44,
        paddingHorizontal: 20,
        borderRadius: 22,
        backgroundColor: c.brand,
        justifyContent: "center",
    },
    retryText: {
        color: wy.white,
        fontSize: 15,
        fontWeight: "700",
    },
});
