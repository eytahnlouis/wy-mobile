import type {Arrival} from "../api/arrivalsService";
import type {Messages} from "../i18n";

const WALK_METERS_PER_MIN = 80;
const DETOUR = 1.3; // la distance connue est à vol d'oiseau, les rues sont plus longues
const AT_STOP_METERS = 30;

/** Estimation du temps de marche ; 0 quand on est déjà à l'arrêt. */
export function walkMinutes(distanceMeters: number): number {
    if (distanceMeters <= AT_STOP_METERS) return 0;
    return Math.ceil((distanceMeters * DETOUR) / WALK_METERS_PER_MIN);
}

export const arrivalKey = (a: Arrival) => `${a.line_name}-${a.plate}`;

const isCatchable = (a: Arrival, walk: number) => !a.full && a.eta_seconds / 60 >= walk;

/** Le premier bus qu'on peut vraiment prendre ; à défaut, le premier tout court. */
export function bestArrival(arrivals: Arrival[], walk: number): Arrival | undefined {
    return arrivals.find((a) => isCatchable(a, walk)) ?? arrivals[0];
}

/** La réponse à "je pars quand ?". */
export function departureAdvice(arrival: Arrival, walk: number, {passenger: t}: Messages): string {
    if (arrival.full) return t.busIsFull;
    const spare = arrival.eta_seconds / 60 - walk;
    if (spare < 0) return t.tooLate;
    if (walk === 0) return arrival.eta_seconds < 60 ? t.arriving : t.coming;
    if (spare < 1) return t.leaveNow;
    return t.leaveIn(Math.floor(spare));
}
