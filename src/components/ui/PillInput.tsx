import React, {useState} from "react";
import {StyleSheet, TextInput, TextInputProps, View, ViewStyle} from "react-native";
import {type Theme, useThemedStyles} from "@/src/theme/useTheme";

type PillInputProps = TextInputProps & {
    containerStyle?: ViewStyle;
};

/**
 * Champ "pilule" de la maquette : fond gris, ombre noire pleine décalée en bas à droite.
 * Au focus, l'ombre laisse place à une bordure noire (cf. "Mot de passe" sur l'écran d'inscription).
 * L'ombre est une vraie View derrière le champ pour un rendu identique iOS / Android.
 */
export function PillInput({containerStyle, onFocus, onBlur, style, ...props}: PillInputProps) {
    const {c, styles} = useThemedStyles(createStyles);
    const [focused, setFocused] = useState(false);

    return (
        <View style={[styles.wrapper, containerStyle]}>
            {!focused && <View style={styles.shadow}/>}
            <TextInput
                placeholderTextColor={c.textMuted}
                {...props}
                style={[styles.input, focused && styles.inputFocused, style]}
                onFocus={(e) => {
                    setFocused(true);
                    onFocus?.(e);
                }}
                onBlur={(e) => {
                    setFocused(false);
                    onBlur?.(e);
                }}
            />
        </View>
    );
}

const HEIGHT = 50;

const createStyles = (c: Theme) => StyleSheet.create({
    wrapper: {
        width: "70%",
        height: HEIGHT,
        alignSelf: "center",
    },
    shadow: {
        ...StyleSheet.absoluteFillObject,
        top: 10,
        left: 8,
        right: -8,
        bottom: -10,
        borderRadius: HEIGHT / 2,
        backgroundColor: c.pillShadow,
    },
    input: {
        height: HEIGHT,
        borderRadius: HEIGHT / 2,
        backgroundColor: c.surface,
        paddingHorizontal: 22,
        fontSize: 15,
        fontWeight: "700",
        color: c.inputText,
        borderWidth: 2,
        borderColor: "transparent",
    },
    inputFocused: {
        borderColor: c.pillShadow,
    },
});
