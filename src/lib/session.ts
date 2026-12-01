import { createContext, useContext } from "react";
import type { AdminRole } from "@/api/types";

/** Front-end only session (no backend yet): any email/password signs in. */
export type SessionUser = { name: string; email: string; role: AdminRole; initials: string };
export type SessionValue = {
  user: SessionUser | null;
  signIn: (email: string, remember: boolean) => Promise<void>;
  signOut: () => void;
};

export const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error("useSession must be used inside <SessionProvider>");
  return v;
}
