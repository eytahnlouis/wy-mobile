import React, {useCallback, useEffect, useState} from "react";
import {
    ActivityIndicator,
    Alert,
    AppState,
    KeyboardAvoidingView,
    Linking,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {useRouter} from "expo-router";
import {Feather} from "@expo/vector-icons";
import Constants from "expo-constants";
import * as Location from "expo-location";
import {isAxiosError} from "axios";
import {login} from "../api/authService";
import {PillInput} from "../components/ui/PillInput";
import {SegmentedControl} from "../components/ui/SegmentedControl";
import {WyLogo} from "../components/ui/WyLogo";
import {type LanguagePreference, setLanguagePreference, useLanguagePreference, useMessages} from "../i18n";
import {getThemePreference, setThemePreference} from "../theme/themePreference";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

type LocationAccess = "loading" | "granted" | "denied" | "undetermined";

// Chaque langue est écrite dans sa langue, pour être reconnue par qui la cherche
const LANGUAGES: { value: LanguagePreference; label: string }[] = [
    {value: "fr", label: "Français"},
    {value: "en", label: "English"},
];

/**
 * Paramètres : apparence, langue, autorisations de l'app et, pour un conducteur connecté, suppression du compte.
 * L'état des autorisations est relu au retour dans l'app, car il se change dans les Réglages du téléphone.
 */
export default function SettingsScreen() {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const language = useLanguagePreference();
    const [appearance, setAppearance] = useState(getThemePreference);
    const router = useRouter();
    const [location, setLocation] = useState<LocationAccess>("loading");
    const [canAskLocation, setCanAskLocation] = useState(true);
    const [isLoggedIn, setIsLoggedIn] = useState(false);

    const [deleteOpen, setDeleteOpen] = useState(false);
    const [password, setPassword] = useState("");
    const [deleting, setDeleting] = useState(false);

    const refreshPermissions = useCallback(async () => {
        const permission = await Location.getForegroundPermissionsAsync();
        setLocation(permission.status as LocationAccess);
        setCanAskLocation(permission.canAskAgain);
    }, []);

    useEffect(() => {
        refreshPermissions();
        login.isLoggedIn().then(setIsLoggedIn);
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") refreshPermissions();
        });
        return () => subscription.remove();
    }, [refreshPermissions]);

    const handleLocation = async () => {
        // Le système ne montre sa demande qu'une fois : ensuite, seuls les Réglages permettent de changer d'avis.
        if (location === "undetermined" && canAskLocation) {
            await Location.requestForegroundPermissionsAsync();
            await refreshPermissions();
        } else {
            await Linking.openSettings();
        }
    };

    const backToHome = () => {
        if (router.canDismiss()) router.dismissAll();
        else router.replace("/(tabs)");
    };

    const deleteAccount = async () => {
        setDeleting(true);
        try {
            await login.deleteAccount(password);
            await login.logout();
            Alert.alert(t.settings.deleted, t.settings.deletedDetail);
            backToHome();
        } catch (error) {
            const response = isAxiosError(error) ? error.response : undefined;
            const status = response?.status;
            if (status === 400) {
                Alert.alert(t.settings.wrongPassword, t.settings.wrongPasswordDetail);
            } else if (status === 401) {
                await login.logout();
                Alert.alert(t.settings.sessionExpired, t.settings.sessionExpiredDetail);
                router.replace("/login");
            } else if (status === 403) {
                Alert.alert(t.settings.deleteForbidden, response?.data?.detail ?? t.settings.deleteForbiddenDetail);
            } else {
                Alert.alert(t.common.error, t.settings.deleteOffline);
            }
        } finally {
            setDeleting(false);
            setPassword("");
        }
    };

    const confirmDelete = () => {
        if (!password) {
            Alert.alert(t.settings.passwordRequired, t.settings.passwordRequiredDetail);
            return;
        }
        Alert.alert(
            t.settings.deleteConfirm,
            t.settings.deleteConfirmDetail,
            [
                {text: t.common.cancel, style: "cancel"},
                {text: t.settings.delete, style: "destructive", onPress: deleteAccount},
            ],
        );
    };

    const locationAction = location === "undetermined" && canAskLocation ? t.settings.allow : t.settings.openSettings;

    return (
        <View style={styles.screen}>
            <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
                <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                        <TouchableOpacity onPress={() => router.back()} accessibilityLabel={t.common.back}>
                            <WyLogo style={styles.logo}/>
                        </TouchableOpacity>
                        <Text style={styles.title}>{t.settings.title}</Text>

                        <Text style={styles.sectionTitle}>{t.settings.appearance}</Text>
                        <SegmentedControl
                            label={t.settings.appearance}
                            options={[
                                {value: "auto", label: t.settings.auto},
                                {value: "light", label: t.settings.light},
                                {value: "dark", label: t.settings.dark},
                            ]}
                            value={appearance}
                            onChange={(next) => {
                                setAppearance(next);
                                setThemePreference(next);
                            }}
                        />

                        <Text style={styles.sectionTitle}>{t.settings.language}</Text>
                        <SegmentedControl
                            label={t.settings.language}
                            options={[{value: "auto", label: t.settings.auto}, ...LANGUAGES]}
                            value={language}
                            onChange={setLanguagePreference}
                        />

                        <Text style={styles.sectionTitle}>{t.settings.permissions}</Text>
                        <TouchableOpacity
                            style={styles.row}
                            onPress={handleLocation}
                            disabled={location === "loading"}
                            accessibilityLabel={t.settings.locationLabel(t.settings.locationStatus[location], locationAction)}
                        >
                            <Feather name="map-pin" size={22} color={c.text}/>
                            <View style={styles.rowText}>
                                <Text style={styles.rowLabel}>{t.settings.location}</Text>
                                <Text style={[styles.rowStatus, location === "denied" && styles.statusDenied]}>
                                    {t.settings.locationStatus[location]}
                                </Text>
                            </View>
                            <Text style={styles.rowAction}>{locationAction}</Text>
                        </TouchableOpacity>
                        <Text style={styles.help}>
                            {t.settings.locationHelp}
                        </Text>

                        {isLoggedIn && (
                            <>
                                <Text style={styles.sectionTitle}>{t.settings.account}</Text>
                                {!deleteOpen ? (
                                    <TouchableOpacity style={styles.row} onPress={() => setDeleteOpen(true)}>
                                        <Feather name="trash-2" size={22} color={c.danger}/>
                                        <Text style={[styles.rowLabel, styles.danger]}>{t.settings.deleteAccount}</Text>
                                    </TouchableOpacity>
                                ) : (
                                    <View style={styles.deleteBox}>
                                        <Text style={styles.deleteText}>
                                            {t.settings.deleteWarning}
                                        </Text>
                                        <PillInput
                                            containerStyle={styles.password}
                                            style={styles.passwordInput}
                                            placeholder={t.common.password}
                                            value={password}
                                            onChangeText={setPassword}
                                            secureTextEntry
                                            autoCapitalize="none"
                                            autoComplete="current-password"
                                            textContentType="password"
                                        />
                                        <TouchableOpacity
                                            style={[styles.deleteButton, deleting && styles.disabled]}
                                            onPress={confirmDelete}
                                            disabled={deleting}
                                        >
                                            {deleting ? (
                                                <ActivityIndicator color={wy.white}/>
                                            ) : (
                                                <Text style={styles.deleteButtonText}>{t.settings.deleteForever}</Text>
                                            )}
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            onPress={() => {
                                                setDeleteOpen(false);
                                                setPassword("");
                                            }}
                                            disabled={deleting}
                                        >
                                            <Text style={styles.cancel}>{t.common.cancel}</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </>
                        )}

                        <Text style={styles.version}>
                            {t.settings.version(Constants.expoConfig?.version ?? "—")}
                        </Text>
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
        marginTop: 40,
        marginBottom: 36,
        textAlign: "center",
        color: wy.white,
        fontSize: 32,
        fontWeight: "800",
    },
    sectionTitle: {
        width: "85%",
        alignSelf: "center",
        marginTop: 12,
        marginBottom: 10,
        color: wy.white,
        fontSize: 14,
        fontWeight: "800",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    row: {
        width: "85%",
        alignSelf: "center",
        minHeight: 60,
        borderRadius: 30,
        backgroundColor: c.surface,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 22,
        gap: 14,
        marginBottom: 10,
    },
    rowText: {flex: 1},
    rowLabel: {fontSize: 17, fontWeight: "700", color: c.text},
    rowStatus: {fontSize: 13, color: c.textMuted, marginTop: 2},
    statusDenied: {color: c.danger, fontWeight: "700"},
    rowAction: {fontSize: 14, fontWeight: "800", color: c.accent},
    help: {
        width: "80%",
        alignSelf: "center",
        marginBottom: 24,
        color: wy.white,
        fontSize: 13,
        lineHeight: 18,
    },
    danger: {color: c.danger},
    deleteBox: {
        width: "85%",
        alignSelf: "center",
        borderRadius: 20,
        backgroundColor: c.surface,
        padding: 20,
        gap: 18,
        marginBottom: 24,
    },
    deleteText: {fontSize: 14, lineHeight: 20, color: c.text},
    password: {width: "96%", alignSelf: "flex-start"},
    passwordInput: {backgroundColor: c.card},
    deleteButton: {
        height: 52,
        borderRadius: 26,
        backgroundColor: wy.red,
        alignItems: "center",
        justifyContent: "center",
    },
    deleteButtonText: {fontSize: 17, fontWeight: "800", color: wy.white},
    cancel: {textAlign: "center", fontSize: 15, fontWeight: "700", color: c.text},
    disabled: {opacity: 0.6},
    version: {marginTop: 24, textAlign: "center", color: wy.white, opacity: 0.7, fontSize: 12},
});
