import {useState} from "react";
import {StyleSheet, Text, TouchableOpacity, View} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import {useKnownRegions} from "../hooks/useKnownRegions";
import {useMessages} from "../i18n";
import {type Theme, useThemedStyles} from "../theme/useTheme";
import {normalize} from "../utils/text";
import {Appear} from "./ui/Appear";
import {Button} from "./ui/Button";
import {TextField} from "./ui/TextField";

const MAX_SUGGESTIONS = 4;

type RegionFormProps = {
    value: string;
    onChange: (value: string) => void;
    submitLabel: string;
    onSubmit: (region: string) => void;
};

/** Saisie de la région : texte libre, avec les régions déjà desservies en suggestion. */
export function RegionForm({value, onChange, submitLabel, onSubmit}: RegionFormProps) {
    const {c, styles} = useThemedStyles(createStyles);
    const t = useMessages();
    const known = useKnownRegions();
    // La valeur de départ (région actuelle) ne doit pas masquer les autres suggestions
    const [edited, setEdited] = useState(false);

    const typed = normalize(value);
    const suggestions = known
        .filter((name) => normalize(name) !== typed && (!edited || normalize(name).includes(typed)))
        .slice(0, MAX_SUGGESTIONS);

    const submit = () => {
        if (!typed) return;
        // "saint martin" -> "Saint-Martin" : on envoie l'orthographe exacte du serveur
        onSubmit(known.find((name) => normalize(name) === typed) ?? value.trim());
    };

    return (
        <View style={styles.form}>
            <View>
                <TextField
                    label={t.region.label}
                    value={value}
                    onChangeText={(text) => {
                        setEdited(true);
                        onChange(text);
                    }}
                    autoCapitalize="words"
                    autoCorrect={false}
                    maxLength={80}
                    returnKeyType="done"
                    onSubmitEditing={submit}
                />
                {suggestions.map((name, i) => (
                    <Appear key={name} index={i}>
                        <TouchableOpacity
                            style={styles.suggestion}
                            onPress={() => {
                                setEdited(true);
                                onChange(name);
                            }}
                            accessibilityRole="button"
                        >
                            <Feather name="map-pin" size={18} color={c.accent}/>
                            <Text style={styles.suggestionText} numberOfLines={1}>{name}</Text>
                        </TouchableOpacity>
                    </Appear>
                ))}
            </View>
            <Button label={submitLabel} onPress={submit} disabled={!typed}/>
        </View>
    );
}

const createStyles = (c: Theme) => StyleSheet.create({
    form: {gap: 24},
    suggestion: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 4,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.separator,
    },
    suggestionText: {flex: 1, fontSize: 16, color: c.cardText},
});
