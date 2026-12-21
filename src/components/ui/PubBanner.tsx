import React from "react";
import {StyleSheet, Text, View, ViewStyle} from "react-native";
import {wy} from "@/src/theme/wy";

type PubBannerProps = {
    /** "grey" sur les écrans carte, "gradient" sur les écrans verts. */
    variant?: "grey" | "gradient";
    style?: ViewStyle;
};

const SLICES = 24;

function mix(from: string, to: string, t: number) {
    const a = parseInt(from.slice(1), 16);
    const b = parseInt(to.slice(1), 16);
    const channel = (shift: number) =>
        Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * t);
    return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

/**
 * Bandeau publicitaire "PUB" en bas d'écran.
 * Le dégradé est fait de fines bandes : pas de module natif à ajouter (expo-linear-gradient).
 */
export function PubBanner({variant = "grey", style}: PubBannerProps) {
    return (
        <View style={[styles.banner, variant === "grey" && styles.grey, style]}>
            {variant === "gradient" && (
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <View style={styles.slices}>
                        {Array.from({length: SLICES}, (_, i) => (
                            <View
                                key={i}
                                style={{flex: 1, backgroundColor: mix(wy.gradientFrom, wy.gradientTo, i / (SLICES - 1))}}
                            />
                        ))}
                    </View>
                </View>
            )}
            <Text style={styles.text}>PUB</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    banner: {
        height: 84,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    grey: {
        height: 50,
        backgroundColor: wy.pillGrey,
    },
    slices: {
        flex: 1,
        flexDirection: "row",
    },
    text: {
        color: wy.white,
        fontSize: 30,
        fontWeight: "800",
    },
});
