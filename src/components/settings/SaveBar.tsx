import { AlertCircle, CircleDot } from "lucide-react";
import { Button } from "@/components/ui";
import { useT } from "@/i18n/context";

/** Sticky bar shown while the settings draft differs from what's saved. */
export function SaveBar({ errorCount, saving, onDiscard, onSave }: { errorCount: number; saving: boolean; onDiscard: () => void; onSave: () => void }) {
  const t = useT();
  return (
    <div className="sticky bottom-4 z-20 mt-2 animate-slide-up" role="region" aria-label={t("settings.unsavedTitle")}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sidebar px-4 py-3 text-white shadow-pop ring-1 ring-white/10 sm:px-5 dark:bg-muted dark:ring-white/15">
        <div className="flex min-w-0 items-center gap-2.5" aria-live="polite">
          {errorCount ? (
            <AlertCircle className="size-4 shrink-0 text-red-300" aria-hidden />
          ) : (
            <CircleDot className="size-4 shrink-0 text-amber-300" aria-hidden />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium">{t("settings.unsavedTitle")}</p>
            <p className="text-xs text-white/60">{errorCount ? t("settings.unsavedErrors", { n: errorCount }) : t("settings.unsavedBody")}</p>
          </div>
        </div>
        <div className="ms-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" className="text-white/80 hover:bg-white/10 hover:text-white" onClick={onDiscard} disabled={saving}>
            {t("settings.discard")}
          </Button>
          <Button size="sm" onClick={onSave} loading={saving} disabled={errorCount > 0}>
            {saving ? t("common.saving") : t("common.saveChanges")}
          </Button>
        </div>
      </div>
    </div>
  );
}
