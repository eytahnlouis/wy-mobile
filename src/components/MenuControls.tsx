import {useEffect, useState} from "react";
import {AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, ViewStyle} from "react-native";
import {useMessages} from "../i18n";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

export const BURGER_SIZE = 52;
/** Position commune à l'accueil, à l'écran conducteur et au menu ouvert (sous la barre de statut). */
export const BURGER_TOP = 12;
export const BURGER_RIGHT = 20;

type HamburgerProps = {
    onPress: () => void;
    open?: boolean;
    style?: ViewStyle;
};

/** Bouton menu flottant, dans le style de la carte des bus. Ouvert, ses barres se croisent. */
export function HamburgerButton({onPress, open = false, style}: HamburgerProps) {
    const {styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const [cross] = useState(() => new Animated.Value(0));

    useEffect(() => {
        let cancelled = false;
        const toValue = open ? 1 : 0;
        AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
            if (cancelled) return;
            Animated.timing(cross, {
                toValue,
                duration: reduceMotion ? 0 : 220,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }).start();
        });
        return () => {
            cancelled = true;
        };
    }, [cross, open]);

    const to = (end: number) => cross.interpolate({inputRange: [0, 1], outputRange: [0, end]});
    const rotate = (end: string) => cross.interpolate({inputRange: [0, 1], outputRange: ["0deg", end]});

    return (
        <Pressable
            onPress={onPress}
            style={({pressed}) => [styles.button, pressed && styles.pressed, style]}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={open ? t.menu.close : t.menu.open}
        >
            <Animated.View style={[styles.line, {transform: [{translateY: to(LINE_STEP)}, {rotate: rotate("45deg")}]}]}/>
            <Animated.View
                style={[styles.line, {opacity: cross.interpolate({inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: "clamp"})}]}
            />
            <Animated.View style={[styles.line, {transform: [{translateY: to(-LINE_STEP)}, {rotate: rotate("-45deg")}]}]}/>
        </Pressable>
    );
}

const LINE_HEIGHT = 2.5;
const LINE_GAP = 4.5;
const LINE_STEP = LINE_HEIGHT + LINE_GAP;

const createStyles = (c: Theme) => StyleSheet.create({
    button: {
        width: BURGER_SIZE,
        height: BURGER_SIZE,
        borderRadius: BURGER_SIZE / 2,
        borderWidth: 1,
        borderColor: c.cardBorder,
        backgroundColor: c.card,
        alignItems: "center",
        justifyContent: "center",
        gap: LINE_GAP,
        shadowColor: wy.black,
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: {width: 0, height: 4},
        elevation: 6,
    },
    pressed: {transform: [{scale: 0.94}]},
    line: {width: 21, height: LINE_HEIGHT, borderRadius: LINE_HEIGHT / 2, backgroundColor: c.accent},
});
