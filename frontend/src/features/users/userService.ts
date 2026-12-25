import axios from "axios";
import { getAccessToken } from "@/features/auth/authService"; // ← fuente real del token

const API_BASE = "/api";
const http = axios.create({ baseURL: API_BASE });

http.interceptors.request.use((config) => {
  const token = getAccessToken(); // ← usa el helper del authService
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface UserCreate {
  username: string;
  password: string;
  role: "admin" | "user";
}

export interface User {
  username: string;
  role: "admin" | "user";
}

export async function createUser(data: UserCreate): Promise<User> {
  try {
    const response = await http.post<User>("/users", data);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const detail = error.response?.data?.detail || "Error al crear usuario";
      throw new Error(detail);
    }
    throw new Error("Error desconocido");
  }
}

export async function listUsers(): Promise<User[]> {
  try {
    const response = await http.get<User[]>("/users");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.detail || "Error al cargar usuarios");
    }
    throw new Error("Error desconocido");
  }
}