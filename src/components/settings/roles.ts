import { Crown, Headset, Radio, ShieldCheck, Wallet, type LucideIcon } from "lucide-react";
import type { AdminRole } from "@/api/types";

export const ROLES: AdminRole[] = ["owner", "admin", "dispatcher", "support", "finance"];
/** Roles that can be given through an invitation (there is only one owner). */
export const INVITABLE_ROLES: AdminRole[] = ["admin", "dispatcher", "support", "finance"];

export const ROLE_ICON: Record<AdminRole, LucideIcon> = {
  owner: Crown,
  admin: ShieldCheck,
  dispatcher: Radio,
  support: Headset,
  finance: Wallet,
};

/** Translation key describing what each role can do. */
export const ROLE_HINT: Record<AdminRole, string> = {
  owner: "settings.roleOwnerHint",
  admin: "settings.roleAdminHint",
  dispatcher: "settings.roleDispatcherHint",
  support: "settings.roleSupportHint",
  finance: "settings.roleFinanceHint",
};
