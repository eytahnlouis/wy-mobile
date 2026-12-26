import {type ComponentProps, useEffect, useState} from "react";
import {Alert, Animated, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {usePathname, useRouter} from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import {login} from "../api/authService";
import {BURGER_RIGHT, BURGER_TOP, HamburgerButton} from "./MenuControls";
import {useMessages} from "../i18n";
import {easeOut, motion, useReduceMotion} from "../theme/motion";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

type MainMenuProps = {
    visible: boolean;
    onClose: () => void;
};

/**
 * Maquette p.5 — menu par-dessus la carte : Mon compte, Nous contacter.
 * Hors maquette : "Paramètres" (autorisations, suppression du compte) pour tous,
 * et "Se déconnecter" pour un conducteur connecté.
 * Le panneau s'ouvre au centre de l'écran, dans le style de la carte des bus.
 */
export function MainMenu({visible, onClose}: MainMenuProps) {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const router = useRouter();
    const pathname = usePathname();
    // Dans un Modal iOS, SafeAreaView ne reçoit pas les marges de l'écran : on les applique à la main,
    // pour que le bouton fermer tombe exactement sur le bouton menu de l'écran en dessous.
    const insets = useSafeAreaInsets();
    const [isLoggedIn, setIsLoggedIn] = useState(false);

    // Le Modal reste monté le temps de l'animation de fermeture
    const reduceMotion = useReduceMotion();
    const [mounted, setMounted] = useState(visible);
    const [progress] = useState(() => new Animated.Value(0));
    if (visible && !mounted) setMounted(true);

    useEffect(() => {
        const animation = Animated.timing(progress, {
            toValue: visible ? 1 : 0,
            duration: visible ? motion.base : motion.fast,
            easing: easeOut,
            useNativeDriver: true,
        });
        animation.start(({finished}) => {
            if (finished && !visible) setMounted(false);
        });
        return () => animation.stop();
    }, [progress, visible]);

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
            t.menu.logout,
            pathname === "/driver"
                ? t.menu.logoutConfirmDriving
                : t.menu.logoutConfirm,
            [
                {text: t.common.cancel, style: "cancel"},
                {
                    text: t.menu.logout,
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

    const items: { icon: ComponentProps<typeof Feather>["name"]; label: string; onPress: () => void }[] = [
        {icon: "user", label: t.menu.account, onPress: openAccount},
        {icon: "message-circle", label: t.common.contactUs, onPress: () => go("/support")},
        {icon: "settings", label: t.menu.settings, onPress: () => go("/settings")},
    ];
    if (isLoggedIn) items.push({icon: "log-out", label: t.menu.logout, onPress: logout});

    const burgerTop = insets.top + BURGER_TOP;

    return (
        <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
            {/* Toucher à côté referme ; les lecteurs d'écran ont le bouton fermer */}
            <Animated.View style={[styles.veil, {opacity: progress}]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false}/>
            </Animated.View>
            <View style={styles.center} pointerEvents={visible ? "box-none" : "none"}>
                <Animated.View
                    style={[
                        styles.panel,
                        {
                            opacity: progress,
                            transform: [{
                                scale: progress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [reduceMotion ? 1 : 0.92, 1],
                                }),
                            }],
                        },
                    ]}
                >
                    {items.map(({icon, label, onPress}, i) => (
                        <TouchableOpacity
                            key={icon}
                            style={[styles.item, i > 0 && styles.separator]}
                            onPress={onPress}
                            accessibilityRole="button"
                        >
                            <Feather name={icon} size={22} color={c.accent}/>
                            <Text style={styles.itemText}>{label}</Text>
                        </TouchableOpacity>
                    ))}
                </Animated.View>
            </View>
            <HamburgerButton open={visible} onPress={onClose} style={{...styles.burger, top: burgerTop}}/>
        </Modal>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    veil: {...StyleSheet.absoluteFillObject, backgroundColor: c.veil},
    burger: {position: "absolute", right: BURGER_RIGHT},
    center: {flex: 1, alignItems: "center", justifyContent: "center"},
    panel: {
        width: "80%",
        maxWidth: 340,
        paddingHorizontal: 20,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: c.cardBorder,
        backgroundColor: c.card,
        shadowColor: wy.black,
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: {width: 0, height: 4},
        elevation: 6,
    },
    item: {minHeight: 58, flexDirection: "row", alignItems: "center", gap: 16},
    separator: {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.separator},
    itemText: {fontSize: 17, color: c.cardText, fontFamily: "MPLUS1p-Bold"},
});
