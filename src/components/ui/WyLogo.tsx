import {StyleSheet, Text} from "react-native";
import {type Theme, useThemedStyles} from "@/src/theme/useTheme";

export function WyLogo() {
    const {styles} = useThemedStyles(createStyles);
    return <Text style={styles.logo}>wy@</Text>;
}

const createStyles = (c: Theme) => StyleSheet.create({
    logo: {color: c.accent, fontSize: 28, fontWeight: "800", letterSpacing: -0.5},
});
