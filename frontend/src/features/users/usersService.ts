import { http, fromAxiosError } from "@/lib/apiClient";

export type Role = "admin" | "user";
export interface User {
  username: string;
  role: Role;
}
export interface NewUser extends User {
  password: string;
}
export interface UpdateUserPayload {
  role?: Role;
  password?: string;
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrador",
  user: "Usuario",
};

export async function listUsers(): Promise<User[]> {
  try {
    return (await http.get<User[]>("/users")).data;
  } catch (err) {
    throw fromAxiosError(err);
  }
}

export async function createUser(user: NewUser): Promise<void> {
  try {
    await http.post("/users", user);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

export async function updateUser(
  username: string,
  payload: UpdateUserPayload,
): Promise<User> {
  try {
    return (
      await http.patch<User>(`/users/${encodeURIComponent(username)}`, payload)
    ).data;
  } catch (err) {
    throw fromAxiosError(err);
  }
}

export async function deleteUser(username: string): Promise<void> {
  try {
    await http.delete(`/users/${encodeURIComponent(username)}`);
  } catch (err) {
    throw fromAxiosError(err);
  }
}