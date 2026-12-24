/** Temps d'attente lisible : "< 1 min", "5 min". */
export function formatEta(seconds: number): string {
    if (seconds < 60) return "< 1 min";
    return `${Math.ceil(seconds / 60)} min`;
}
