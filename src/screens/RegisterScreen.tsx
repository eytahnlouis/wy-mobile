import React, {useState} from "react";
import {Alert, StyleSheet, View} from "react-native";
import {useRouter} from "expo-router";
import {login} from "../api/authService";
import {BUS_HEIGHT, BusFront} from "../components/Passenger/BusFront";
import {Button} from "../components/ui/Button";
import {FormScreen} from "../components/ui/FormScreen";
import {TextField} from "../components/ui/TextField";
import {useColorScheme} from "../hooks/use-color-scheme";
import {type Messages, useMessages} from "../i18n";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Transforme les erreurs DRF ({champ: [messages]}) en un texte lisible. */
function formatApiErrors(data: unknown, t: Messages): string {
    if (!data || typeof data !== "object") return t.register.tryAgain;
    const labels: Record<string, string> = {
        username: t.common.email,
        email: t.common.email,
        password: t.common.password,
        license_plate: t.register.plate,
    };
    return Object.entries(data as Record<string, unknown>)
        .map(([field, messages]) => {
            const text = Array.isArray(messages) ? messages.join(" ") : String(messages);
            return labels[field] ? t.register.fieldError(labels[field], text) : text;
        })
        .join("\n");
}

/** Maquette p.3 — Inscription conducteur. */
export default function RegisterScreen() {
    const t = useMessages();
    const night = useColorScheme() === "dark";
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [plate, setPlate] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!EMAIL_RE.test(email.trim())) {
            Alert.alert(t.common.error, t.register.invalidEmail);
            return;
        }
        if (!password || password !== confirm) {
            Alert.alert(t.common.error, t.register.passwordMismatch);
            return;
        }
        if (!plate.trim()) {
            Alert.alert(t.common.error, t.register.plateRequired);
            return;
        }

        setLoading(true);
        try {
            await login.register({email: email.trim(), password, license_plate: plate.trim()});
            Alert.alert(
                t.register.created,
                t.register.createdDetail,
                [{text: "OK", onPress: () => router.dismissTo("/login")}],
            );
        } catch (error: any) {
            Alert.alert(t.register.failed, formatApiErrors(error?.response?.data, t));
        } finally {
            setLoading(false);
        }
    };

    return (
        <FormScreen title={t.register.title} subtitle={t.register.subtitle}>
            <TextField
                label={t.common.email}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
                textContentType="username"
            />
            <TextField
                label={t.common.password}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
            />
            <TextField
                label={t.register.confirmPassword}
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
                autoCapitalize="none"
                textContentType="newPassword"
            />
            <TextField
                label={t.register.plate}
                value={plate}
                onChangeText={(text) => setPlate(text.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect={false}
            />

            {/* Son bus, tel que les passagers le verront : la plaque s'écrit en direct */}
            <View style={styles.bus} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <BusFront lineName="wy@" plate={plate.trim() || "??-???-??"} night={night}/>
            </View>

            <View style={styles.actions}>
                <Button label={t.register.submit} onPress={handleRegister} loading={loading}/>
                <Button variant="text" label={t.register.login} onPress={() => router.dismissTo("/login")}/>
            </View>
        </FormScreen>
    );
}

const styles = StyleSheet.create({
    bus: {height: BUS_HEIGHT, alignItems: "center"},
    actions: {gap: 8},
});
