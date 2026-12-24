import React, {useState} from "react";
import {Alert, StyleSheet, View} from "react-native";
import {useRouter} from "expo-router";
import {login} from "../api/authService";
import {Button} from "../components/ui/Button";
import {FormScreen} from "../components/ui/FormScreen";
import {TextField} from "../components/ui/TextField";
import {useMessages} from "../i18n";

/** Maquette p.4 — Connexion (conducteurs uniquement : les passagers n'ont pas de compte). */
export default function LoginScreen() {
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
        <FormScreen title={t.login.title} subtitle={t.login.driversOnly}>
            <TextField
                label={t.common.email}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
                textContentType="username"
                returnKeyType="next"
            />
            <View>
                <TextField
                    label={t.common.password}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete="password"
                    textContentType="password"
                    returnKeyType="go"
                    onSubmitEditing={handleLogin}
                />
                <View style={styles.forgot}>
                    <Button variant="text" label={t.login.forgot} onPress={handleForgotPassword}/>
                </View>
            </View>
            <View style={styles.actions}>
                <Button label={t.login.submit} onPress={handleLogin} loading={loading}/>
                <Button variant="text" label={t.login.register} onPress={() => router.push("/register")}/>
            </View>
        </FormScreen>
    );
}

const styles = StyleSheet.create({
    forgot: {alignSelf: "flex-start", marginLeft: -20},
    actions: {gap: 8},
});
