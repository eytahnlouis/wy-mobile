import React, {useEffect, useState} from "react";
import {Alert, Modal, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {usePathname, useRouter} from "expo-router";
import {FontAwesome} from "@expo/vector-icons";
import {login} from "../api/authService";
import {HamburgerButton} from "./MenuControls";
import {wy} from "../theme/wy";

type MainMenuProps = {
    visible: boolean;
    onClose: () => void;
};

/**
 * Maquette p.5 — menu par-dessus la carte : Mon compte, Nous contacter, Enlever les pubs.
 * Hors maquette : "Paramètres" (autorisations, suppression du compte) pour tous,
 * et "Se déconnecter" pour un conducteur connecté.
 * La carte derrière est voilée (un vrai flou demanderait le module natif expo-blur).
 */
export function MainMenu({visible, onClose}: MainMenuProps) {
    const router = useRouter();
    const pathname = usePathname();
    // Dans un Modal iOS, SafeAreaView ne reçoit pas les marges de l'écran : on les applique à la main,
    // pour que le bouton fermer tombe exactement sur le bouton menu de l'écran en dessous.
    const insets = useSafeAreaInsets();
    const [isLoggedIn, setIsLoggedIn] = useState(false);

    // Relu à chaque ouverture : la connexion a pu changer depuis le dernier affichage
    useEffect(() => {
        if (visible) login.isLoggedIn().then(setIsLoggedIn);
    }, [visible]);

    const go = (path: "/driver" | "/login" | "/support" | "/settings") => {
        onClose();
        // Déjà sur cet écran (ex. "Mon compte" depuis l'écran conducteur) : ne pas en empiler un second,
        // qui lancerait un deuxième suivi GPS.
        if (pathname === path) return;
        router.push(path);
    };

    const openAccount = async () => {
        // Passagers : pas de compte. "Mon compte" mène à l'espace conducteur (ou à sa connexion).
        go((await login.isLoggedIn()) ? "/driver" : "/login");
    };

    const logout = () => {
        Alert.alert(
            "Se déconnecter",
            pathname === "/driver"
                ? "Le partage de votre position s'arrêtera. Voulez-vous vous déconnecter ?"
                : "Voulez-vous vous déconnecter ?",
            [
                {text: "Annuler", style: "cancel"},
                {
                    text: "Se déconnecter",
                    style: "destructive",
                    onPress: async () => {
                        await login.logout();
                        onClose();
                        // Retour à l'accueil en vidant la pile : l'écran conducteur est démonté,
                        // son suivi GPS s'arrête, et "retour" ne ramène pas à un écran réservé.
                        if (router.canDismiss()) router.dismissAll();
                        else router.replace("/(tabs)");
                    },
                },
            ],
        );
    };

    const removeAds = () => {
        Alert.alert("Enlever les pubs", "Bientôt disponible !");
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.veil}>
                <View style={[styles.safe, {paddingTop: insets.top, paddingBottom: insets.bottom}]}>
                    <HamburgerButton open onPress={onClose} style={{...styles.burger, top: insets.top + 40}}/>

                    <View style={styles.items}>
                        <TouchableOpacity style={styles.item} onPress={openAccount}>
                            <View style={[styles.icon, {backgroundColor: wy.accountIcon}]}>
                                <FontAwesome name="user" size={26} color={wy.white}/>
                            </View>
                            <Text style={styles.itemText}>Mon compte</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.item} onPress={() => go("/support")}>
                            <View style={[styles.icon, {backgroundColor: wy.contactIcon}]}>
                                <FontAwesome name="question" size={24} color={wy.white}/>
                            </View>
                            <Text style={styles.itemText}>Nous contacter</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.item} onPress={() => go("/settings")}>
                            <View style={[styles.icon, {backgroundColor: wy.settingsIcon}]}>
                                <FontAwesome name="cog" size={26} color={wy.white}/>
                            </View>
                            <Text style={styles.itemText}>Paramètres</Text>
                        </TouchableOpacity>

                        {isLoggedIn && (
                            <TouchableOpacity style={styles.item} onPress={logout}>
                                <View style={[styles.icon, {backgroundColor: wy.logoutIcon}]}>
                                    <FontAwesome name="sign-out" size={24} color={wy.white}/>
                                </View>
                                <Text style={styles.itemText}>Se déconnecter</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <TouchableOpacity style={styles.adsButton} onPress={removeAds}>
                        <Text style={styles.adsText}>Enlever les pubs</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    veil: {flex: 1, backgroundColor: "rgba(255, 255, 255, 0.45)"},
    safe: {flex: 1},
    burger: {position: "absolute", right: 26},
    items: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 34,
    },
    item: {
        width: "64%",
        height: 70,
        borderRadius: 35,
        backgroundColor: wy.menuPill,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        gap: 16,
    },
    icon: {
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: "center",
        justifyContent: "center",
    },
    itemText: {color: wy.white, fontSize: 22, fontWeight: "800"},
    adsButton: {
        alignSelf: "center",
        width: "64%",
        height: 56,
        marginBottom: 90,
        borderRadius: 8,
        backgroundColor: wy.yellow,
        alignItems: "center",
        justifyContent: "center",
    },
    adsText: {fontSize: 20, fontWeight: "800", color: wy.black},
});
