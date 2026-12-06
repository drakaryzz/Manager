export interface AdminUser {
  id: string;
  username: string;
  name: string;
  role: "admin";
}

export interface AdminSession {
  user: AdminUser;
  loggedInAt: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}
