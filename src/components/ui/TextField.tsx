import {useState} from "react";
import {StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import {useMessages} from "@/src/i18n";
import {type Theme, useThemedStyles} from "@/src/theme/useTheme";

type TextFieldProps = Omit<TextInputProps, "placeholder"> & { label: string };

/** Champ avec son nom au-dessus, toujours visible, et un œil pour relire un mot de passe. */
export function TextField({label, secureTextEntry, multiline, onFocus, onBlur, style, ...props}: TextFieldProps) {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const [focused, setFocused] = useState(false);
    const [revealed, setRevealed] = useState(false);

    return (
        <View>
            <Text style={styles.label}>{label}</Text>
            <View style={[styles.box, focused && styles.boxFocused]}>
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
    // Bordure de 2 dans les deux états, pour que le texte ne bouge pas au focus
    box: {flexDirection: "row", borderWidth: 2, borderColor: c.fieldBorder, borderRadius: 14},
    boxFocused: {borderColor: c.accent},
    input: {flex: 1, minHeight: 50, paddingHorizontal: 14, fontSize: 16, color: c.cardText},
    multiline: {minHeight: 160, paddingTop: 12, paddingBottom: 12},
    eye: {width: 48, alignItems: "center", justifyContent: "center"},
});
