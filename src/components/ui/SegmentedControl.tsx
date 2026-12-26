import {useEffect, useState} from "react";
import {Animated, Pressable, StyleSheet, Text, View} from "react-native";
import {spring, useReduceMotion} from "@/src/theme/motion";
import {type Theme, useThemedStyles} from "@/src/theme/useTheme";
import {wy} from "@/src/theme/wy";

type SegmentedControlProps<T extends string> = {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
};

const PADDING = 4;

/** Choix unique parmi quelques options : la pastille verte glisse jusqu'à l'option touchée. */
export function SegmentedControl<T extends string>({label, options, value, onChange}: SegmentedControlProps<T>) {
    const {styles} = useThemedStyles(createStyles);
    const reduceMotion = useReduceMotion();
    const index = options.findIndex((option) => option.value === value);
    const [position] = useState(() => new Animated.Value(index));
    const [width, setWidth] = useState(0);
    const optionWidth = (width - PADDING * 2) / options.length;

    useEffect(() => {
        if (reduceMotion) {
            position.setValue(index);
            return;
        }
        Animated.spring(position, {...spring, toValue: index}).start();
    }, [position, index, reduceMotion]);

    return (
        <View
            style={styles.container}
            onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
            accessibilityRole="radiogroup"
            accessibilityLabel={label}
        >
            {width > 0 && (
                <Animated.View
                    style={[
                        styles.thumb,
                        {width: optionWidth, transform: [{translateX: Animated.multiply(position, optionWidth)}]},
                    ]}
                />
            )}
            {options.map((option, i) => (
                <Pressable
                    key={option.value}
                    style={styles.option}
                    onPress={() => onChange(option.value)}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{checked: i === index}}
                >
                    <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>{option.label}</Text>
                    {/* Le même texte en blanc, révélé au passage de la pastille */}
                    <Animated.View
                        pointerEvents="none"
                        style={[
                            styles.option,
                            styles.checked,
                            {
                                opacity: position.interpolate({
                                    inputRange: [i - 1, i, i + 1],
                                    outputRange: [0, 1, 0],
                                    extrapolate: "clamp",
                                }),
                            },
                        ]}
                    >
                        <Text style={[styles.label, styles.labelChecked]} numberOfLines={1} adjustsFontSizeToFit>
                            {option.label}
                        </Text>
                    </Animated.View>
                </Pressable>
            ))}
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    container: {
        flexDirection: "row",
        padding: PADDING,
        borderRadius: 28,
        backgroundColor: c.fieldFill,
    },
    thumb: {
        position: "absolute",
        top: PADDING,
        bottom: PADDING,
        left: PADDING,
        borderRadius: 24,
        backgroundColor: c.brand,
    },
    option: {
        flex: 1,
        height: 48,
        paddingHorizontal: 6,
        alignItems: "center",
        justifyContent: "center",
    },
    checked: StyleSheet.absoluteFillObject,
    label: {fontSize: 14, fontWeight: "700", color: c.cardText},
    labelChecked: {color: wy.white},
});
