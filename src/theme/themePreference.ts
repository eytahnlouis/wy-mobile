import {Appearance} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type ThemePreference = "auto" | "light" | "dark";

const STORAGE_KEY = "theme_preference";
let current: ThemePreference = "auto";

// Réglé au niveau natif : `useColorScheme`, les alertes, le clavier et Apple Plans suivent.
// Absent sur le web, où l'app garde le réglage du navigateur.
const apply = (preference: ThemePreference) => {
    current = preference;
    Appearance.setColorScheme?.(preference === "auto" ? "unspecified" : preference);
};

export const getThemePreference = () => current;

/** À appeler au démarrage, avant le premier affichage. N'échoue jamais. */
export async function restoreThemePreference(): Promise<void> {
    try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored === "light" || stored === "dark") apply(stored);
    } catch (err) {
        console.warn("Theme preference read failed:", err);
    }
}

export function setThemePreference(preference: ThemePreference) {
    apply(preference);
    AsyncStorage.setItem(STORAGE_KEY, preference).catch((err) =>
        console.warn("Theme preference write failed:", err),
    );
}
