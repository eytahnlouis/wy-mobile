import {useSyncExternalStore} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {getLocales, useLocales} from "expo-localization";
import {en} from "./en";
import {fr, type Messages} from "./fr";

export type {ErrorKey, Messages} from "./fr";
export type Language = "fr" | "en";
export type LanguagePreference = "auto" | Language;

const STORAGE_KEY = "language_preference";
const MESSAGES: Record<Language, Messages> = {fr, en};

let preference: LanguagePreference = "auto";
const listeners = new Set<() => void>();

const apply = (next: LanguagePreference) => {
    preference = next;
    listeners.forEach((notify) => notify());
};

// Anglais pour tout téléphone non francophone (visiteurs, néerlandophones…)
const resolve = (chosen: LanguagePreference, deviceLanguage?: string | null): Language => {
    if (chosen !== "auto") return chosen;
    return deviceLanguage === "fr" ? "fr" : "en";
};

/** Langue en cours, hors composant (ex. en-tête des requêtes). */
export const getLanguage = () => resolve(preference, getLocales()[0]?.languageCode);

export function useLanguagePreference(): LanguagePreference {
    return useSyncExternalStore(
        (notify) => {
            listeners.add(notify);
            return () => listeners.delete(notify);
        },
        () => preference,
        () => preference,
    );
}

/** Textes dans la langue en cours ; le composant se met à jour quand elle change. */
export function useMessages(): Messages {
    const locales = useLocales();
    return MESSAGES[resolve(useLanguagePreference(), locales[0]?.languageCode)];
}

/** À appeler au démarrage, avant le premier affichage. N'échoue jamais. */
export async function restoreLanguagePreference(): Promise<void> {
    try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored === "fr" || stored === "en") apply(stored);
    } catch (err) {
        console.warn("Language preference read failed:", err);
    }
}

export function setLanguagePreference(next: LanguagePreference) {
    apply(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch((err) =>
        console.warn("Language preference write failed:", err),
    );
}
