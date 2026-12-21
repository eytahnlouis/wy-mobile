import {StyleSheet, TouchableOpacity, View, ViewStyle} from "react-native";
import {wy} from "../theme/wy";

type HamburgerProps = {
    onPress: () => void;
    open?: boolean;
    style?: ViewStyle;
};

/** Bouton menu rond vert de la maquette (trois barres blanches). */
export function HamburgerButton({onPress, open = false, style}: HamburgerProps) {
    return (
        <TouchableOpacity
            onPress={onPress}
            style={[styles.button, style]}
            accessibilityRole="button"
            accessibilityLabel={open ? "Fermer le menu" : "Ouvrir le menu"}
        >
            <View style={styles.line}/>
            <View style={styles.line}/>
            <View style={styles.line}/>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: wy.burgerGreen,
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
