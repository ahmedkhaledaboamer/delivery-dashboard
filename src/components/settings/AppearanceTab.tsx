import type { ReactNode } from "react";
import { Check, Languages, Monitor, Moon, Palette, Sun } from "lucide-react";
import type { Lang } from "@/api/types";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useTheme, type ThemePref } from "@/lib/theme";
import { SettingsCard } from "./fields";

/**
 * Fixed light/dark colors for the theme previews — they must show each theme regardless of the
 * one currently active, so they can't use the semantic tokens (values mirror index.css).
 */
const PREVIEW = {
  light: { canvas: "#f6f5fb", surface: "#ffffff", line: "#e9e7f1", sidebar: "#140b34", text: "#d9d6e5", strong: "#17132e", brand: "#7c3aed", soft: "#ede9fe" },
  dark: { canvas: "#0c0a1b", surface: "#15132a", line: "#262243", sidebar: "#0f0b26", text: "#353058", strong: "#f2f0fb", brand: "#8b5cf6", soft: "#241c4a" },
} as const;

export function AppearanceTab() {
  const { t, lang, setLang } = useI18n();
  const { theme, resolved, setTheme } = useTheme();

  const themes: { value: ThemePref; icon: ReactNode; title: string; body: string }[] = [
    { value: "light", icon: <Sun />, title: t("common.themeLight"), body: t("settings.themeLightHint") },
    { value: "dark", icon: <Moon />, title: t("common.themeDark"), body: t("settings.themeDarkHint") },
    {
      value: "system",
      icon: <Monitor />,
      title: t("common.themeSystem"),
      body: t("settings.themeSystemHint", { mode: resolved === "dark" ? t("common.themeDark") : t("common.themeLight") }),
    },
  ];
  const langs: { value: Lang; name: string; glyph: string; body: string }[] = [
    { value: "en", name: t("common.english"), glyph: "Aa", body: t("settings.langEnHint") },
    { value: "ar", name: t("common.arabic"), glyph: "أب", body: t("settings.langArHint") },
  ];

  return (
    <div className="flex max-w-5xl flex-col gap-4">
      <SettingsCard icon={<Palette />} title={t("settings.themeTitle")} subtitle={t("settings.themeSubtitle")}>
        <div role="radiogroup" aria-label={t("common.theme")} className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-3">
          {themes.map((o) => (
            <Choice key={o.value} active={theme === o.value} onSelect={() => setTheme(o.value)} title={o.title} body={o.body} icon={o.icon}>
              <ThemePreview mode={o.value} />
            </Choice>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard icon={<Languages />} title={t("settings.langTitle")} subtitle={t("settings.langSubtitle")}>
        <div role="radiogroup" aria-label={t("common.language")} className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-2">
          {langs.map((o) => (
            <Choice key={o.value} active={lang === o.value} onSelect={() => setLang(o.value)} title={<span lang={o.value}>{o.name}</span>} body={o.body} compact>
              <div
                lang={o.value}
                dir={o.value === "ar" ? "rtl" : "ltr"}
                className="grid h-full place-items-center rounded-lg bg-brand-soft text-2xl font-semibold text-brand"
                style={o.value === "ar" ? { fontFamily: '"Cairo Variable", sans-serif' } : undefined}
                aria-hidden
              >
                {o.glyph}
              </div>
            </Choice>
          ))}
        </div>
      </SettingsCard>
    </div>
  );
}

/** Selectable card used for theme and language (radio semantics). */
function Choice({
  active,
  onSelect,
  title,
  body,
  icon,
  children,
  compact,
}: {
  active: boolean;
  onSelect: () => void;
  title: ReactNode;
  body: string;
  icon?: ReactNode;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      className={cn(
        "group flex rounded-2xl border bg-surface p-2 text-start transition-[border-color,box-shadow] outline-none focus-visible:ring-4 focus-visible:ring-brand/20",
        compact ? "flex-row items-center gap-3" : "flex-col",
        active ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-line-strong",
      )}
    >
      <div className={cn("overflow-hidden", compact ? "size-14 shrink-0" : "w-full")}>{children}</div>
      <div className={cn("flex min-w-0 flex-1 items-start justify-between gap-3", compact ? "py-1 pe-2" : "px-2 pt-3 pb-1.5")}>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-ink [&_svg]:size-4 [&_svg]:text-ink-3">
            {icon}
            {title}
          </p>
          <p className="mt-0.5 text-[13px] text-ink-3">{body}</p>
        </div>
        <span
          aria-hidden
          className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition-colors", active ? "border-brand bg-brand text-white" : "border-line-strong bg-surface")}
        >
          {active && <Check className="size-3" strokeWidth={3} />}
        </span>
      </div>
    </button>
  );
}

function ThemePreview({ mode }: { mode: ThemePref }) {
  if (mode === "system") {
    return (
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl">
        <MiniUi c={PREVIEW.light} />
        <div className="absolute inset-0" style={{ clipPath: "polygon(62% 0, 100% 0, 100% 100%, 38% 100%)" }}>
          <MiniUi c={PREVIEW.dark} />
        </div>
      </div>
    );
  }
  return (
    <div className="aspect-[16/10] overflow-hidden rounded-xl">
      <MiniUi c={PREVIEW[mode]} />
    </div>
  );
}

/** A tiny dashboard: sidebar, top bar, KPI tiles and a chart card. */
function MiniUi({ c }: { c: (typeof PREVIEW)[keyof typeof PREVIEW] }) {
  return (
    <div className="flex h-full w-full border" style={{ background: c.canvas, borderColor: c.line }} aria-hidden>
      <div className="flex w-[22%] flex-col gap-1.5 p-2" style={{ background: c.sidebar }}>
        <span className="mb-1 h-1.5 w-3/4 rounded-full" style={{ background: c.brand }} />
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-1 rounded-full" style={{ background: i === 1 ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.18)", width: `${80 - i * 10}%` }} />
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2">
        <div className="flex items-center justify-between">
          <span className="h-1.5 w-1/3 rounded-full" style={{ background: c.strong, opacity: 0.85 }} />
          <span className="size-2.5 rounded-full" style={{ background: c.soft }} />
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-md border p-1.5" style={{ background: c.surface, borderColor: c.line }}>
              <span className="block h-1 w-2/3 rounded-full" style={{ background: c.text }} />
              <span className="mt-1 block h-1.5 w-1/2 rounded-full" style={{ background: c.strong, opacity: 0.8 }} />
            </div>
          ))}
        </div>
        <div className="flex flex-1 items-end gap-1 rounded-md border p-1.5" style={{ background: c.surface, borderColor: c.line }}>
          {[40, 65, 50, 80, 60, 90, 72].map((h, i) => (
            <span key={i} className="flex-1 rounded-sm" style={{ height: `${h}%`, background: i === 5 ? c.brand : c.soft }} />
          ))}
        </div>
      </div>
    </div>
  );
}
