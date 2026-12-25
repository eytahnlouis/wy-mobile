import React, {useEffect, useState} from "react";
import {Alert} from "react-native";
import {useRouter} from "expo-router";
import {login} from "../api/authService";
import {supportService} from "../api/supportService";
import {Button} from "../components/ui/Button";
import {FormScreen} from "../components/ui/FormScreen";
import {TextField} from "../components/ui/TextField";
import {getRegion} from "../config/region";
import {useMessages} from "../i18n";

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
                // Région choisie dans l'app, jamais déduite de la position : elle n'est pas collectée
                region: getRegion() ?? undefined,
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
        <FormScreen title={t.common.contactUs}>
            {!isLoggedIn && (
                <TextField
                    label={t.common.email}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    autoComplete="email"
                />
            )}
            <TextField label={t.support.messageLabel} value={message} onChangeText={setMessage} multiline/>
            <Button label={t.support.send} onPress={handleSend} loading={loading}/>
        </FormScreen>
    );
}
