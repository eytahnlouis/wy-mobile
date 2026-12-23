import React, {useEffect, useState} from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {useRouter} from "expo-router";
import {Feather} from "@expo/vector-icons";
import {login} from "../api/authService";
import {supportService} from "../api/supportService";
import {PillInput} from "../components/ui/PillInput";
import {WyLogo} from "../components/ui/WyLogo";
import {useMessages} from "../i18n";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUBJECT_MAX = 60;

/** Le backend exige un sujet : on prend le début du message. */
function subjectFrom(message: string) {
    const firstLine = message.trim().split("\n")[0];
    return firstLine.length > SUBJECT_MAX ? `${firstLine.slice(0, SUBJECT_MAX - 1)}…` : firstLine;
}

/**
 * Maquette p.6 — Nous contacter.
 * Passager sans compte : on demande en plus une adresse mail pour pouvoir lui répondre.
 */
export default function SupportScreen() {
    const {styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const router = useRouter();
    const [message, setMessage] = useState("");
    const [email, setEmail] = useState("");
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        login.isLoggedIn().then(setIsLoggedIn);
    }, []);

    const handleSend = async () => {
        if (!message.trim()) {
            Alert.alert(t.common.error, t.support.messageRequired);
            return;
        }
        if (!isLoggedIn && !EMAIL_RE.test(email.trim())) {
            Alert.alert(t.common.error, t.support.emailRequired);
            return;
        }

        setLoading(true);
        try {
            await supportService.submitIssue({
                subject: subjectFrom(message),
                description: message.trim(),
                contact_email: isLoggedIn ? undefined : email.trim(),
            });
            Alert.alert(t.support.sent, t.support.sentDetail, [
                {text: "OK", onPress: () => router.back()},
            ]);
            setMessage("");
        } catch (error: any) {
            const status = error?.response?.status;
            Alert.alert(
                t.common.error,
                status === 429
                    ? t.support.tooMany
                    : t.support.failed,
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.screen}>
            <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
                <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                        <TouchableOpacity onPress={() => router.back()} accessibilityLabel={t.common.back}>
                            <WyLogo style={styles.logo}/>
                        </TouchableOpacity>
                        <Text style={styles.title}>{t.common.contactUs}</Text>

                        {!isLoggedIn && (
                            <PillInput
                                containerStyle={styles.email}
                                placeholder={t.common.email}
                                value={email}
                                onChangeText={setEmail}
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="email-address"
                                autoComplete="email"
                            />
                        )}

                        <View style={styles.messageBox}>
                            <Text style={styles.messageLabel}>{t.support.messageLabel}</Text>
                            <TextInput
                                style={styles.messageInput}
                                value={message}
                                onChangeText={setMessage}
                                multiline
                                textAlignVertical="top"
                                accessibilityLabel={t.support.messageLabel}
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.sendButton, loading && styles.disabled]}
                            onPress={handleSend}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color={wy.black}/>
                            ) : (
                                <>
                                    <Text style={styles.sendText}>{t.support.send}</Text>
                                    <Feather name="arrow-right" size={22} color={wy.black}/>
                                </>
                            )}
                        </TouchableOpacity>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    screen: {flex: 1, backgroundColor: c.screen},
    flex: {flex: 1},
    content: {paddingBottom: 32},
    logo: {marginTop: 24, marginLeft: 18},
    title: {
        marginTop: 60,
        marginBottom: 48,
        textAlign: "center",
        color: wy.white,
        fontSize: 32,
        fontWeight: "800",
    },
    email: {width: "77%", marginBottom: 40},
    messageBox: {
        alignSelf: "center",
        width: "77%",
        minHeight: 200,
        backgroundColor: c.surface,
        borderRadius: 10,
        paddingHorizontal: 16,
        paddingTop: 16,
    },
    messageLabel: {fontSize: 13, fontWeight: "700", color: c.text},
    messageInput: {
        flex: 1,
        minHeight: 150,
        marginTop: 6,
        fontSize: 14,
        color: c.text,
    },
    sendButton: {
        marginTop: 70,
        alignSelf: "center",
        width: 190,
        height: 52,
        borderRadius: 6,
        backgroundColor: wy.yellow,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 26,
        shadowColor: wy.black,
        shadowOpacity: 0.25,
        shadowOffset: {width: 0, height: 4},
        shadowRadius: 4,
        elevation: 4,
    },
    sendText: {fontSize: 22, fontWeight: "800", color: wy.black},
    disabled: {opacity: 0.6},
});
