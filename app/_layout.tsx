import {useEffect, useState} from "react";
import {useFonts} from "expo-font";
import {Stack} from "expo-router";
import {StatusBar} from "expo-status-bar";
import {AppState, useColorScheme, View, StyleSheet} from "react-native";
import {restoreRegion, useRegion} from "@/src/config/region";
import {restoreLanguagePreference} from "@/src/i18n";
import {restoreThemePreference} from "@/src/theme/themePreference";
import {useReduceMotion} from "@/src/theme/motion";
import {useTheme} from "@/src/theme/useTheme";
import {purgeExpiredCache} from "@/src/utils/cache";

export default function RootLayout() {
    // Même fond que les écrans : évite un flash pendant les transitions
    const backgroundColor = useTheme().card;
    const isDark = useColorScheme() === "dark";
    // On n'attend pas les polices : le texte s'affiche d'abord en police système
    useFonts({
        "ZenDots-Regular": require("@/assets/fonts/ZenDots-Regular.ttf"),
        "MPLUS1p-Bold": require("@/assets/fonts/MPLUS1p-Bold.ttf"),
    });
    const [ready, setReady] = useState(false);
    const hasRegion = !!useRegion();
    const reduceMotion = useReduceMotion();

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
                    // Depuis Expo 58, iOS lit la couleur de l'heure et de la batterie ici, et non dans <StatusBar>
                    statusBarStyle: isDark ? "light" : "dark",
                    // Même glissement sur les deux systèmes : l'ancien écran recule pendant que le nouveau entre.
                    // Sur iOS c'est l'animation native, qui suit le doigt au retour.
                    animation: reduceMotion ? "fade" : "ios_from_right",
                }}
            >
                {/* Première ouverture : sans région, aucun autre écran n'est accessible */}
                <Stack.Protected guard={!hasRegion}>
                    <Stack.Screen name="welcome" options={{animation: "fade"}}/>
                </Stack.Protected>
                <Stack.Protected guard={hasRegion}>
                    {/* L'accueil : rien à animer au lancement */}
                    <Stack.Screen name="index" options={{animation: "none"}}/>
                    <Stack.Screen name="(tabs)" options={{animation: "fade"}}/>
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