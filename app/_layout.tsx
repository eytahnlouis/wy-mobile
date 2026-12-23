import {useEffect, useState} from "react";
import {Stack} from "expo-router";
import {StatusBar} from "expo-status-bar";
import {View, StyleSheet} from "react-native";
import {useColorScheme} from "@/src/hooks/use-color-scheme";
import {restoreLanguagePreference} from "@/src/i18n";
import {restoreThemePreference} from "@/src/theme/themePreference";

// Vert en clair, presque noir en sombre : évite un flash entre les écrans
const BACKGROUND = {light: "#46A53A", dark: "#12180F"};

export default function RootLayout() {
    const backgroundColor = BACKGROUND[useColorScheme() === "dark" ? "dark" : "light"];
    const [ready, setReady] = useState(false);

    useEffect(() => {
        Promise.all([restoreThemePreference(), restoreLanguagePreference()]).then(() => setReady(true));
    }, []);

    // Lecture locale très courte : évite d'afficher le mauvais thème ou la mauvaise langue au lancement
    if (!ready) return null;

    return (
        <View style={[styles.container, {backgroundColor}]}>
            {/* Configure la barre de statut système (heure, batterie) en blanc */}
            <StatusBar style="light"/>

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