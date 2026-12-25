import axios, {isAxiosError} from "axios";
import * as SecureStore from "expo-secure-store";

const ACCESS_KEY = "userToken";
const REFRESH_KEY = "refreshToken";

// À CONFIRMER côté backend (wy-app) : adresse déduite de /auth/login/, corps et réponse
// au format de Simple JWT ({refresh} -> {access}, et {refresh} si les jetons tournent).
const REFRESH_PATH = "/auth/refresh/";
const REFRESH_TIMEOUT_MS = 10000;

/** Renouvelle un peu avant l'expiration, pour que le jeton soit encore valable à l'arrivée. */
const EXPIRY_MARGIN_MS = 30000;

export type RefreshResult =
    | { status: "renewed"; token: string }
    /** Session terminée : il faut se reconnecter. Les jetons ont été effacés. */
    | { status: "rejected" }
    /** Hors ligne, serveur en panne ou réponse inattendue : la session est gardée. */
    | { status: "unavailable" };

export const getAccessToken = () => SecureStore.getItemAsync(ACCESS_KEY);

export const saveSession = async (access: string, refresh: string) => {
    await SecureStore.setItemAsync(ACCESS_KEY, access);
    await SecureStore.setItemAsync(REFRESH_KEY, refresh);
};

export const clearSession = async () => {
    await SecureStore.deleteItemAsync(ACCESS_KEY);
    await SecureStore.deleteItemAsync(REFRESH_KEY);
};

/** Lit `exp` dans le JWT. Un jeton illisible est supposé valable : c'est le serveur qui tranche. */
export const isTokenExpired = (token: string): boolean => {
    try {
        const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const {exp} = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "=")));
        return typeof exp === "number" && exp * 1000 - EXPIRY_MARGIN_MS <= Date.now();
    } catch {
        return false;
    }
};

const requestRefresh = async (): Promise<RefreshResult> => {
    try {
        const refresh = await SecureStore.getItemAsync(REFRESH_KEY);
        if (!refresh) {
            await clearSession();
            return {status: "rejected"};
        }

        // axios sans apiClient : ni l'ancien jeton dans l'en-tête, ni boucle sur un 401
        const response = await axios.post(
            REFRESH_PATH,
            {refresh},
            {
                baseURL: process.env.EXPO_PUBLIC_API_URL,
                timeout: REFRESH_TIMEOUT_MS,
                validateStatus: (status) => (status >= 200 && status < 300) || status === 401,
            },
        );

        // Déconnexion ou nouvelle connexion pendant l'appel : ne pas rétablir l'ancienne session
        if ((await SecureStore.getItemAsync(REFRESH_KEY)) !== refresh) {
            const current = await getAccessToken();
            return current ? {status: "renewed", token: current} : {status: "rejected"};
        }

        if (response.status === 401) {
            await clearSession();
            return {status: "rejected"};
        }

        const access: unknown = response.data?.access;
        if (typeof access !== "string" || !access) return {status: "unavailable"};
        await saveSession(access, response.data.refresh ?? refresh);
        return {status: "renewed", token: access};
    } catch (e) {
        // Jamais l'erreur entière : celle d'axios contient le jeton de renouvellement
        const reason = isAxiosError(e) ? (e.response?.status ?? e.code) : "stockage";
        console.warn(`Session refresh failed (${reason})`);
        return {status: "unavailable"};
    }
};

let pending: Promise<RefreshResult> | null = null;

/** Un seul renouvellement à la fois : si les jetons tournent, un second appel invaliderait le premier. */
export const refreshSession = (): Promise<RefreshResult> => {
    pending ??= requestRefresh().finally(() => {
        pending = null;
    });
    return pending;
};
