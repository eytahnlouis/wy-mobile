import React, {useState} from "react";
import {StyleSheet, TextInput, TextInputProps, View, ViewStyle} from "react-native";
import {wy} from "@/src/theme/wy";

type PillInputProps = TextInputProps & {
    containerStyle?: ViewStyle;
};

/**
 * Champ "pilule" de la maquette : fond gris, ombre noire pleine décalée en bas à droite.
 * Au focus, l'ombre laisse place à une bordure noire (cf. "Mot de passe" sur l'écran d'inscription).
 * L'ombre est une vraie View derrière le champ pour un rendu identique iOS / Android.
 */
export function PillInput({containerStyle, onFocus, onBlur, style, ...props}: PillInputProps) {
    const [focused, setFocused] = useState(false);

    return (
        <View style={[styles.wrapper, containerStyle]}>
            {!focused && <View style={styles.shadow}/>}
            <TextInput
                placeholderTextColor={wy.placeholder}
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

const styles = StyleSheet.create({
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
        backgroundColor: wy.black,
    },
    input: {
        height: HEIGHT,
        borderRadius: HEIGHT / 2,
        backgroundColor: wy.pillGrey,
        paddingHorizontal: 22,
        fontSize: 15,
        fontWeight: "700",
        color: "#3A3535",
        borderWidth: 2,
        borderColor: "transparent",
    },
    inputFocused: {
        borderColor: wy.black,
    },
});
