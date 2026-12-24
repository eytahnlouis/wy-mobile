import {useEffect, useState} from "react";
import {transitUrl} from "../api/transitUrl";

/** Régions déjà desservies, déduites des lignes. Simple aide à la saisie : vide si le serveur ne répond pas. */
export function useKnownRegions(): string[] {
    const [regions, setRegions] = useState<string[]>([]);

    useEffect(() => {
        const controller = new AbortController();
        fetch(transitUrl("/gtfs/buslines/", null), {signal: controller.signal})
            .then((res) => (res.ok ? res.json() : []))
            .then((lines: { region: string | null }[]) => {
                const names = lines.map((line) => line.region?.trim()).filter((name): name is string => !!name);
                setRegions([...new Set(names)].sort((a, b) => a.localeCompare(b)));
            })
            .catch((err) => {
                if (!controller.signal.aborted) console.warn("Regions fetch failed:", err);
            });
        return () => controller.abort();
    }, []);

    return regions;
}
