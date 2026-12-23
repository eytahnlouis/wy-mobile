/** "Ligne 1" -> "1" : badges et girouettes n'ont la place que pour le numéro. */
export const shortLineName = (name: string) => name.replace(/^ligne\s+/i, "");
