import apiClient from "./client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import {RECENT_DESTINATIONS_KEY} from "../utils/cache";

//  JWT Authentication Service
export const login = {
  /**
   * Inscription conducteur (les passagers n'ont pas de compte).
   * L'email sert d'identifiant ; le compte est créé en "Client" et un admin
   * active le rôle Conducteur après vérification de la plaque.
   */
  register: async ({
    email,
    password,
    license_plate,
  }: {
    email: string;
    password: string;
    license_plate: string;
  }) => {
    const response = await apiClient.post("/auth/register/", {
      username: email,
      email,
      password,
      license_plate,
    });
    return response.data;
  },
  login: async ({ email, password }: { email: string; password: string }) => {
    const response = await apiClient.post("/auth/login/", {
      username: email,
      password,
    });

    const { access, refresh } = response.data;

    await SecureStore.setItemAsync("userToken", access);
    await SecureStore.setItemAsync("refreshToken", refresh);

    return response.data;
  },
  isLoggedIn: async () => {
    return !!(await SecureStore.getItemAsync("userToken"));
  },

  logout: async () => {
    await SecureStore.deleteItemAsync("userToken");
    await SecureStore.deleteItemAsync("refreshToken");
    // Les trajets d'un conducteur ne restent pas sur le téléphone après son départ
    await AsyncStorage.removeItem(RECENT_DESTINATIONS_KEY).catch(() => undefined);
  },

  /** Suppression définitive du compte connecté ; le mot de passe est redemandé par le serveur. */
  deleteAccount: async (password: string) => {
    await apiClient.delete("/auth/me/", { data: { password } });
  },

  getCurrentUser: async () => {
    const token = await SecureStore.getItemAsync("userToken");
    if (!token) return null;

    try {
      const response = await apiClient.get("/auth/me/");
      return response.data;
    } catch (error) {
      console.warn("Failed to fetch user info:", error);
      return null;
    }
  },
};
