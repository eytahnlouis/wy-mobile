import {useState} from "react";
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {BusFront} from "../components/Passenger/BusFront";
import {skyColor} from "../components/Passenger/StreetScene";
import {RegionForm} from "../components/RegionForm";
import {setRegion} from "../config/region";
import {useColorScheme} from "../hooks/use-color-scheme";
import {useMessages} from "../i18n";
import {type Theme, useThemedStyles} from "../theme/useTheme";

/**
 * Première ouverture : on demande la région, dont dépendent les bus et les arrêts.
 * La destination du bus s'écrit pendant la saisie. Une fois la région enregistrée,
 * app/_layout.tsx ferme cet écran et ouvre l'accueil.
 */
export default function WelcomeScreen() {
    const {styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const night = useColorScheme() === "dark";
    const [value, setValue] = useState("");
    const region = value.trim();

    return (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <SafeAreaView edges={["top"]} style={{backgroundColor: skyColor(night)}}>
                <View style={styles.scene} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <View style={[styles.road, night && styles.roadNight]}/>
                    <BusFront lineName={region ? undefined : "wy@"} direction={region} plate={t.region.plate} night={night}/>
                </View>
            </SafeAreaView>
            <SafeAreaView edges={["bottom"]} style={styles.flex}>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <View>
                        <Text style={styles.title} accessibilityRole="header">{t.region.welcomeTitle}</Text>
                        <Text style={styles.subtitle}>{t.region.welcomeSubtitle}</Text>
                    </View>
                    <RegionForm
                        value={value}
                        onChange={setValue}
                        submitLabel={t.region.start}
                        onSubmit={setRegion}
                    />
                </ScrollView>
            </SafeAreaView>
        </KeyboardAvoidingView>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    screen: {flex: 1, backgroundColor: c.card},
    flex: {flex: 1},
    scene: {alignItems: "center", paddingTop: 20, paddingBottom: 12},
    road: {position: "absolute", left: 0, right: 0, bottom: 0, height: 44, backgroundColor: "#6B7269"},
    roadNight: {backgroundColor: "#2B302A"},
    content: {paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24, gap: 20},
    title: {fontSize: 30, lineHeight: 38, color: c.cardText, fontFamily: "MPLUS1p-Bold"},
    subtitle: {marginTop: 4, fontSize: 16, lineHeight: 22, color: c.cardMuted},
});
