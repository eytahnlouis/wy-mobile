import React, {useState} from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {useRouter} from "expo-router";
import {login} from "../api/authService";
import {PillInput} from "../components/ui/PillInput";
import {WyLogo} from "../components/ui/WyLogo";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Transforme les erreurs DRF ({champ: [messages]}) en un texte lisible. */
function formatApiErrors(data: unknown): string {
    if (!data || typeof data !== "object") return "Veuillez réessayer.";
    const labels: Record<string, string> = {
        username: "Adresse mail",
        email: "Adresse mail",
        password: "Mot de passe",
        license_plate: "Plaque",
    };
    return Object.entries(data as Record<string, unknown>)
        .map(([field, messages]) => {
            const text = Array.isArray(messages) ? messages.join(" ") : String(messages);
            return labels[field] ? `${labels[field]} : ${text}` : text;
        })
        .join("\n");
}

/** Maquette p.3 — Inscription conducteur. */
export default function RegisterScreen() {
    const {styles} = useThemedStyles(createStyles);
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [plate, setPlate] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!EMAIL_RE.test(email.trim())) {
            Alert.alert("Erreur", "Veuillez saisir une adresse mail valide.");
            return;
        }
        if (!password || password !== confirm) {
            Alert.alert("Erreur", "Les mots de passe ne correspondent pas.");
            return;
        }
        if (!plate.trim()) {
            Alert.alert("Erreur", "La plaque d'immatriculation est obligatoire.");
            return;
        }

        setLoading(true);
        try {
            await login.register({email: email.trim(), password, license_plate: plate.trim()});
            Alert.alert(
                "Compte créé",
                "Un administrateur va vérifier votre plaque et activer votre accès conducteur. Vous pouvez déjà vous connecter.",
                [{text: "OK", onPress: () => router.replace("/login")}],
            );
        } catch (error: any) {
            Alert.alert("Inscription impossible", formatApiErrors(error?.response?.data));
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.screen}>
            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <WyLogo style={styles.logo}/>

                    <PillInput
                        containerStyle={styles.field}
                        placeholder="Adresse mail:"
                        value={email}
                        onChangeText={setEmail}
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                        autoComplete="email"
                        textContentType="username"
                    />
                    <PillInput
                        containerStyle={styles.field}
                        placeholder="Mot de passe:"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        autoComplete="new-password"
                        textContentType="newPassword"
                    />
                    <PillInput
                        containerStyle={styles.field}
                        placeholder="Confirmer le mot de passe:"
                        value={confirm}
                        onChangeText={setConfirm}
                        secureTextEntry
                        textContentType="newPassword"
                    />
                    <PillInput
                        containerStyle={styles.field}
                        placeholder="Plaque d’immatriculation:"
                        value={plate}
                        onChangeText={(text) => setPlate(text.toUpperCase())}
                        autoCapitalize="characters"
                        autoCorrect={false}
                    />

                    <TouchableOpacity
                        style={[styles.goButton, loading && styles.disabled]}
                        onPress={handleRegister}
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color={wy.black}/> : <Text style={styles.goText}>GO!</Text>}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => router.replace("/login")} hitSlop={8}>
                        <Text style={styles.loginLink}>Déjà un compte ? Se connecter</Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    screen: {flex: 1, backgroundColor: c.screen},
    flex: {flex: 1},
    content: {paddingBottom: 40},
    logo: {marginTop: 24, marginLeft: 28, marginBottom: 50},
    field: {marginBottom: 58},
    goButton: {
        marginTop: 50,
        alignSelf: "center",
        width: 150,
        height: 48,
        borderRadius: 24,
        backgroundColor: wy.offWhite,
        alignItems: "center",
        justifyContent: "center",
    },
    goText: {
        fontSize: 24,
        fontWeight: "900",
        color: wy.black,
        textShadowColor: "rgba(0,0,0,0.35)",
        textShadowOffset: {width: 0, height: 3},
        textShadowRadius: 4,
    },
    disabled: {opacity: 0.6},
    loginLink: {
        marginTop: 24,
        textAlign: "center",
        color: wy.white,
        fontSize: 13,
        fontWeight: "600",
        textDecorationLine: "underline",
    },
});
