import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Send, User } from "lucide-react";
import { useInviteTeamMember } from "@/api/hooks";
import type { AdminRole, TeamMember } from "@/api/types";
import { Button, Field, Input, Modal, Select } from "@/components/ui";
import { useT } from "@/i18n/context";
import { label } from "@/lib/labels";
import { isEmail } from "./model";
import { INVITABLE_ROLES, ROLE_HINT } from "./roles";

/** Mount only while open so the form starts empty every time. */
export function InviteMemberModal({ onClose, team }: { onClose: () => void; team: TeamMember[] }) {
  const t = useT();
  const id = useId();
  const invite = useInviteTeamMember();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminRole>("support");
  const [submitted, setSubmitted] = useState(false);

  const nameError = name.trim().length < 2 ? t("settings.errName") : undefined;
  const emailError = !email.trim()
    ? t("settings.errRequired")
    : !isEmail(email)
      ? t("settings.errEmail")
      : team.some((m) => m.email.toLowerCase() === email.trim().toLowerCase())
        ? t("settings.errMemberExists")
        : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (nameError || emailError) return;
    const clean = { name: name.trim().replace(/\s+/g, " "), email: email.trim().toLowerCase(), role };
    invite.mutate(clean, {
      onSuccess: () => {
        toast.success(t("settings.inviteSent", { email: clean.email }));
        onClose();
      },
      onError: () => toast.error(t("settings.inviteFailed")),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("settings.inviteTitle")}
      description={t("settings.inviteSubtitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={`${id}-form`} icon={<Send className="rtl:-scale-x-100" />} loading={invite.isPending}>
            {t("settings.sendInvite")}
          </Button>
        </>
      }
    >
      <form id={`${id}-form`} onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label={t("settings.memberName")} htmlFor={`${id}-name`} error={submitted ? nameError : undefined}>
          <Input id={`${id}-name`} icon={<User />} value={name} onChange={(e) => setName(e.target.value)} invalid={submitted && !!nameError} autoComplete="name" placeholder={t("settings.memberNamePlaceholder")} />
        </Field>
        <Field label={t("common.email")} htmlFor={`${id}-email`} error={submitted ? emailError : undefined}>
          <Input
            id={`${id}-email`}
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            invalid={submitted && !!emailError}
            autoComplete="email"
            placeholder="name@apexaora.ae"
          />
        </Field>
        <Field label={t("settings.role")} htmlFor={`${id}-role`} hint={t(ROLE_HINT[role])}>
          <Select id={`${id}-role`} value={role} onChange={(e) => setRole(e.target.value as AdminRole)} options={INVITABLE_ROLES.map((r) => ({ value: r, label: label(t, "role", r) }))} />
        </Field>
      </form>
    </Modal>
  );
}
