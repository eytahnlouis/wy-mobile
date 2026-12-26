import React, {useEffect, useRef, useState} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import MapView, {Marker} from "react-native-maps";
import {SafeAreaView} from "react-native-safe-area-context";
import {StatusBar} from "expo-status-bar";
import {useRouter} from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import {login} from "../api/authService";
import {DestinationPicker} from "../components/DestinationPicker";
import {DriverControls} from "../components/DriverController";
import {MainMenu} from "../components/MainMenu";
import {BURGER_RIGHT, BURGER_SIZE, BURGER_TOP, HamburgerButton} from "../components/MenuControls";
import {PressableScale} from "../components/ui/PressableScale";
import {useBusStops} from "../hooks/useBusStops";
import {useLocation} from "../hooks/useLocation";
import {useColorScheme} from "../hooks/use-color-scheme";
import {dayMapStyle, nightMapStyle} from "../theme/mapStyle";
import {useMessages} from "../i18n";
import {motion} from "../theme/motion";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

/**
 * Maquette p.8 (avant le départ, START), p.2 (en trajet, STOP) et p.7 (choix de la destination).
 */
export default function DriverScreen() {
    const scheme = useColorScheme();
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const router = useRouter();
    const mapRef = useRef<MapView>(null);
    const {location} = useLocation();
    const hasCentered = useRef(false);

    const [busLineId, setBusLineId] = useState<string | null>(null);
    const [isTracking, setIsTracking] = useState(false);
    const [isFull, setIsFull] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    // La carte est lourde à créer : on attend que l'écran ait fini de glisser, sinon la transition saccade
    const [showMap, setShowMap] = useState(false);
    // Android ignore les déplacements demandés avant que la carte soit prête
    const [mapReady, setMapReady] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setShowMap(true), motion.screen);
        return () => clearTimeout(timer);
    }, []);

    const {stops} = useBusStops(busLineId);

    // Espace réservé aux conducteurs connectés
    useEffect(() => {
        login.isLoggedIn().then((loggedIn) => {
            if (!loggedIn) router.replace("/login");
        });
    }, [router]);

    const recenter = (animated = true) => {
        if (!location || !mapRef.current) return;
        mapRef.current.animateToRegion(
            {
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
            },
            animated ? 600 : 0,
        );
    };

    // Centre la carte sur le conducteur à la première position reçue
    useEffect(() => {
        if (location && mapReady && !hasCentered.current) {
            hasCentered.current = true;
            recenter();
        }
    }, [location, mapReady]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <View style={styles.screen}>
            {showMap && (
                <MapView
                    ref={mapRef}
                    style={StyleSheet.absoluteFillObject}
                    onMapReady={() => setMapReady(true)}
                    showsUserLocation
                    showsMyLocationButton={false}
                    showsCompass={false}
                    customMapStyle={scheme === "dark" ? nightMapStyle : dayMapStyle}
                >
                    {stops.map((lineStop) => (
                        <Marker
                            key={lineStop.id}
                            coordinate={{latitude: lineStop.stop.lat, longitude: lineStop.stop.lon}}
                            title={lineStop.stop.name}
                            pinColor={wy.green}
                        />
                    ))}
                </MapView>
            )}

            {pickerOpen && <Pressable style={StyleSheet.absoluteFill} onPress={() => setPickerOpen(false)}/>}

            <SafeAreaView style={styles.top} edges={["top"]} pointerEvents="box-none">
                <View style={styles.topRow} pointerEvents="box-none">
                    <DestinationPicker
                        selectedLineId={busLineId}
                        onSelect={(line) => setBusLineId(line.id)}
                        disabled={isTracking}
                        open={pickerOpen}
                        onOpenChange={setPickerOpen}
                    />
                </View>
            </SafeAreaView>

            {/* Même position que sur l'accueil (maquette p.5), le bouton de localisation juste dessous */}
            <SafeAreaView style={styles.rightColumn} edges={["top"]} pointerEvents="box-none">
                <HamburgerButton onPress={() => setMenuOpen(true)}/>
                <PressableScale
                    style={styles.locate}
                    pressedScale={0.92}
                    onPress={() => recenter()}
                    accessibilityRole="button"
                    accessibilityLabel={t.driver.locateMe}
                >
                    <Feather name="navigation" size={22} color={c.accent}/>
                </PressableScale>
            </SafeAreaView>

            <MainMenu visible={menuOpen} onClose={() => setMenuOpen(false)}/>

            <SafeAreaView style={styles.bottom} edges={["bottom"]} pointerEvents="box-none">
                <DriverControls
                    busLineId={busLineId}
                    isTracking={isTracking}
                    setIsTracking={setIsTracking}
                    isFull={isFull}
                    setIsFull={setIsFull}
                />
            </SafeAreaView>

            <StatusBar style="auto"/>
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    screen: {flex: 1, backgroundColor: c.mapPlaceholder},
    top: {position: "absolute", top: 0, left: 0, right: 0},
    topRow: {
        // Pilule de 48 centrée sur le bouton menu
        marginTop: BURGER_TOP + (BURGER_SIZE - 48) / 2,
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
    },
    rightColumn: {
        position: "absolute",
        right: BURGER_RIGHT,
        top: BURGER_TOP,
        alignItems: "center",
        gap: 12,
    },
    locate: {
        width: BURGER_SIZE,
        height: BURGER_SIZE,
        borderRadius: BURGER_SIZE / 2,
        borderWidth: 1,
        borderColor: c.cardBorder,
        backgroundColor: c.card,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: wy.black,
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: {width: 0, height: 4},
        elevation: 6,
    },
    bottom: {position: "absolute", left: 0, right: 0, bottom: 24},
});
