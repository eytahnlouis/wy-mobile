import {useEffect, useState} from "react";
import {Animated, StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import {useMessages} from "@/src/i18n";
import {easeOut, motion} from "@/src/theme/motion";
import {type Theme, useThemedStyles} from "@/src/theme/useTheme";

type TextFieldProps = Omit<TextInputProps, "placeholder"> & { label: string };

/** Champ avec son nom au-dessus, toujours visible, et un œil pour relire un mot de passe. */
export function TextField({label, secureTextEntry, multiline, onFocus, onBlur, style, ...props}: TextFieldProps) {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const [focused, setFocused] = useState(false);
    const [revealed, setRevealed] = useState(false);
    const [focus] = useState(() => new Animated.Value(0));

    useEffect(() => {
        Animated.timing(focus, {
            toValue: focused ? 1 : 0,
            duration: motion.fast,
            easing: easeOut,
            useNativeDriver: true,
        }).start();
    }, [focus, focused]);

    return (
        <View>
            <Text style={styles.label}>{label}</Text>
            <View style={styles.box}>
                <Animated.View pointerEvents="none" style={[styles.focusRing, {opacity: focus}]}/>
                <TextInput
                    {...props}
                    style={[styles.input, multiline && styles.multiline, style]}
                    multiline={multiline}
                    textAlignVertical={multiline ? "top" : "center"}
                    secureTextEntry={secureTextEntry && !revealed}
                    accessibilityLabel={label}
                    onFocus={(e) => {
                        setFocused(true);
                        onFocus?.(e);
                    }}
                    onBlur={(e) => {
                        setFocused(false);
                        onBlur?.(e);
                    }}
                />
                {secureTextEntry && (
                    <TouchableOpacity
                        style={styles.eye}
                        onPress={() => setRevealed(!revealed)}
                        accessibilityRole="button"
                        accessibilityLabel={revealed ? t.common.hidePassword : t.common.showPassword}
                    >
                        <Feather name={revealed ? "eye-off" : "eye"} size={20} color={c.cardMuted}/>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    label: {marginBottom: 6, fontSize: 14, fontWeight: "600", color: c.cardText},
    box: {flexDirection: "row", borderWidth: 2, borderColor: c.fieldBorder, borderRadius: 14},
    // Posé exactement sur la bordure : elle change de couleur en fondu, sans déplacer le texte
    focusRing: {
        position: "absolute",
        top: -2,
        right: -2,
        bottom: -2,
        left: -2,
        borderWidth: 2,
        borderColor: c.accent,
        borderRadius: 14,
    },
    input: {flex: 1, minHeight: 50, paddingHorizontal: 14, fontSize: 16, color: c.cardText},
    multiline: {minHeight: 160, paddingTop: 12, paddingBottom: 12},
    eye: {width: 48, alignItems: "center", justifyContent: "center"},
});
