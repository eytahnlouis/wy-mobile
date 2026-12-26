import React, {useCallback, useState, useRef, useEffect} from "react";
import MapView from "react-native-maps";
import {StyleSheet, View} from "react-native";
import {BusCard} from "../components/Home/BusCard";
import {useLocation} from "../hooks/useLocation";
import {router, useFocusEffect} from "expo-router";
import {StatusBar} from "expo-status-bar";
import {SafeAreaView} from "react-native-safe-area-context";
import {BURGER_RIGHT, BURGER_TOP, HamburgerButton} from "../components/MenuControls";
import {MainMenu} from "../components/MainMenu";
import {Appear} from "../components/ui/Appear";
import {useColorScheme} from "../hooks/use-color-scheme";
import {dayMapStyle, nightMapStyle} from "../theme/mapStyle";

export default function HomeScreen() {
    const scheme = useColorScheme();
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);

    const {location} = useLocation();
    const mapRef = useRef<MapView>(null);
    // Android ignore les déplacements demandés avant que la carte soit prête
    const [mapReady, setMapReady] = useState(false);
    // Dès que l'utilisateur déplace la carte, on ne la lui reprend plus des mains,
    // jusqu'à son prochain passage sur l'accueil
    const userMovedMap = useRef(false);
    useFocusEffect(
        useCallback(() => {
            userMovedMap.current = false;
        }, []),
    );
    useEffect(() => {
        if (location && mapReady && mapRef.current && !userMovedMap.current) {
            mapRef.current.animateToRegion(
                {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                },
                1000,
            ); // 1000ms d'animation
        }
    }, [location, mapReady]);

    // quand la location arrive, anime la caméra

    const handleGo = async () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            router.push("/login");
        }, 250); // Simule un délai de connexion
    };
    const styles = StyleSheet.create({
        safeArea: {
            flex: 1,
            backgroundColor: "transparent",
        },
        container: {
            flex: 1,
            paddingHorizontal: 24,
            justifyContent: "space-between",
            zIndex: 2,
        },
        header: {
            paddingTop: 14,
            alignItems: "flex-start",
        },
        logo: {
            color: "#FFFFFF",
            fontSize: 18,
            fontWeight: "700",
        },

        buttonDisabled: {
            opacity: 0.7,
        },
        buttonText: {
            fontSize: 10,
            fontWeight: "800",
            color: "#111111",
        },
        bottomLabelWrap: {
            alignItems: "center",
            paddingBottom: 14,
        },
        bottomLabel: {
            color: "transparent",
            fontSize: 15,
            fontWeight: "700",
            letterSpacing: 0.5,
        },
        card: {
            position: "absolute",
            bottom: 32,
            alignSelf: "center",
            width: "90%",
        },
        busCard: {
            width: "100%",
        },
        HamburgerButton: {
            position: "absolute",
            top: BURGER_TOP,
            right: BURGER_RIGHT,
            zIndex: 1,
        },

        ControllerScreen: {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 2,
        },
    });
    return (
        <View style={StyleSheet.absoluteFillObject}>
        <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFillObject}
            onMapReady={() => setMapReady(true)}
            scrollEnabled // drag pour bouger
            zoomEnabled // pinch pour zoomer
            rotateEnabled // rotation
            pitchEnabled // inclinaison
            showsUserLocation
            onPanDrag={() => {
                userMovedMap.current = true;
            }}
            customMapStyle={scheme === "dark" ? nightMapStyle : dayMapStyle}
        />
            <SafeAreaView style={styles.HamburgerButton} edges={["top"]}>
                <HamburgerButton onPress={() => setIsOpen(true)}/>
            </SafeAreaView>
            <MainMenu visible={isOpen} onClose={() => setIsOpen(false)}/>

            <View style={{flex: 1, backgroundColor: "transparent"}} pointerEvents="box-none">
                <Appear style={styles.card} distance={40}>
                    <BusCard/>
                </Appear>
            </View>
            <StatusBar style="auto"/>
        </View>
    );
}
