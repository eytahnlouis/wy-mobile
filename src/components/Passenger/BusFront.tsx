import {StyleSheet, Text, View} from "react-native";
import {useMessages} from "../../i18n";
import {shortLineName} from "../../utils/line";

export const BUS_WIDTH = 150;
export const BUS_HEIGHT = 168;

type BusFrontProps = {
    lineName?: string;
    plate: string;
    direction?: string;
    full?: boolean;
    night: boolean;
};

/** Un bus vu de face. Les infos sont là où elles sont en vrai : girouette et plaque. */
export function BusFront({lineName, plate, direction, full = false, night}: BusFrontProps) {
    const t = useMessages();
    const destination = full ? t.bus.fullSign : direction;
    const body = full ? "#747A70" : night ? "#3B7420" : "#41811F";

    return (
        <View style={styles.bus}>
            <View style={[styles.wheel, {left: 14}]}/>
            <View style={[styles.wheel, {right: 14}]}/>
            <View style={[styles.mirror, {left: 0}]}/>
            <View style={[styles.mirror, {right: 0}]}/>

            <View style={[styles.body, {backgroundColor: body}]}>
                <View style={styles.sign}>
                    {!!lineName && (
                        <Text style={[styles.signLine, !!destination && styles.signLineShort]} numberOfLines={1}>
                            {shortLineName(lineName)}
                        </Text>
                    )}
                    {!!destination && <Text style={styles.signText} numberOfLines={1}>{destination}</Text>}
                </View>

                <View style={[styles.windshield, {backgroundColor: night ? "#E9D9A0" : "#BFDDE6"}]}>
                    {/* Un bus complet se voit : des têtes derrière tout le pare-brise */}
                    {(full ? [6, 28, 50, 72, 94] : [88]).map((left) => (
                        <View key={left} style={[styles.passenger, {left}]}>
                            <View style={styles.head}/>
                            <View style={styles.shoulders}/>
                        </View>
                    ))}
                    <View style={styles.windshieldBar}/>
                </View>

                <View style={styles.bumper}>
                    <View style={[styles.light, night && styles.lightOn]}/>
                    <View style={styles.plate}>
                        <Text style={styles.plateText} numberOfLines={1}>{plate}</Text>
                    </View>
                    <View style={[styles.light, night && styles.lightOn]}/>
                </View>
            </View>
        </View>
    );
}

const DARK = "#1B1F1A";

const styles = StyleSheet.create({
    bus: {width: BUS_WIDTH, height: BUS_HEIGHT},
    wheel: {position: "absolute", bottom: 0, width: 24, height: 26, borderRadius: 5, backgroundColor: "#0E100D"},
    mirror: {position: "absolute", top: 44, width: 10, height: 30, borderRadius: 4, backgroundColor: DARK},
    body: {
        position: "absolute",
        left: 8,
        right: 8,
        top: 0,
        bottom: 10,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        borderBottomLeftRadius: 10,
        borderBottomRightRadius: 10,
        padding: 8,
        gap: 6,
    },
    sign: {
        height: 30,
        borderRadius: 8,
        backgroundColor: "#0E100D",
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 8,
        gap: 6,
    },
    signLine: {fontSize: 17, color: "#FFB52E", fontFamily: "MPLUS1p-Bold"},
    signLineShort: {maxWidth: 60},
    signText: {flex: 1, fontSize: 12, color: "#FFB52E", fontFamily: "MPLUS1p-Bold"},
    windshield: {flex: 1, borderRadius: 8, overflow: "hidden"},
    windshieldBar: {position: "absolute", left: "50%", top: 0, bottom: 0, width: 2, backgroundColor: DARK},
    passenger: {position: "absolute", bottom: 0, width: 24, alignItems: "center"},
    head: {width: 14, height: 15, borderRadius: 7, backgroundColor: DARK},
    shoulders: {width: 24, height: 13, borderTopLeftRadius: 10, borderTopRightRadius: 10, backgroundColor: DARK},
    bumper: {height: 28, flexDirection: "row", alignItems: "center", justifyContent: "space-between"},
    light: {width: 18, height: 18, borderRadius: 9, backgroundColor: "#F4F1DE"},
    lightOn: {
        backgroundColor: "#FFF3B8",
        shadowColor: "#FFE98A",
        shadowOpacity: 1,
        shadowRadius: 14,
        shadowOffset: {width: 0, height: 0},
    },
    plate: {height: 17, paddingHorizontal: 5, borderRadius: 3, backgroundColor: "#FFFFFF", justifyContent: "center"},
    plateText: {fontSize: 9, color: "#111111", fontFamily: "ZenDots-Regular"},
});
