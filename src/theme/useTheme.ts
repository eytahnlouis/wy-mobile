import {useMemo} from "react";
import {useColorScheme} from "../hooks/use-color-scheme";
import {wy} from "./wy";

/** Couleurs par rôle. Les couleurs de marque identiques jour et nuit restent dans `wy`. */
const light = {
    mapPlaceholder: wy.pillGrey, // visible avant le chargement de la carte
    surface: wy.pillGrey, // pilules et champs
    surfaceOverlay: "rgba(217, 217, 217, 0.9)",
    text: wy.black, // sur `surface` ou sur la carte
    textInverse: wy.white, // sur un fond `text`
    textMuted: wy.placeholder,
    accent: wy.green, // texte vert
    brand: wy.green, // aplats verts sous du texte blanc
    burger: wy.burgerGreen,
    line: wy.lineGreen,
    dangerFill: "#C8213A", // boutons rouges sous du texte blanc
    fieldFill: "#EDF1EA",
    fieldBorder: "#838A7E",
    veil: "rgba(0, 0, 0, 0.35)",
    card: wy.white,
    cardBorder: "transparent",
    cardText: "#111111",
    cardMuted: "#5E5E5E",
    separator: "#D9D9D9",
    disabledText: "#6B6B6B",
    disabledBadge: "#6B6B6B",
    alertText: "#A3152A",
    alertSurface: "#FDE7EA",
};

export type Theme = typeof light;

const dark: Theme = {
    mapPlaceholder: "#12180F",
    surface: "#2A2F27",
    surfaceOverlay: "rgba(42, 47, 39, 0.9)",
    text: "#F1F3EF",
    textInverse: wy.black,
    textMuted: "#A9B0A4",
    accent: "#7FB35E",
    brand: "#2B5716",
    burger: "#2B5716",
    line: "#2B5716",
    dangerFill: "#B01C33",
    fieldFill: "#2A2F27",
    fieldBorder: "#737B6E",
    veil: "rgba(0, 0, 0, 0.6)",
    card: "#1C211A",
    cardBorder: "#3A4036", // détache la carte du plan sombre, où l'ombre ne se voit pas
    cardText: "#F1F3EF",
    cardMuted: "#A9B0A4",
    separator: "#3A4036",
    disabledText: "#969D91",
    disabledBadge: "#4A5046",
    alertText: "#FF9AA6",
    alertSurface: "#4A1A22",
};

/** Suit le réglage clair / sombre du téléphone. */
export function useTheme(): Theme {
    return useColorScheme() === "dark" ? dark : light;
}

/** `createStyles` doit être défini hors du composant, pour ne recalculer qu'au changement de thème. */
export function useThemedStyles<T>(createStyles: (c: Theme) => T): { c: Theme; styles: T } {
    const c = useTheme();
    const styles = useMemo(() => createStyles(c), [createStyles, c]);
    return {c, styles};
}
