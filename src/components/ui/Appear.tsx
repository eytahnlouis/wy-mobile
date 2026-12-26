import {type ReactNode, useEffect, useState} from "react";
import {Animated, type StyleProp, type ViewStyle} from "react-native";
import {easeOut, motion, useReduceMotion} from "@/src/theme/motion";

type AppearProps = {
    children: ReactNode;
    /** Rang dans une liste : chaque ligne part juste après la précédente. */
    index?: number;
    /** Distance parcourue en points ; négative pour descendre. */
    distance?: number;
    style?: StyleProp<ViewStyle>;
};

const MAX_STAGGERED = 6;

/** Fait entrer son contenu en douceur à l'affichage. Changer sa `key` rejoue l'entrée. */
export function Appear({children, index = 0, distance = 10, style}: AppearProps) {
    const reduceMotion = useReduceMotion();
    const [progress] = useState(() => new Animated.Value(0));

    useEffect(() => {
        const enter = Animated.timing(progress, {
            toValue: 1,
            duration: motion.base,
            delay: Math.min(index, MAX_STAGGERED) * motion.stagger,
            easing: easeOut,
            useNativeDriver: true,
        });
        enter.start();
        return () => enter.stop();
    }, [progress]); // eslint-disable-line react-hooks/exhaustive-deps -- une seule entrée, même si le rang change

    const translateY = progress.interpolate({inputRange: [0, 1], outputRange: [reduceMotion ? 0 : distance, 0]});
    return <Animated.View style={[style, {opacity: progress, transform: [{translateY}]}]}>{children}</Animated.View>;
}
