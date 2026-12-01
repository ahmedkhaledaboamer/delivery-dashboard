import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Mail, ShieldHalf, Trash2, UserPlus, Users } from "lucide-react";
import { useRemoveTeamMember, useTeam } from "@/api/hooks";
import type { AdminRole, TeamMember } from "@/api/types";
import { Avatar, Badge, Button, ConfirmDialog, DataTable, ErrorState, IconButton, type Column } from "@/components/ui";
import { useT } from "@/i18n/context";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { useSession } from "@/lib/session";
import { SettingsCard } from "./fields";
import { InviteMemberModal } from "./InviteMemberModal";
import { ROLE_HINT, ROLE_ICON, ROLES } from "./roles";

export function TeamTab() {
  const t = useT();
  const f = useFormat();
  const { user } = useSession();
  const team = useTeam();
  const remove = useRemoveTeamMember();
  const [inviting, setInviting] = useState(false);
  const [target, setTarget] = useState<TeamMember | null>(null);

  const members = team.data;
  const invited = members?.filter((m) => m.status === "invited").length ?? 0;
  const byRole = useMemo(() => {
    const out = Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<AdminRole, number>;
    for (const m of members ?? []) out[m.role] += 1;
    return out;
  }, [members]);

  const confirmRemove = () => {
    if (!target) return;
    const name = target.name;
    remove.mutate(target.id, {
      onSuccess: () => {
        toast.success(t("settings.removed", { name }));
        setTarget(null);
      },
      onError: () => toast.error(t("settings.removeFailed")),
    });
  };

  const columns: Column<TeamMember>[] = [
    {
      key: "member",
      header: t("settings.member"),
      cell: (m) => {
        const you = !!user && user.email.toLowerCase() === m.email.toLowerCase();
        return (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={m.name} initials={m.initials} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium text-ink">{m.name}</span>
                {you && (
                  <Badge size="sm" tone="brand">
                    {t("settings.you")}
                  </Badge>
                )}
              </div>
              <div className="truncate text-xs text-ink-3">
                <span dir="ltr">{m.email}</span>
              </div>
              {/* Phones: role sits under the email instead of in its own column. */}
              <div className="mt-1.5 flex flex-wrap gap-1.5 sm:hidden">
                <RoleBadge role={m.role} size="sm" />
                {m.status === "invited" && (
                  <Badge tone="warning" icon={Mail} size="sm">
                    {label(t, "member", "invited")}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "role",
      header: t("settings.role"),
      showFrom: "sm",
      cell: (m) => <RoleBadge role={m.role} />,
    },
    {
      key: "status",
      header: t("common.status"),
      showFrom: "sm",
      cell: (m) =>
        m.status === "active" ? (
          <Badge tone="success" dot>
            {label(t, "member", "active")}
          </Badge>
        ) : (
          <Badge tone="warning" icon={Mail}>
            {label(t, "member", "invited")}
          </Badge>
        ),
    },
    {
      key: "lastActive",
      header: t("settings.lastActive"),
      showFrom: "md",
      cell: (m) =>
        m.lastActiveAt ? (
          <time dateTime={m.lastActiveAt} title={f.fullDateTime(m.lastActiveAt)} className="text-[13px]">
            {f.relative(m.lastActiveAt)}
          </time>
        ) : (
          <span className="text-[13px] text-ink-3">{t("settings.invitePending")}</span>
        ),
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      align: "end",
      width: "64px",
      cell: (m) =>
        m.role === "owner" ? null : (
          <IconButton label={t("settings.removeMember", { name: m.name })} size="icon-sm" onClick={() => setTarget(m)} className="text-ink-3 hover:bg-danger-soft hover:text-danger">
            <Trash2 />
          </IconButton>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <SettingsCard
        icon={<Users />}
        title={t("settings.teamTitle")}
        subtitle={members ? t("settings.teamSubtitle", { n: f.number(members.length), invited: f.number(invited) }) : t("common.loading")}
        actions={
          <Button icon={<UserPlus />} onClick={() => setInviting(true)} disabled={!members}>
            {t("settings.inviteMember")}
          </Button>
        }
      >
        {team.isError ? (
          <ErrorState onRetry={() => team.refetch()} />
        ) : (
          <DataTable columns={columns} rows={members} rowKey={(m) => m.id} loading={team.isLoading} skeletonRows={6} className="rounded-b-2xl" />
        )}
      </SettingsCard>

      <SettingsCard icon={<ShieldHalf />} title={t("settings.rolesTitle")} subtitle={t("settings.rolesSubtitle")}>
        <ul className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-2 xl:grid-cols-3">
          {ROLES.map((r) => {
            const Icon = ROLE_ICON[r];
            return (
              <li key={r} className="flex items-start gap-3 rounded-xl border border-line p-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    {label(t, "role", r)}
                    <span className="tabular rounded-full bg-subtle px-1.5 py-px text-[11px] font-medium text-ink-3">{f.number(byRole[r])}</span>
                  </p>
                  <p className="mt-0.5 text-[13px] leading-snug text-ink-3">{t(ROLE_HINT[r])}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </SettingsCard>

      {inviting && members && <InviteMemberModal team={members} onClose={() => setInviting(false)} />}

      <ConfirmDialog
        open={!!target}
        onClose={() => !remove.isPending && setTarget(null)}
        onConfirm={confirmRemove}
        danger
        loading={remove.isPending}
        title={t("settings.removeTitle", { name: target?.name ?? "" })}
        description={t("settings.removeBody")}
        confirmLabel={t("settings.remove")}
      />
    </div>
  );
}

function RoleBadge({ role, size }: { role: AdminRole; size?: "sm" | "md" }) {
  const t = useT();
  return (
    <Badge tone={role === "owner" ? "brand" : "neutral"} icon={ROLE_ICON[role]} size={size}>
      {label(t, "role", role)}
    </Badge>
  );
}
