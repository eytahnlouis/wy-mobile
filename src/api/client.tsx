import axios, {type InternalAxiosRequestConfig} from "axios";
import {getLanguage} from "../i18n";
import {getAccessToken, refreshSession} from "./session";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL;

const apiClient = axios.create({
  baseURL: BASE_URL,
  // headers: {
  //   "Content-Type": "application/json",
  // },
});

// Intercepteur pour ajouter automatiquement le Token JWT s'il existe
apiClient.interceptors.request.use(async (config) => {
  // Pour que les messages d'erreur du serveur arrivent dans la langue de l'app
  config.headers["Accept-Language"] = getLanguage();
  const token = await getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Sur ces adresses, un 401 signale de mauvais identifiants, pas une session expirée
const CREDENTIAL_PATHS = ["/auth/login/", "/auth/register/"];

// Jeton d'accès expiré : on le renouvelle, puis on rejoue la requête une seule fois
apiClient.interceptors.response.use(undefined, async (error) => {
  const config: (InternalAxiosRequestConfig & { retried?: boolean }) | undefined = error.config;
  if (
    error.response?.status === 401 &&
    config?.headers.Authorization &&
    !config.retried &&
    !CREDENTIAL_PATHS.includes(config.url ?? "") &&
    (await refreshSession()).status === "renewed"
  ) {
    config.retried = true;
    return apiClient(config);
  }
  throw error;
});

export default apiClient;
