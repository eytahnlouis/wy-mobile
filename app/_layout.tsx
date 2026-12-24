import {useEffect, useState} from "react";
import {useFonts} from "expo-font";
import {Stack} from "expo-router";
import {StatusBar} from "expo-status-bar";
import {View, StyleSheet} from "react-native";
import {restoreLanguagePreference} from "@/src/i18n";
import {restoreThemePreference} from "@/src/theme/themePreference";
import {useTheme} from "@/src/theme/useTheme";

export default function RootLayout() {
    // Même fond que les écrans : évite un flash pendant les transitions
    const backgroundColor = useTheme().card;
    // On n'attend pas les polices : le texte s'affiche d'abord en police système
    useFonts({
        "ZenDots-Regular": require("@/assets/fonts/ZenDots-Regular.ttf"),
        "MPLUS1p-Bold": require("@/assets/fonts/MPLUS1p-Bold.ttf"),
    });
    const [ready, setReady] = useState(false);

    useEffect(() => {
        Promise.all([restoreThemePreference(), restoreLanguagePreference()]).then(() => setReady(true));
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
                {/* Tes écrans de navigation */}
                <Stack.Screen name="index"/>
                <Stack.Screen name="login"/>
                <Stack.Screen name="register"/>
                <Stack.Screen name="(tabs)"/>
            </Stack>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});