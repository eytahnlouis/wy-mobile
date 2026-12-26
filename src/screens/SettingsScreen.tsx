import React, {useCallback, useEffect, useState} from "react";
import {Alert, AppState, Linking, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {useRouter} from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import Constants from "expo-constants";
import * as Location from "expo-location";
import {isAxiosError} from "axios";
import {login} from "../api/authService";
import {Appear} from "../components/ui/Appear";
import {Button} from "../components/ui/Button";
import {FormScreen} from "../components/ui/FormScreen";
import {TextField} from "../components/ui/TextField";
import {SegmentedControl} from "../components/ui/SegmentedControl";
import {useRegion} from "../config/region";
import {type LanguagePreference, setLanguagePreference, useLanguagePreference, useMessages} from "../i18n";
import {getThemePreference, setThemePreference} from "../theme/themePreference";
import {type Theme, useThemedStyles} from "../theme/useTheme";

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
    const region = useRegion();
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
        <FormScreen title={t.settings.title}>
            <View>
                <Text style={styles.sectionTitle}>{t.region.label}</Text>
                <TouchableOpacity
                    style={styles.row}
                    onPress={() => router.push("/region")}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.region.label} : ${region}. ${t.region.change}`}
                >
                    <Feather name="map" size={22} color={c.accent}/>
                    <Text style={[styles.rowLabel, styles.rowText]} numberOfLines={1}>{region}</Text>
                    <Text style={styles.rowAction}>{t.region.change}</Text>
                </TouchableOpacity>
            </View>

            <View>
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
            </View>

            <View>
                <Text style={styles.sectionTitle}>{t.settings.language}</Text>
                <SegmentedControl
                    label={t.settings.language}
                    options={[{value: "auto", label: t.settings.auto}, ...LANGUAGES]}
                    value={language}
                    onChange={setLanguagePreference}
                />
            </View>

            <View>
                <Text style={styles.sectionTitle}>{t.settings.permissions}</Text>
                <TouchableOpacity
                    style={styles.row}
                    onPress={handleLocation}
                    disabled={location === "loading"}
                    accessibilityRole="button"
                    accessibilityLabel={t.settings.locationLabel(t.settings.locationStatus[location], locationAction)}
                >
                    <Feather name="map-pin" size={22} color={c.accent}/>
                    <View style={styles.rowText}>
                        <Text style={styles.rowLabel}>{t.settings.location}</Text>
                        <Text style={[styles.rowStatus, location === "denied" && styles.danger]}>
                            {t.settings.locationStatus[location]}
                        </Text>
                    </View>
                    <Text style={styles.rowAction}>{locationAction}</Text>
                </TouchableOpacity>
                <Text style={styles.help}>{t.settings.locationHelp}</Text>
            </View>

            {isLoggedIn && (
                <View>
                    <Text style={styles.sectionTitle}>{t.settings.account}</Text>
                    {!deleteOpen ? (
                        <TouchableOpacity
                            style={styles.row}
                            onPress={() => setDeleteOpen(true)}
                            accessibilityRole="button"
                        >
                            <Feather name="trash-2" size={22} color={c.alertText}/>
                            <Text style={[styles.rowLabel, styles.danger]}>{t.settings.deleteAccount}</Text>
                        </TouchableOpacity>
                    ) : (
                        <Appear style={styles.deleteBox}>
                            <Text style={styles.deleteText}>{t.settings.deleteWarning}</Text>
                            <TextField
                                label={t.common.password}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                                autoCapitalize="none"
                                autoComplete="current-password"
                                textContentType="password"
                            />
                            <Button
                                variant="danger"
                                label={t.settings.deleteForever}
                                onPress={confirmDelete}
                                loading={deleting}
                            />
                            <Button
                                variant="text"
                                label={t.common.cancel}
                                onPress={() => {
                                    setDeleteOpen(false);
                                    setPassword("");
                                }}
                                disabled={deleting}
                            />
                        </Appear>
                    )}
                </View>
            )}

            <Text style={styles.version}>{t.settings.version(Constants.expoConfig?.version ?? "—")}</Text>
        </FormScreen>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    sectionTitle: {marginBottom: 8, fontSize: 18, color: c.cardText, fontFamily: "MPLUS1p-Bold"},
    row: {
        minHeight: 60,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: c.separator,
    },
    rowText: {flex: 1},
    rowLabel: {fontSize: 16, fontWeight: "600", color: c.cardText},
    rowStatus: {marginTop: 2, fontSize: 14, color: c.cardMuted},
    rowAction: {fontSize: 15, fontWeight: "700", color: c.accent},
    help: {marginTop: 10, fontSize: 14, lineHeight: 20, color: c.cardMuted},
    danger: {color: c.alertText},
    deleteBox: {gap: 16},
    deleteText: {fontSize: 15, lineHeight: 21, color: c.cardText},
    version: {textAlign: "center", fontSize: 13, color: c.cardMuted},
});
