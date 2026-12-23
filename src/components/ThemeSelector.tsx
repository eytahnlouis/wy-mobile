import {useState} from "react";
import {StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {getThemePreference, setThemePreference, type ThemePreference} from "../theme/themePreference";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {wy} from "../theme/wy";

const OPTIONS: { value: ThemePreference; label: string }[] = [
    {value: "auto", label: "Automatique"},
    {value: "light", label: "Clair"},
    {value: "dark", label: "Sombre"},
];

/** Choix de l'apparence : suivre le téléphone, ou forcer clair / sombre. */
export function ThemeSelector() {
    const {styles} = useThemedStyles(createStyles);
    const [selected, setSelected] = useState(getThemePreference);

    return (
        <View style={styles.container} accessibilityRole="radiogroup" accessibilityLabel="Apparence">
            {OPTIONS.map(({value, label}) => {
                const checked = value === selected;
                return (
                    <TouchableOpacity
                        key={value}
                        style={[styles.option, checked && styles.optionChecked]}
                        onPress={() => {
                            setSelected(value);
                            setThemePreference(value);
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{checked}}
                    >
                        <Text
                            style={[styles.label, checked && styles.labelChecked]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    container: {
        width: "85%",
        alignSelf: "center",
        flexDirection: "row",
        padding: 6,
        borderRadius: 30,
        backgroundColor: c.surface,
        marginBottom: 24,
    },
    option: {
        flex: 1,
        height: 48,
        paddingHorizontal: 6,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
    },
    optionChecked: {backgroundColor: wy.green},
    label: {fontSize: 14, fontWeight: "700", color: c.text},
    labelChecked: {color: wy.white},
});
