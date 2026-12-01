import { Bike, Store, User, type LucideIcon } from "lucide-react";
import type { RequesterType, Ticket, TicketCategory, TicketPriority, TicketStatus } from "@/api/types";
import type { TFunction } from "@/i18n/context";
import type { Format } from "@/lib/format";

export const TICKET_STATUSES: TicketStatus[] = ["open", "in-progress", "resolved", "closed"];
export const TICKET_PRIORITIES: TicketPriority[] = ["urgent", "high", "medium", "low"];
export const TICKET_CATEGORIES: TicketCategory[] = ["order", "payment", "account", "technical"];

export const REQUESTER_ICON: Record<RequesterType, LucideIcon> = { customer: User, rider: Bike, store: Store };

/** Read an enum value from the URL, falling back to "all" for anything unknown. */
export function parseFilter<T extends string>(raw: string | null, allowed: readonly T[]): T | "all" {
  return raw && (allowed as readonly string[]).includes(raw) ? (raw as T) : "all";
}

/** Minutes from ticket creation to the first agent reply; null when nobody has replied yet. */
export function firstResponseMinutes(t: Ticket): number | null {
  const first = t.messages.find((m) => m.from === "agent");
  return first ? Math.max(0, (Date.parse(first.at) - Date.parse(t.createdAt)) / 60_000) : null;
}

/** Average first-response time over the tickets that have an agent reply. */
export function averageFirstResponse(tickets: Ticket[]): { minutes: number; count: number } | null {
  const times = tickets.map(firstResponseMinutes).filter((m): m is number => m != null);
  if (!times.length) return null;
  return { minutes: times.reduce((a, b) => a + b, 0) / times.length, count: times.length };
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Same calendar day (browser time zone). */
export const sameDay = (a: string, b: string) => dayKey(new Date(a)) === dayKey(new Date(b));

/** "Today" / "Yesterday" / "3 Dec 2026" — for the day separators in a conversation. */
export function dayLabel(iso: string, t: TFunction, f: Format): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (dayKey(d) === dayKey(today)) return t("common.today");
  if (dayKey(d) === dayKey(yesterday)) return t("common.yesterday");
  return f.date(d);
}

/** Newest activity first. */
export const byUpdatedDesc = (a: Ticket, b: Ticket) => b.updatedAt.localeCompare(a.updatedAt);

export const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
