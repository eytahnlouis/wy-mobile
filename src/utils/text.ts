/** Pour comparer sans tenir compte des accents, majuscules, tirets et espaces en trop. */
export const normalize = (text: string) =>
    text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[-\s]+/g, " ")
        .trim();
