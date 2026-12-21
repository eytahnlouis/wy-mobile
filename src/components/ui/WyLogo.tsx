import React from "react";
import {StyleSheet, Text, TextStyle} from "react-native";
import {wy} from "@/src/theme/wy";

export function WyLogo({style}: { style?: TextStyle }) {
    return <Text style={[styles.logo, style]}>wy@</Text>;
}

const styles = StyleSheet.create({
    logo: {
        color: wy.white,
        fontSize: 40,
        fontWeight: "800",
        letterSpacing: -0.5,
    },
});
