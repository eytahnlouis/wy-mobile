import React, {useState} from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {useRouter} from "expo-router";
import {Feather} from "@expo/vector-icons";
import {login} from "../api/authService";
import {PillInput} from "../components/ui/PillInput";
import {PubBanner} from "../components/ui/PubBanner";
import {WyLogo} from "../components/ui/WyLogo";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

/** Maquette p.4 — Connexion (conducteurs uniquement : les passagers n'ont pas de compte). */
export default function LoginScreen() {
    const {styles} = useThemedStyles(createStyles);
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!email.trim() || !password) {
            Alert.alert("Erreur", "Veuillez remplir tous les champs.");
            return;
        }
        setLoading(true);
        try {
            await login.login({email: email.trim(), password});
            router.replace("/driver");
        } catch {
            Alert.alert("Erreur de connexion", "Veuillez vérifier vos identifiants et réessayer.");
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = () => {
        Alert.alert(
            "Mot de passe oublié",
            "Écrivez-nous depuis « Nous contacter » avec l'adresse mail de votre compte, nous vous aiderons à le réinitialiser.",
            [
                {text: "Annuler", style: "cancel"},
                {text: "Nous contacter", onPress: () => router.push("/support")},
            ],
        );
    };

    return (
        <View style={styles.screen}>
            <SafeAreaView style={styles.safe} edges={["top"]}>
                <KeyboardAvoidingView
                    style={styles.flex}
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                >
                    <WyLogo style={styles.logo}/>
                    <Text style={styles.title}>Connexion</Text>

                    <View style={styles.form}>
                        <PillInput
                            placeholder="Adresse mail:"
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            autoCorrect={false}
                            keyboardType="email-address"
                            autoComplete="email"
                            textContentType="username"
                            returnKeyType="next"
                        />
                        <View style={styles.passwordBlock}>
                            <PillInput
                                placeholder="Mot de passe:"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                                autoComplete="password"
                                textContentType="password"
                                returnKeyType="go"
                                onSubmitEditing={handleLogin}
                            />
                            <TouchableOpacity onPress={handleForgotPassword} hitSlop={8}>
                                <Text style={styles.forgot}>Mot de passe oublié</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.goButton, loading && styles.disabled]}
                        onPress={handleLogin}
                        disabled={loading}
                        accessibilityLabel="Se connecter"
                    >
                        {loading ? <ActivityIndicator color={wy.black}/> : <Feather name="arrow-right" size={40} color={wy.black}/>}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => router.push("/register")} hitSlop={8}>
                        <Text style={styles.registerLink}>Pas encore de compte conducteur ? S&apos;inscrire</Text>
                    </TouchableOpacity>
                </KeyboardAvoidingView>
            </SafeAreaView>
            <PubBanner variant="gradient"/>
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    screen: {flex: 1, backgroundColor: c.screen},
    safe: {flex: 1},
    flex: {flex: 1},
    logo: {marginTop: 24, marginLeft: 28},
    title: {
        marginTop: 70,
        textAlign: "center",
        color: wy.white,
        fontSize: 32,
        fontWeight: "800",
    },
    form: {marginTop: 64, gap: 56},
    passwordBlock: {gap: 18},
    forgot: {
        marginLeft: "22%",
        color: c.onScreenHint,
        fontSize: 10,
        fontWeight: "700",
    },
    goButton: {
        marginTop: 90,
        alignSelf: "center",
        width: 68,
        height: 68,
        borderRadius: 34,
        backgroundColor: wy.white,
        alignItems: "center",
        justifyContent: "center",
    },
    disabled: {opacity: 0.6},
    registerLink: {
        marginTop: 28,
        textAlign: "center",
        color: wy.white,
        fontSize: 13,
        fontWeight: "600",
        textDecorationLine: "underline",
    },
});
