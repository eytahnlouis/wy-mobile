import {StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {type Theme, useThemedStyles} from "@/src/theme/useTheme";
import {wy} from "@/src/theme/wy";

type SegmentedControlProps<T extends string> = {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
};

/** Choix unique parmi quelques options, dans une pilule. */
export function SegmentedControl<T extends string>({label, options, value, onChange}: SegmentedControlProps<T>) {
    const {styles} = useThemedStyles(createStyles);

    return (
        <View style={styles.container} accessibilityRole="radiogroup" accessibilityLabel={label}>
            {options.map((option) => {
                const checked = option.value === value;
                return (
                    <TouchableOpacity
                        key={option.value}
                        style={[styles.option, checked && styles.optionChecked]}
                        onPress={() => onChange(option.value)}
                        accessibilityRole="radio"
                        accessibilityState={{checked}}
                    >
                        <Text
                            style={[styles.label, checked && styles.labelChecked]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {option.label}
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
    optionChecked: {backgroundColor: c.brand},
    label: {fontSize: 14, fontWeight: "700", color: c.text},
    labelChecked: {color: wy.white},
});
