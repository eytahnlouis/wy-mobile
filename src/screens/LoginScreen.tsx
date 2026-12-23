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
import {WyLogo} from "../components/ui/WyLogo";
import {useMessages} from "../i18n";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

/** Maquette p.4 — Connexion (conducteurs uniquement : les passagers n'ont pas de compte). */
export default function LoginScreen() {
    const {styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!email.trim() || !password) {
            Alert.alert(t.common.error, t.login.missingFields);
            return;
        }
        setLoading(true);
        try {
            await login.login({email: email.trim(), password});
            router.replace("/driver");
        } catch {
            Alert.alert(t.login.failed, t.login.failedDetail);
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = () => {
        Alert.alert(
            t.login.forgot,
            t.login.forgotDetail,
            [
                {text: t.common.cancel, style: "cancel"},
                {text: t.common.contactUs, onPress: () => router.push("/support")},
            ],
        );
    };

    return (
        <View style={styles.screen}>
            <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
                <KeyboardAvoidingView
                    style={styles.flex}
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                >
                    <WyLogo style={styles.logo}/>
                    <Text style={styles.title}>{t.login.title}</Text>

                    <View style={styles.form}>
                        <PillInput
                            placeholder={t.common.email}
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
                                placeholder={t.common.password}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                                autoComplete="password"
                                textContentType="password"
                                returnKeyType="go"
                                onSubmitEditing={handleLogin}
                            />
                            <TouchableOpacity onPress={handleForgotPassword} hitSlop={8}>
                                <Text style={styles.forgot}>{t.login.forgot}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.goButton, loading && styles.disabled]}
                        onPress={handleLogin}
                        disabled={loading}
                        accessibilityLabel={t.login.submit}
                    >
                        {loading ? <ActivityIndicator color={wy.black}/> : <Feather name="arrow-right" size={40} color={wy.black}/>}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => router.push("/register")} hitSlop={8}>
                        <Text style={styles.registerLink}>{t.login.register}</Text>
                    </TouchableOpacity>
                </KeyboardAvoidingView>
            </SafeAreaView>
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
