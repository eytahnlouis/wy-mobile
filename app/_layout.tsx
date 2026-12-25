import {useEffect, useState} from "react";
import {useFonts} from "expo-font";
import {Stack} from "expo-router";
import {StatusBar} from "expo-status-bar";
import {AppState, View, StyleSheet} from "react-native";
import {restoreRegion, useRegion} from "@/src/config/region";
import {restoreLanguagePreference} from "@/src/i18n";
import {restoreThemePreference} from "@/src/theme/themePreference";
import {useTheme} from "@/src/theme/useTheme";
import {purgeExpiredCache} from "@/src/utils/cache";

export default function RootLayout() {
    // Même fond que les écrans : évite un flash pendant les transitions
    const backgroundColor = useTheme().card;
    // On n'attend pas les polices : le texte s'affiche d'abord en police système
    useFonts({
        "ZenDots-Regular": require("@/assets/fonts/ZenDots-Regular.ttf"),
        "MPLUS1p-Bold": require("@/assets/fonts/MPLUS1p-Bold.ttf"),
    });
    const [ready, setReady] = useState(false);
    const hasRegion = !!useRegion();

    useEffect(() => {
        Promise.all([restoreThemePreference(), restoreLanguagePreference(), restoreRegion()]).then(() => setReady(true));
    }, []);

    // Au lancement et à chaque retour dans l'app, qui peut rester des jours en arrière-plan
    useEffect(() => {
        purgeExpiredCache();
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") purgeExpiredCache();
        });
        return () => subscription.remove();
    }, []);

    // Lecture locale très courte : évite d'afficher le mauvais thème ou la mauvaise langue au lancement
    if (!ready) return null;

    return (
        <View style={[styles.container, {backgroundColor}]}>
            <StatusBar style="auto"/>

            <Stack
                screenOptions={{
                    headerShown: false, // Masque le header par défaut
                    contentStyle: {backgroundColor},
                    animation: "fade", // Animation fluide entre les écrans
                }}
            >
                {/* Première ouverture : sans région, aucun autre écran n'est accessible */}
                <Stack.Protected guard={!hasRegion}>
                    <Stack.Screen name="welcome"/>
                </Stack.Protected>
                <Stack.Protected guard={hasRegion}>
                    <Stack.Screen name="index"/>
                    <Stack.Screen name="(tabs)"/>
                    <Stack.Screen name="homepage"/>
                    <Stack.Screen name="passenger"/>
                    <Stack.Screen name="login"/>
                    <Stack.Screen name="register"/>
                    <Stack.Screen name="driver"/>
                    <Stack.Screen name="settings"/>
                    <Stack.Screen name="region"/>
                    <Stack.Screen name="support"/>
                    <Stack.Screen name="modal"/>
                </Stack.Protected>
            </Stack>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});