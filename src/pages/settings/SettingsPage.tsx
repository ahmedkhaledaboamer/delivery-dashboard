import { useCallback, useMemo, useState } from "react";
import { useBeforeUnload, useBlocker, useSearchParams } from "react-router";
import { toast } from "sonner";
import { Bell, Building2, Palette, Tags, Users } from "lucide-react";
import { useSettings, useUpdateSettings } from "@/api/hooks";
import type { GeneralSettings, PricingSettings, Settings } from "@/api/types";
import { AppearanceTab } from "@/components/settings/AppearanceTab";
import { GeneralTab } from "@/components/settings/GeneralTab";
import { parseTab, sameSettings, validateSettings, type SettingsTab } from "@/components/settings/model";
import { NotificationsTab } from "@/components/settings/NotificationsTab";
import { PricingTab } from "@/components/settings/PricingTab";
import { SaveBar } from "@/components/settings/SaveBar";
import { TeamTab } from "@/components/settings/TeamTab";
import { Card, ConfirmDialog, ErrorState, PageHeader, Skeleton, Tabs } from "@/components/ui";
import { useT } from "@/i18n/context";

/** Tabs that edit the shared settings draft (and therefore show the save bar). */
const DRAFT_TABS: SettingsTab[] = ["general", "pricing", "notifications"];

export default function SettingsPage() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const tab = parseTab(params.get("tab"));

  const settings = useSettings();
  const save = useUpdateSettings();
  const saved = settings.data;

  // One draft for General / Pricing / Notifications. `null` = no edits yet (show saved values).
  const [draft, setDraft] = useState<Settings | null>(null);
  // Bumped on discard so number inputs re-read their values.
  const [formKey, setFormKey] = useState(0);
  const value = draft ?? saved;
  const dirty = !!draft && !!saved && !sameSettings(draft, saved);
  const errors = useMemo(() => (value ? validateSettings(value) : {}), [value]);
  const errorCount = Object.keys(errors).length;

  const patchGeneral = useCallback(
    (p: Partial<GeneralSettings>) =>
      setDraft((d) => {
        const base = d ?? saved;
        return base ? { ...base, general: { ...base.general, ...p } } : d;
      }),
    [saved],
  );
  const patchPricing = useCallback(
    (p: Partial<PricingSettings>) =>
      setDraft((d) => {
        const base = d ?? saved;
        return base ? { ...base, pricing: { ...base.pricing, ...p } } : d;
      }),
    [saved],
  );

  const discard = () => {
    setDraft(null);
    setFormKey((k) => k + 1);
  };
  const submit = () => {
    if (!draft) return;
    if (errorCount) {
      toast.error(t("settings.unsavedErrors", { n: errorCount }));
      return;
    }
    save.mutate(draft, {
      onSuccess: () => {
        setDraft(null);
        toast.success(t("settings.savedToast"));
      },
      onError: () => toast.error(t("settings.saveFailed")),
    });
  };

  // Guard unsaved edits when leaving the page (switching tabs keeps the draft).
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useBeforeUnload(
    useCallback(
      (e: BeforeUnloadEvent) => {
        if (dirty) e.preventDefault();
      },
      [dirty],
    ),
  );

  const tabs = [
    { value: "general" as const, label: t("settings.tabGeneral"), icon: <Building2 /> },
    { value: "pricing" as const, label: t("settings.tabPricing"), icon: <Tags /> },
    { value: "team" as const, label: t("settings.tabTeam"), icon: <Users /> },
    { value: "notifications" as const, label: t("settings.tabNotifications"), icon: <Bell /> },
    { value: "appearance" as const, label: t("settings.tabAppearance"), icon: <Palette /> },
  ];

  const needsDraft = DRAFT_TABS.includes(tab);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader className="mb-0" title={t("settings.title")} subtitle={t("settings.subtitle")} />

      <Tabs<SettingsTab>
        value={tab}
        onChange={(v) =>
          setParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              if (v === "general") next.delete("tab");
              else next.set("tab", v);
              return next;
            },
            { replace: true },
          )
        }
        options={tabs.map((o) => ({
          ...o,
          label: (
            <>
              {o.label}
              {hasChangesIn(o.value, draft, saved) && (
                <span className="-ms-1 size-1.5 rounded-full bg-warning">
                  <span className="sr-only">{t("settings.unsavedTitle")}</span>
                </span>
              )}
            </>
          ),
        }))}
      />

      <div role="tabpanel" aria-label={tabs.find((o) => o.value === tab)?.label}>
        {needsDraft && settings.isError ? (
          <Card>
            <ErrorState onRetry={() => settings.refetch()} />
          </Card>
        ) : needsDraft && !value ? (
          <SettingsSkeleton />
        ) : (
          <div key={formKey}>
            {tab === "general" && value && <GeneralTab value={value.general} errors={errors} onChange={patchGeneral} />}
            {tab === "pricing" && value && <PricingTab value={value.pricing} errors={errors} onChange={patchPricing} />}
            {tab === "notifications" && value && <NotificationsTab value={value.general} onChange={patchGeneral} />}
            {tab === "team" && <TeamTab />}
            {tab === "appearance" && <AppearanceTab />}
          </div>
        )}
      </div>

      {dirty && <SaveBar errorCount={errorCount} saving={save.isPending} onDiscard={discard} onSave={submit} />}

      <ConfirmDialog
        open={blocker.state === "blocked"}
        onClose={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
        danger
        title={t("settings.leaveTitle")}
        description={t("settings.leaveBody")}
        confirmLabel={t("settings.leaveConfirm")}
      />
    </div>
  );
}

/** Whether the draft changed anything shown on this tab (for the dot on the tab label). */
function hasChangesIn(tab: SettingsTab, draft: Settings | null, saved: Settings | undefined) {
  if (!draft || !saved) return false;
  const NOTIFY = ["notifyNewStore", "notifyUrgentTicket", "notifyDailyReport"] as const;
  if (tab === "pricing") return JSON.stringify(draft.pricing) !== JSON.stringify(saved.pricing);
  if (tab === "notifications") return NOTIFY.some((k) => draft.general[k] !== saved.general[k]);
  if (tab === "general") return (Object.keys(saved.general) as (keyof GeneralSettings)[]).some((k) => !(NOTIFY as readonly string[]).includes(k) && draft.general[k] !== saved.general[k]);
  return false;
}

function SettingsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2" aria-busy="true">
      {[0, 1].map((i) => (
        <Card key={i} className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3.5 w-64 max-w-full" />
            </div>
          </div>
          {[0, 1, 2].map((j) => (
            <Skeleton key={j} className="h-10 w-full" />
          ))}
        </Card>
      ))}
    </div>
  );
}
