import {StyleSheet, Text, View} from "react-native";
import type {Arrival} from "../../api/arrivalsService";
import {wy} from "../../theme/wy";
import {formatEta} from "../../utils/eta";

type BusRowProps = {
    arrival: Arrival;
    first?: boolean;
};

/** "Ligne 1" -> "1" : le badge n'a la place que pour le numéro. */
const shortLineName = (name: string) => name.replace(/^ligne\s+/i, "");

export function BusRow({arrival, first = false}: BusRowProps) {
    const {line_name, direction, plate, eta_seconds, full = false} = arrival;
    const eta = formatEta(eta_seconds);
    const label = [
        line_name,
        direction && `direction ${direction}`,
        eta_seconds < 60 ? "dans moins d'une minute" : `dans ${eta}`,
        full && "complet",
        `plaque ${plate}`,
    ]
        .filter(Boolean)
        .join(", ");

    return (
        <View style={[styles.row, !first && styles.separator]} accessible accessibilityLabel={label}>
            <View style={[styles.badge, full && styles.badgeFull]}>
                <Text style={styles.badgeText} numberOfLines={1}>
                    {shortLineName(line_name)}
                </Text>
            </View>
            <View style={styles.info}>
                <Text style={[styles.direction, full && styles.muted]} numberOfLines={1}>
                    {direction ?? line_name}
                </Text>
                <View style={styles.details}>
                    <Text style={styles.plate}>{plate}</Text>
                    {full && <Text style={styles.fullPill}>Complet</Text>}
                </View>
            </View>
            <Text style={[styles.eta, full && styles.muted]}>{eta}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 12,
    },
    separator: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: "#D9D9D9",
    },
    badge: {
        minWidth: 40,
        maxWidth: 116,
        height: 40,
        paddingHorizontal: 8,
        borderRadius: 10,
        backgroundColor: wy.green,
        alignItems: "center",
        justifyContent: "center",
    },
    badgeFull: {
        backgroundColor: "#6B6B6B",
    },
    badgeText: {
        color: wy.white,
        fontSize: 18,
        fontFamily: "MPLUS1p-Bold",
    },
    info: {
        flex: 1,
    },
    direction: {
        fontSize: 16,
        color: "#111111",
        fontFamily: "MPLUS1p-Bold",
    },
    details: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginTop: 2,
    },
    plate: {
        fontSize: 11,
        color: "#5E5E5E",
        fontFamily: "ZenDots-Regular",
    },
    fullPill: {
        fontSize: 11,
        fontWeight: "700",
        color: "#A3152A",
        backgroundColor: "#FDE7EA",
        borderRadius: 8,
        overflow: "hidden",
        paddingHorizontal: 8,
        paddingVertical: 2,
    },
    eta: {
        fontSize: 22,
        color: wy.green,
        fontFamily: "MPLUS1p-Bold",
    },
    muted: {
        color: "#6B6B6B",
    },
});
