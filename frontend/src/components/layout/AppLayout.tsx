import type { ReactNode } from "react";
import { Header } from "./Header";
interface AppLayoutProps {
  userName: string;
  onLogout: () => void;
  children: ReactNode;
}

export function AppLayout({ userName, onLogout, children }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-100">
      <Header userName={userName} onLogout={onLogout} />
      <main>{children}</main>
    </div>
  );
}
