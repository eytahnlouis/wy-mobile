import type {Messages} from "../i18n";

/** "Ligne 1" -> "1" : badges et girouettes n'ont la place que pour le numéro. */
export const shortLineName = (name: string) => name.replace(/^(ligne|line)\s+/i, "");

/** Le serveur nomme les lignes en français ("Ligne 1") : on ne traduit que ce préfixe. */
export function lineLabel(name: string, t: Messages): string {
    const short = shortLineName(name);
    return short === name ? name : t.bus.line(short);
}
