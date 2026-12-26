import {ActivityIndicator, StyleSheet, Text} from "react-native";
import {type Theme, useThemedStyles} from "@/src/theme/useTheme";
import {wy} from "@/src/theme/wy";
import {PressableScale} from "./PressableScale";

type ButtonProps = {
    label: string;
    onPress: () => void;
    /** "text" : action secondaire, sans fond. */
    variant?: "primary" | "danger" | "text";
    loading?: boolean;
    disabled?: boolean;
};

export function Button({label, onPress, variant = "primary", loading = false, disabled = false}: ButtonProps) {
    const {styles} = useThemedStyles(createStyles);
    const inactive = loading || disabled;

    return (
        <PressableScale
            style={[styles.button, styles[variant], inactive && styles.inactive]}
            onPress={onPress}
            disabled={inactive}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{disabled: inactive, busy: loading}}
        >
            {loading ? (
                <ActivityIndicator color={wy.white}/>
            ) : (
                <Text style={[styles.label, variant === "text" && styles.labelText]}>{label}</Text>
            )}
        </PressableScale>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    button: {minHeight: 54, borderRadius: 27, paddingHorizontal: 20, alignItems: "center", justifyContent: "center"},
    primary: {backgroundColor: c.brand},
    danger: {backgroundColor: c.dangerFill},
    text: {minHeight: 48},
    inactive: {opacity: 0.6},
    label: {fontSize: 17, textAlign: "center", color: wy.white, fontFamily: "MPLUS1p-Bold"},
    labelText: {fontSize: 15, color: c.accent},
});
