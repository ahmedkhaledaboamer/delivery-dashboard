import { useCallback, useMemo, useState, type ReactNode } from "react";
import { SessionContext, type SessionUser, type SessionValue } from "./session";

const KEY = "apex.session";

function load(): SessionUser | null {
  try {
    const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "admin";
  const parts = local.split(/[._-]+/).filter(Boolean);
  const name = parts.map((p) => p[0].toUpperCase() + p.slice(1)).join(" ") || "Admin";
  return name === "Ahmed" ? "Ahmed Khaled" : name;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(load);

  const signIn = useCallback(async (email: string, remember: boolean) => {
    await new Promise((r) => setTimeout(r, 700));
    const name = nameFromEmail(email);
    const u: SessionUser = {
      name,
      email,
      role: "owner",
      initials: name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase(),
    };
    (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    setUser(null);
  }, []);

  const value = useMemo<SessionValue>(() => ({ user, signIn, signOut }), [user, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
