import React, {useEffect, useMemo, useState} from "react";
import {StyleSheet, Text, TextInput, TouchableOpacity} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Feather from "@expo/vector-icons/Feather";
import {BusLine, useBusLines} from "../hooks/useBusLines";
import {useMessages} from "../i18n";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {normalize} from "../utils/text";
import {Appear} from "./ui/Appear";
import {PressableScale} from "./ui/PressableScale";

const RECENTS_KEY = "recent_destinations";
const MAX_RECENTS = 3;
const MAX_RESULTS = 6;

type DestinationPickerProps = {
    selectedLineId: string | null;
    onSelect: (line: BusLine) => void;
    /** Verrouillé pendant un trajet : on ne change pas de ligne en roulant. */
    disabled?: boolean;
    /** Ouverture contrôlée par l'écran, qui pose le fond cliquable plein écran pour refermer. */
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

/**
 * Maquette p.2 / p.8 : pilule "Montreuil ↑" collée au bord gauche.
 * Maquette p.7 : au toucher, elle s'ouvre en recherche avec les destinations récentes.
 */
export function DestinationPicker({selectedLineId, onSelect, disabled = false, open, onOpenChange}: DestinationPickerProps) {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const {lines, loading, error} = useBusLines();
    const setOpen = onOpenChange;
    const [query, setQuery] = useState("");
    const [recentIds, setRecentIds] = useState<string[]>([]);

    useEffect(() => {
        AsyncStorage.getItem(RECENTS_KEY)
            .then((raw) => setRecentIds(raw ? JSON.parse(raw) : []))
            .catch(() => setRecentIds([]));
    }, []);

    const selectedLine = lines.find((l) => l.id === selectedLineId);

    const {title, items} = useMemo(() => {
        const q = normalize(query);
        if (q) {
            return {
                title: t.driver.lines,
                items: lines.filter((l) => normalize(l.name).includes(q)).slice(0, MAX_RESULTS),
            };
        }
        const recents = recentIds
            .map((id) => lines.find((l) => l.id === id))
            .filter((l): l is BusLine => !!l);
        return recents.length
            ? {title: t.driver.recentDestinations, items: recents}
            : {title: t.driver.lines, items: lines.slice(0, MAX_RESULTS)};
    }, [query, lines, recentIds, t]);

    const choose = (line: BusLine) => {
        const next = [line.id, ...recentIds.filter((id) => id !== line.id)].slice(0, MAX_RECENTS);
        setRecentIds(next);
        AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(next)).catch(() => undefined);
        onSelect(line);
        setOpen(false);
        setQuery("");
    };

    if (!open) {
        return (
            <PressableScale
                style={[styles.pill, disabled && styles.locked]}
                onPress={() => setOpen(true)}
                disabled={disabled || loading}
                accessibilityLabel={t.driver.chooseDestination}
            >
                <Text style={styles.pillText} numberOfLines={1}>
                    {loading ? t.driver.loading : selectedLine ? selectedLine.name : t.driver.destination}
                </Text>
                <Feather name="arrow-up" size={24} color={c.text}/>
            </PressableScale>
        );
    }

    return (
        <Appear style={styles.panel} distance={-8}>
                <TextInput
                    style={styles.search}
                    value={query}
                    onChangeText={setQuery}
                    autoFocus
                    autoCorrect={false}
                    placeholder={t.driver.destination}
                    placeholderTextColor={c.textMuted}
                    returnKeyType="search"
                    onSubmitEditing={() => items[0] && choose(items[0])}
                />
                <Text style={styles.sectionTitle}>{title}</Text>
                {items.map((line) => (
                    <TouchableOpacity key={line.id} onPress={() => choose(line)} style={styles.item}>
                        <Text style={styles.itemText} numberOfLines={1}>{line.name}</Text>
                    </TouchableOpacity>
                ))}
                {!items.length && <Text style={styles.empty}>{error ? t.errors[error] : t.driver.noLine}</Text>}
        </Appear>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    pill: {
        width: "52%",
        height: 48,
        paddingLeft: 28,
        paddingRight: 18,
        borderTopRightRadius: 24,
        borderBottomRightRadius: 24,
        backgroundColor: c.surface,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
    },
    locked: {opacity: 0.85},
    pillText: {flexShrink: 1, fontSize: 18, fontWeight: "600", color: c.text},
    panel: {
        width: "52%",
        paddingTop: 10,
        paddingBottom: 16,
        paddingHorizontal: 14,
        borderTopRightRadius: 24,
        borderBottomRightRadius: 24,
        backgroundColor: c.surface,
    },
    search: {
        textAlign: "center",
        fontSize: 20,
        fontWeight: "600",
        color: c.text,
        paddingVertical: 6,
    },
    sectionTitle: {
        marginTop: 6,
        marginBottom: 4,
        fontSize: 12,
        fontWeight: "600",
        color: c.accent,
    },
    item: {paddingVertical: 4, paddingLeft: 10},
    itemText: {fontSize: 14, fontWeight: "500", color: c.text},
    empty: {paddingLeft: 10, fontSize: 12, color: c.textMuted},
});
