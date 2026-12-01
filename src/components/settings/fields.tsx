import { useState, type ReactNode } from "react";
import { Card, CardHeader, Switch } from "@/components/ui";
import { cn } from "@/lib/cn";

/** Card with a title row — every settings group uses it. */
export function SettingsCard({
  title,
  subtitle,
  icon,
  actions,
  children,
  className,
  tone,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: "danger";
}) {
  return (
    <Card className={cn("flex flex-col", tone === "danger" && "border-danger/30", className)}>
      <CardHeader
        title={tone === "danger" ? <span className="text-danger">{title}</span> : title}
        subtitle={subtitle}
        icon={icon && (tone === "danger" ? <span className="grid size-9 place-items-center rounded-xl bg-danger-soft text-danger">{icon}</span> : icon)}
        actions={actions}
      />
      <div className="mt-4 flex-1">{children}</div>
    </Card>
  );
}

/** A switch with its label and description, as one row of a settings card. */
export function SwitchRow({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; disabled?: boolean }) {
  return (
    <div className="px-5 py-4">
      <Switch checked={checked} onChange={onChange} label={label} description={description} disabled={disabled} />
    </div>
  );
}

const ARABIC_DIGITS = /[٠-٩]/g;
const toLatin = (s: string) => s.replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[٫,]/g, ".");
const show = (v: number, scale: number) => (Number.isFinite(v) ? String(Math.round(v * scale * 10_000) / 10_000) : "");

/**
 * Decimal input that keeps what the user types (e.g. "1." while typing 1.5) and reports a number,
 * or NaN when empty/invalid. `scale` shows 0..1 values as 0..100 (percentages).
 * Remount it (change its `key`) to reset the text to `value`.
 */
export function NumberInput({
  id,
  value,
  onChange,
  suffix,
  scale = 1,
  invalid,
  disabled,
  describedBy,
}: {
  id?: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: ReactNode;
  scale?: number;
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
}) {
  const [text, setText] = useState(() => show(value, scale));
  return (
    <div
      className={cn(
        "flex h-10 w-full items-center rounded-xl border border-line bg-surface shadow-card transition-colors hover:border-line-strong focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10",
        invalid && "border-danger hover:border-danger focus-within:border-danger focus-within:ring-danger/10",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => {
          const next = toLatin(e.target.value);
          setText(next);
          const n = next.trim() === "" ? NaN : Number(next);
          onChange(Number.isFinite(n) ? n / scale : NaN);
        }}
        className="tabular h-full min-w-0 flex-1 rounded-xl bg-transparent px-3 text-sm text-ink outline-none placeholder:text-ink-3"
      />
      {suffix && <span className="shrink-0 pe-3 text-[13px] font-medium text-ink-3 select-none">{suffix}</span>}
    </div>
  );
}
