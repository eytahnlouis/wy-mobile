import {useSyncExternalStore} from "react";
import {AccessibilityInfo, Easing} from "react-native";

/** Rythme commun à toutes les animations de l'app, en millisecondes. */
export const motion = {
    fast: 160, // sorties, changements d'état
    base: 240, // entrées
    screen: 400, // le temps qu'un écran finisse de glisser
    stagger: 40, // décalage entre deux lignes d'une liste
};

/** Départ rapide, arrivée douce : pour tout ce qui entre à l'écran. */
export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

/** Ressort sans rebond visible, pour ce qui suit le doigt. */
export const spring = {stiffness: 320, damping: 30, mass: 1, useNativeDriver: true} as const;

// Réglage "réduire les animations" du téléphone, lu une seule fois pour toute l'app
let reduceMotion = false;
const listeners = new Set<() => void>();
const update = (next: boolean) => {
    if (next === reduceMotion) return;
    reduceMotion = next;
    listeners.forEach((notify) => notify());
};
AccessibilityInfo.isReduceMotionEnabled().then(update).catch(() => undefined);
AccessibilityInfo.addEventListener("reduceMotionChanged", update);

const subscribe = (notify: () => void) => {
    listeners.add(notify);
    return () => {
        listeners.delete(notify);
    };
};

export const useReduceMotion = () => useSyncExternalStore(subscribe, () => reduceMotion, () => false);
