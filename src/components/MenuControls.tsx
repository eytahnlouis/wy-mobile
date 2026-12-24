import {StyleSheet, TouchableOpacity, View, ViewStyle} from "react-native";
import {useMessages} from "../i18n";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

export const BURGER_SIZE = 72;

type HamburgerProps = {
    onPress: () => void;
    open?: boolean;
    style?: ViewStyle;
};

/** Bouton menu rond vert de la maquette (trois barres blanches). */
export function HamburgerButton({onPress, open = false, style}: HamburgerProps) {
    const {styles} = useThemedStyles(createStyles);
    const t = useMessages();
    return (
        <TouchableOpacity
            onPress={onPress}
            style={[styles.button, style]}
            accessibilityRole="button"
            accessibilityLabel={open ? t.menu.close : t.menu.open}
        >
            <View style={styles.line}/>
            <View style={styles.line}/>
            <View style={styles.line}/>
        </TouchableOpacity>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    button: {
        width: BURGER_SIZE,
        height: BURGER_SIZE,
        borderRadius: BURGER_SIZE / 2,
        backgroundColor: c.burger,
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
    },
    line: {
        width: 38,
        height: 6,
        borderRadius: 1,
        backgroundColor: wy.white,
    },
});
