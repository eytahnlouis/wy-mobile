import {useState} from "react";
import {Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle} from "react-native";
import {spring, useReduceMotion} from "@/src/theme/motion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, "style"> & {
    style?: StyleProp<ViewStyle>;
    /** Taille sous le doigt : plus l'élément est large, plus elle reste proche de 1. */
    pressedScale?: number;
};

/** Zone tactile qui s'enfonce sous le doigt, puis revient avec un ressort. */
export function PressableScale({style, pressedScale = 0.97, onPressIn, onPressOut, ...props}: PressableScaleProps) {
    const reduceMotion = useReduceMotion();
    const [press] = useState(() => new Animated.Value(0));
    const to = (toValue: number) => {
        if (reduceMotion) press.setValue(toValue);
        else Animated.spring(press, {...spring, toValue}).start();
    };

    return (
        <AnimatedPressable
            {...props}
            onPressIn={(e) => {
                to(1);
                onPressIn?.(e);
            }}
            onPressOut={(e) => {
                to(0);
                onPressOut?.(e);
            }}
            style={[
                style,
                {transform: [{scale: press.interpolate({inputRange: [0, 1], outputRange: [1, pressedScale]})}]},
            ]}
        />
    );
}
