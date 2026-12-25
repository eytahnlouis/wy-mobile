export interface StopPoint {
    stop_id: string;
    name: string;
    lat: number;
    lon: number;
}

export interface StopWithDistance extends StopPoint {
    distanceMeters: number;
}

const EARTH_RADIUS_M = 6371000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Distance à vol d'oiseau en mètres (formule de haversine). */
export function haversineMeters(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
): number {
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Les `count` arrêts les plus proches, triés par distance croissante. */
export function nearestStops(
    stops: StopPoint[],
    lat: number,
    lon: number,
    count = 3,
): StopWithDistance[] {
    return stops
        .map((s) => ({
            ...s,
            distanceMeters: haversineMeters(lat, lon, s.lat, s.lon),
        }))
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, count);
}

export function formatDistance(meters: number): string {
    if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
    return `${(meters / 1000).toFixed(1)} km`;
}

/** Distance en mètres d'un point au segment [a, b] (coordonnées GeoJSON [lon, lat]), en projection locale plane. */
function distanceToSegmentMeters(lat: number, lon: number, a: number[], b: number[]): number {
    const cosLat = Math.cos(toRad(lat));
    const project = ([pLon, pLat]: number[]) => ({
        x: toRad(pLon - lon) * cosLat * EARTH_RADIUS_M,
        y: toRad(pLat - lat) * EARTH_RADIUS_M,
    });
    const p = project(a);
    const q = project(b);
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const len2 = dx * dx + dy * dy;
    // Le point cherché est l'origine du repère.
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(p.x * dx + p.y * dy) / len2));
    return Math.hypot(p.x + t * dx, p.y + t * dy);
}

interface LineWithRegion {
    region: string | null;
    route?: { coordinates: number[][] } | null;
}

/** Région de la ligne dont le tracé passe le plus près du point, ou null si aucune ligne n'est exploitable. */
export function nearestRegion(lines: LineWithRegion[], lat: number, lon: number): string | null {
    let best: string | null = null;
    let bestDistance = Infinity;
    for (const {region, route} of lines) {
        const coords = route?.coordinates;
        if (!region || !coords) continue;
        for (let i = 1; i < coords.length; i++) {
            const d = distanceToSegmentMeters(lat, lon, coords[i - 1], coords[i]);
            if (d < bestDistance) {
                bestDistance = d;
                best = region;
            }
        }
    }
    return best;
}
