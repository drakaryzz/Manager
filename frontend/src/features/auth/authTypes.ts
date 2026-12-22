export interface AdminUser {
  id: string;
  username: string;
  name: string;
  role: "admin";
  avatarUrl?: string;
}

export interface AdminSession {
  user: AdminUser;
  accessToken: string;
  loggedInAt: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}
