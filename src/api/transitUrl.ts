import {REGION_PARAM} from "../config/region";

/** URL d'un appel transport (lignes, arrêts) limité à une région. */
export function transitUrl(path: string, region: string | null, params: Record<string, string> = {}): string {
    const query = Object.entries({...params, ...(region ? {[REGION_PARAM]: region} : {})})
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join("&");
    return `${process.env.EXPO_PUBLIC_API_URL}${path}${query ? `?${query}` : ""}`;
}
