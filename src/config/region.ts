import {useSyncExternalStore} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Région de l'utilisateur, choisie à la première ouverture.
 * Elle joue le rôle d'une variable d'environnement, mais les EXPO_PUBLIC_* sont figées
 * à la compilation : une valeur saisie dans l'app doit être gardée sur le téléphone.
 */
const STORAGE_KEY = "region";

/** Nom du paramètre envoyé au backend. À changer ici seulement s'il en attend un autre. */
export const REGION_PARAM = "region";

let current: string | null = null;
const listeners = new Set<() => void>();

const apply = (region: string) => {
    current = region;
    listeners.forEach((notify) => notify());
};

export const getRegion = () => current;

export function useRegion(): string | null {
    return useSyncExternalStore(
        (notify) => {
            listeners.add(notify);
            return () => listeners.delete(notify);
        },
        getRegion,
        getRegion,
    );
}

/** À appeler au démarrage, avant le premier affichage. N'échoue jamais. */
export async function restoreRegion(): Promise<void> {
    try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) apply(stored);
    } catch (err) {
        console.warn("Region read failed:", err);
    }
}

export function setRegion(region: string) {
    apply(region);
    AsyncStorage.setItem(STORAGE_KEY, region).catch((err) => console.warn("Region write failed:", err));
}
