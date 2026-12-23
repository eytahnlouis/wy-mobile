import {StyleSheet, Text, View} from "react-native";
import {type Theme, useThemedStyles} from "../../theme/useTheme";

/** Emplacement publicitaire, volontairement neutre pour ne pas se confondre avec les horaires. */
export function AdBanner() {
    const {styles} = useThemedStyles(createStyles);
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Publicité</Text>
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    container: {
        backgroundColor: c.adSlot,
        borderRadius: 12,
        height: 50,
        alignItems: "center",
        justifyContent: "center",
    },
    text: {
        fontSize: 12,
        color: c.cardMuted,
    },
});
