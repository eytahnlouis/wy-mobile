import AsyncStorage from "@react-native-async-storage/async-storage";

/** Durée promise par la politique de confidentialité : au-delà, l'entrée est effacée du téléphone. */
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export const RECENT_DESTINATIONS_KEY = "recent_destinations";
const CACHE_PREFIXES = ["buslines_cache_", "buslinestops_cache_", "allstops_cache_", RECENT_DESTINATIONS_KEY];

/** Entrée encore valable, ou null si elle est illisible ou trop ancienne. */
function parseFresh<T>(raw: string | null): { data: T } | null {
    if (!raw) return null;
    try {
        const {data, timestamp} = JSON.parse(raw);
        const age = Date.now() - timestamp;
        return age >= 0 && age < CACHE_TTL_MS ? {data} : null;
    } catch {
        return null;
    }
}

/** Données de moins de 24 h, sinon null. N'échoue jamais. */
export async function readCache<T>(key: string): Promise<T | null> {
    try {
        const raw = await AsyncStorage.getItem(key);
        const entry = parseFresh<T>(raw);
        if (raw && !entry) await AsyncStorage.removeItem(key);
        return entry?.data ?? null;
    } catch (err) {
        console.warn("Cache read failed:", err);
        return null;
    }
}

/** N'échoue jamais : sans cache, l'app refait simplement la requête. */
export async function writeCache<T>(key: string, data: T): Promise<void> {
    try {
        await AsyncStorage.setItem(key, JSON.stringify({data, timestamp: Date.now()}));
    } catch (err) {
        console.warn("Cache write failed:", err);
    }
}

/** Efface les entrées de plus de 24 h, y compris celles qu'aucun écran ne relit (ancienne région, ancienne ligne). */
export async function purgeExpiredCache(): Promise<void> {
    try {
        const keys = (await AsyncStorage.getAllKeys()).filter((key) =>
            CACHE_PREFIXES.some((prefix) => key.startsWith(prefix)),
        );
        const entries = await AsyncStorage.multiGet(keys);
        const expired = entries.filter(([, raw]) => !parseFresh(raw)).map(([key]) => key);
        if (expired.length) await AsyncStorage.multiRemove(expired);
    } catch (err) {
        console.warn("Cache purge failed:", err);
    }
}
