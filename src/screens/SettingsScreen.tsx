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
import {WyLogo} from "../components/ui/WyLogo";
import {wy} from "../theme/wy";

type LocationAccess = "loading" | "granted" | "denied" | "undetermined";

const LOCATION_LABEL: Record<LocationAccess, string> = {
    loading: "…",
    granted: "Autorisée",
    denied: "Refusée",
    undetermined: "Non demandée",
};

/**
 * Paramètres : autorisations de l'app et, pour un conducteur connecté, suppression du compte.
 * L'état des autorisations est relu au retour dans l'app, car il se change dans les Réglages du téléphone.
 */
export default function SettingsScreen() {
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
            Alert.alert("Compte supprimé", "Votre compte et vos données de trajet ont été supprimés.");
            backToHome();
        } catch (error) {
            const response = isAxiosError(error) ? error.response : undefined;
            const status = response?.status;
            if (status === 400) {
                Alert.alert("Mot de passe incorrect", "Votre compte n'a pas été supprimé.");
            } else if (status === 401) {
                await login.logout();
                Alert.alert("Session expirée", "Reconnectez-vous pour supprimer votre compte.");
                router.replace("/login");
            } else if (status === 403) {
                Alert.alert("Suppression impossible", response?.data?.detail ?? "Ce compte ne peut pas être supprimé ici.");
            } else {
                Alert.alert("Erreur", "Impossible de joindre le serveur. Votre compte n'a pas été supprimé.");
            }
        } finally {
            setDeleting(false);
            setPassword("");
        }
    };

    const confirmDelete = () => {
        if (!password) {
            Alert.alert("Mot de passe requis", "Saisissez votre mot de passe pour confirmer.");
            return;
        }
        Alert.alert(
            "Supprimer définitivement ?",
            "Votre compte et votre historique de trajets seront effacés. Cette action est irréversible.",
            [
                {text: "Annuler", style: "cancel"},
                {text: "Supprimer", style: "destructive", onPress: deleteAccount},
            ],
        );
    };

    const locationAction = location === "undetermined" && canAskLocation ? "Autoriser" : "Réglages";

    return (
        <View style={styles.screen}>
            <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
                <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                        <TouchableOpacity onPress={() => router.back()} accessibilityLabel="Retour">
                            <WyLogo style={styles.logo}/>
                        </TouchableOpacity>
                        <Text style={styles.title}>Paramètres</Text>

                        <Text style={styles.sectionTitle}>Autorisations</Text>
                        <TouchableOpacity
                            style={styles.row}
                            onPress={handleLocation}
                            disabled={location === "loading"}
                            accessibilityLabel={`Localisation : ${LOCATION_LABEL[location]}. ${locationAction}`}
                        >
                            <Feather name="map-pin" size={22} color={wy.black}/>
                            <View style={styles.rowText}>
                                <Text style={styles.rowLabel}>Localisation</Text>
                                <Text style={[styles.rowStatus, location === "denied" && styles.statusDenied]}>
                                    {LOCATION_LABEL[location]}
                                </Text>
                            </View>
                            <Text style={styles.rowAction}>{locationAction}</Text>
                        </TouchableOpacity>
                        <Text style={styles.help}>
                            Sert à afficher les bus autour de vous et, pour les conducteurs, à partager la position
                            du bus pendant un trajet.
                        </Text>

                        {isLoggedIn && (
                            <>
                                <Text style={styles.sectionTitle}>Compte</Text>
                                {!deleteOpen ? (
                                    <TouchableOpacity style={styles.row} onPress={() => setDeleteOpen(true)}>
                                        <Feather name="trash-2" size={22} color={wy.red}/>
                                        <Text style={[styles.rowLabel, styles.danger]}>Supprimer mon compte</Text>
                                    </TouchableOpacity>
                                ) : (
                                    <View style={styles.deleteBox}>
                                        <Text style={styles.deleteText}>
                                            Votre compte et votre historique de trajets seront effacés. Vos messages
                                            au support sont conservés sans votre adresse mail.
                                        </Text>
                                        <PillInput
                                            containerStyle={styles.password}
                                            style={styles.passwordInput}
                                            placeholder="Mot de passe:"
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
                                                <Text style={styles.deleteButtonText}>Supprimer définitivement</Text>
                                            )}
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            onPress={() => {
                                                setDeleteOpen(false);
                                                setPassword("");
                                            }}
                                            disabled={deleting}
                                        >
                                            <Text style={styles.cancel}>Annuler</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </>
                        )}

                        <Text style={styles.version}>
                            wy@ version {Constants.expoConfig?.version ?? "—"}
                        </Text>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {flex: 1, backgroundColor: wy.green},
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
        backgroundColor: wy.pillGrey,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 22,
        gap: 14,
        marginBottom: 10,
    },
    rowText: {flex: 1},
    rowLabel: {fontSize: 17, fontWeight: "700", color: wy.black},
    rowStatus: {fontSize: 13, color: wy.placeholder, marginTop: 2},
    statusDenied: {color: wy.red, fontWeight: "700"},
    rowAction: {fontSize: 14, fontWeight: "800", color: wy.green},
    help: {
        width: "80%",
        alignSelf: "center",
        marginBottom: 24,
        color: wy.white,
        fontSize: 13,
        lineHeight: 18,
    },
    danger: {color: wy.red},
    deleteBox: {
        width: "85%",
        alignSelf: "center",
        borderRadius: 20,
        backgroundColor: wy.pillGrey,
        padding: 20,
        gap: 18,
        marginBottom: 24,
    },
    deleteText: {fontSize: 14, lineHeight: 20, color: wy.black},
    password: {width: "96%", alignSelf: "flex-start"},
    passwordInput: {backgroundColor: wy.white},
    deleteButton: {
        height: 52,
        borderRadius: 26,
        backgroundColor: wy.red,
        alignItems: "center",
        justifyContent: "center",
    },
    deleteButtonText: {fontSize: 17, fontWeight: "800", color: wy.white},
    cancel: {textAlign: "center", fontSize: 15, fontWeight: "700", color: wy.black},
    disabled: {opacity: 0.6},
    version: {marginTop: 24, textAlign: "center", color: wy.white, opacity: 0.7, fontSize: 12},
});
