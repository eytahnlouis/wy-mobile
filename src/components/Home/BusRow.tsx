import {Pressable, StyleSheet, Text, View} from "react-native";
import type {Arrival} from "../../api/arrivalsService";
import {useMessages} from "../../i18n";
import {type Theme, useThemedStyles} from "../../theme/useTheme";
import {wy} from "../../theme/wy";
import {formatEta} from "../../utils/eta";
import {lineLabel, shortLineName} from "../../utils/line";

type BusRowProps = {
    arrival: Arrival;
    first?: boolean;
    onPress: () => void;
};

export function BusRow({arrival, first = false, onPress}: BusRowProps) {
    const {styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const {line_name, direction, plate, eta_seconds, full = false} = arrival;
    const eta = formatEta(eta_seconds);
    const label = [
        lineLabel(line_name, t),
        direction && t.bus.direction(direction),
        eta_seconds < 60 ? t.bus.inUnderAMinute : t.bus.in(eta),
        full && t.bus.full,
        t.bus.plate(plate),
    ]
        .filter(Boolean)
        .join(", ");

    return (
        <Pressable
            style={({pressed}) => [styles.row, !first && styles.separator, pressed && styles.pressed]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
        >
            <View style={[styles.badge, full && styles.badgeFull]}>
                <Text style={styles.badgeText} numberOfLines={1}>
                    {shortLineName(line_name)}
                </Text>
            </View>
            <View style={styles.info}>
                <Text style={[styles.direction, full && styles.muted]} numberOfLines={1}>
                    {direction ?? lineLabel(line_name, t)}
                </Text>
                <View style={styles.details}>
                    <Text style={styles.plate}>{plate}</Text>
                    {full && <Text style={styles.fullPill}>{t.bus.full}</Text>}
                </View>
            </View>
            <Text style={[styles.eta, full && styles.muted]}>{eta}</Text>
        </Pressable>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 12,
    },
    pressed: {opacity: 0.6},
    separator: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: c.separator,
    },
    badge: {
        minWidth: 40,
        maxWidth: 116,
        height: 40,
        paddingHorizontal: 8,
        borderRadius: 10,
        backgroundColor: c.brand,
        alignItems: "center",
        justifyContent: "center",
    },
    badgeFull: {
        backgroundColor: c.disabledBadge,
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
        color: c.cardText,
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
        color: c.cardMuted,
        fontFamily: "ZenDots-Regular",
    },
    fullPill: {
        fontSize: 11,
        fontWeight: "700",
        color: c.alertText,
        backgroundColor: c.alertSurface,
        borderRadius: 8,
        overflow: "hidden",
        paddingHorizontal: 8,
        paddingVertical: 2,
    },
    eta: {
        fontSize: 22,
        color: c.accent,
        fontFamily: "MPLUS1p-Bold",
    },
    muted: {
        color: c.disabledText,
    },
});
