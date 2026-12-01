import { cn } from "@/lib/cn";

/** Logo mark (scooter) + APEX AORA wordmark. `tone="light"` for dark backgrounds. */
export function Logo({ collapsed, tone = "light", className }: { collapsed?: boolean; tone?: "light" | "dark"; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <img src="/logo-mark.png" alt="" className="h-8 w-auto shrink-0 drop-shadow-[0_2px_8px_rgba(124,58,237,0.45)]" draggable={false} />
      {!collapsed && (
        <div className="leading-none" dir="ltr">
          <span className={cn("block text-[15px] font-light tracking-[0.28em]", tone === "light" ? "text-white" : "text-ink")}>APEX AORA</span>
        </div>
      )}
    </div>
  );
}
