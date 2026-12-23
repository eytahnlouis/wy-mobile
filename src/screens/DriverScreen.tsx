import React, {useEffect, useRef, useState} from "react";
import {Pressable, StyleSheet, TouchableOpacity, View} from "react-native";
import MapView, {Marker} from "react-native-maps";
import {SafeAreaView} from "react-native-safe-area-context";
import {StatusBar} from "expo-status-bar";
import {useRouter} from "expo-router";
import {Feather} from "@expo/vector-icons";
import {login} from "../api/authService";
import {DestinationPicker} from "../components/DestinationPicker";
import {DriverControls} from "../components/DriverController";
import {MainMenu} from "../components/MainMenu";
import {HamburgerButton} from "../components/MenuControls";
import {PubBanner} from "../components/ui/PubBanner";
import {useBusStops} from "../hooks/useBusStops";
import {useLocation} from "../hooks/useLocation";
import {useColorScheme} from "../hooks/use-color-scheme";
import {dayMapStyle, nightMapStyle} from "../theme/mapStyle";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

/**
 * Maquette p.8 (avant le départ, START), p.2 (en trajet, STOP) et p.7 (choix de la destination).
 */
export default function DriverScreen() {
    const scheme = useColorScheme();
    const {c, styles} = useThemedStyles(createStyles);
    const router = useRouter();
    const mapRef = useRef<MapView>(null);
    const {location} = useLocation();
    const hasCentered = useRef(false);

    const [busLineId, setBusLineId] = useState<string | null>(null);
    const [isTracking, setIsTracking] = useState(false);
    const [isFull, setIsFull] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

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
        if (location && !hasCentered.current) {
            hasCentered.current = true;
            recenter();
        }
    }, [location]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <View style={styles.screen}>
            <MapView
                ref={mapRef}
                style={StyleSheet.absoluteFillObject}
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
                <TouchableOpacity style={styles.locate} onPress={() => recenter()} accessibilityLabel="Me localiser">
                    <Feather name="navigation" size={26} color={c.text}/>
                </TouchableOpacity>
            </SafeAreaView>

            <MainMenu visible={menuOpen} onClose={() => setMenuOpen(false)}/>

            <View style={styles.bottom} pointerEvents="box-none">
                <DriverControls
                    busLineId={busLineId}
                    isTracking={isTracking}
                    setIsTracking={setIsTracking}
                    isFull={isFull}
                    setIsFull={setIsFull}
                />
                <SafeAreaView edges={["bottom"]} style={styles.pubArea}>
                    <PubBanner variant="grey"/>
                </SafeAreaView>
            </View>

            <StatusBar style="auto"/>
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    screen: {flex: 1, backgroundColor: c.mapPlaceholder},
    top: {position: "absolute", top: 0, left: 0, right: 0},
    topRow: {
        marginTop: 70,
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
    },
    rightColumn: {
        position: "absolute",
        right: 26,
        top: 40,
        alignItems: "center",
        gap: 16,
    },
    locate: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: c.surfaceOverlay,
        alignItems: "center",
        justifyContent: "center",
    },
    bottom: {position: "absolute", left: 0, right: 0, bottom: 0},
    pubArea: {backgroundColor: c.surface},
});
