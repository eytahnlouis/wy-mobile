import type {ReactNode} from "react";
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {router} from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import {useMessages} from "@/src/i18n";
import {type Theme, useThemedStyles} from "@/src/theme/useTheme";
import {WyLogo} from "./WyLogo";

type FormScreenProps = {
    title: string;
    subtitle?: string;
    children: ReactNode;
};

/** Cadre commun des écrans hors carte : retour, titre, contenu défilant qui évite le clavier. */
export function FormScreen({title, subtitle, children}: FormScreenProps) {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();

    return (
        <SafeAreaView style={styles.screen}>
            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.back}
                        onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))}
                        accessibilityRole="button"
                        accessibilityLabel={t.common.back}
                    >
                        <Feather name="arrow-left" size={24} color={c.cardText}/>
                    </TouchableOpacity>
                    <WyLogo/>
                </View>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <View>
                        <Text style={styles.title} accessibilityRole="header">{title}</Text>
                        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                    </View>
                    {children}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    screen: {flex: 1, backgroundColor: c.card},
    flex: {flex: 1},
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingLeft: 8,
        paddingRight: 20,
        paddingTop: 8,
    },
    back: {width: 48, height: 48, alignItems: "center", justifyContent: "center"},
    content: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32, gap: 24},
    title: {fontSize: 32, lineHeight: 40, color: c.cardText, fontFamily: "MPLUS1p-Bold"},
    subtitle: {marginTop: 6, fontSize: 16, lineHeight: 22, color: c.cardMuted},
});
