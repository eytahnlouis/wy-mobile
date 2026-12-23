import axios from "axios";
import * as SecureStore from "expo-secure-store";
import {getLanguage} from "../i18n";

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
  const token = await SecureStore.getItemAsync("userToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiClient;
