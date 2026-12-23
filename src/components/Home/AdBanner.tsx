import {StyleSheet, Text, View} from "react-native";

/** Emplacement publicitaire, volontairement neutre pour ne pas se confondre avec les horaires. */
export function AdBanner() {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Publicité</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: "#F0F0F0",
        borderRadius: 12,
        height: 50,
        alignItems: "center",
        justifyContent: "center",
    },
    text: {
        fontSize: 12,
        color: "#5E5E5E",
    },
});
