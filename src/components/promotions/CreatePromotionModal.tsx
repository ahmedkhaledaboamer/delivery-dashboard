import { useId, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, Shuffle } from "lucide-react";
import { toast } from "sonner";
import { useCreatePromotion } from "@/api/hooks";
import type { PromotionAudience, PromotionType } from "@/api/types";
import { Button, Field, IconButton, Input, Modal, Select } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { PROMO_AUDIENCES, PROMO_TYPE_ICON, PROMO_TYPES, promoValueText } from "./promo";

type FormState = {
  code: string;
  description: string;
  type: PromotionType;
  value: string;
  minOrder: string;
  usageLimit: string;
  audience: PromotionAudience;
  start: string; // yyyy-mm-dd (local)
  end: string;
};
type FieldKey = keyof FormState;
type Errors = Partial<Record<FieldKey, string>>;

const CODE_RE = /^[A-Z0-9]{3,20}$/;
const MAX_FIXED = 500;

const pad = (n: number) => String(n).padStart(2, "0");
const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function initialForm(): FormState {
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + 30);
  return { code: "", description: "", type: "percent", value: "10", minOrder: "0", usageLimit: "", audience: "all", start: toDateInput(start), end: toDateInput(end) };
}

/** Error message keys per field (translated at render). */
function validate(v: FormState, takenCodes: Set<string>): Errors {
  const e: Errors = {};
  if (!v.code) e.code = "promotions.errCodeRequired";
  else if (!CODE_RE.test(v.code)) e.code = "promotions.errCodeFormat";
  else if (takenCodes.has(v.code)) e.code = "promotions.errCodeTaken";

  if (v.description.trim().length < 5) e.description = "promotions.errDescription";

  const value = Number(v.value);
  if (v.type === "percent" && (v.value === "" || !Number.isInteger(value) || value < 1 || value > 100)) e.value = "promotions.errPercent";
  if (v.type === "fixed" && (v.value === "" || !Number.isFinite(value) || value < 1 || value > MAX_FIXED)) e.value = "promotions.errFixed";

  const min = Number(v.minOrder);
  if (v.minOrder === "" || !Number.isFinite(min) || min < 0) e.minOrder = "promotions.errMinOrder";

  if (v.usageLimit !== "") {
    const limit = Number(v.usageLimit);
    if (!Number.isInteger(limit) || limit < 1) e.usageLimit = "promotions.errUsageLimit";
  }

  if (!v.start) e.start = "promotions.errStart";
  if (!v.end || (v.start && v.end < v.start)) e.end = "promotions.errEnd";
  return e;
}

/** Mount only while open — every opening starts from a fresh form. */
export function CreatePromotionModal({ onClose, existingCodes }: { onClose: () => void; existingCodes: string[] }) {
  const t = useT();
  const f = useFormat();
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const formRef = useRef<HTMLFormElement>(null);
  const create = useCreatePromotion();

  const [form, setForm] = useState<FormState>(initialForm);
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverTaken, setServerTaken] = useState<string[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);

  const taken = new Set([...existingCodes.map((c) => c.toUpperCase()), ...serverTaken]);
  const errors = validate(form, taken);
  const errorFor = (k: FieldKey) => (submitted || touched[k] ? (errors[k] ? t(errors[k]) : undefined) : undefined);

  const set = <K extends FieldKey>(k: K, v: FormState[K]) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setServerError(null);
  };
  const blur = (k: FieldKey) => () => setTouched((prev) => ({ ...prev, [k]: true }));

  const generateCode = () => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const suffix = Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    set("code", `APX${suffix}`);
    setTouched((prev) => ({ ...prev, code: true }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError(null);
    if (Object.keys(errors).length > 0) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    const code = form.code;
    create.mutate(
      {
        code,
        description: form.description.trim(),
        type: form.type,
        value: form.type === "free-delivery" ? 0 : Number(form.value),
        minOrder: Number(form.minOrder),
        usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
        audience: form.audience,
        startsAt: new Date(`${form.start}T00:00:00`).toISOString(),
        endsAt: new Date(`${form.end}T23:59:59`).toISOString(),
      },
      {
        onSuccess: (p) => {
          toast.success(t("promotions.createdToast", { code: p.code }));
          onClose();
        },
        onError: (err) => {
          // The API rejects duplicate codes — show that on the code field itself.
          if (/already exists/i.test(err.message)) {
            setServerTaken((prev) => [...prev, code]);
            requestAnimationFrame(() => document.getElementById(id("code"))?.focus());
          } else setServerError(err.message);
        },
      },
    );
  };

  const TypeIcon = PROMO_TYPE_ICON[form.type];
  const valueOk = form.type === "free-delivery" || !errors.value;
  const previewValue = valueOk ? promoValueText(t, f, { type: form.type, value: Number(form.value) }) : "—";

  return (
    <Modal
      open
      size="lg"
      onClose={() => !create.isPending && onClose()}
      title={t("promotions.formTitle")}
      description={t("promotions.formDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={create.isPending}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={id("form")} loading={create.isPending}>
            {t("promotions.submit")}
          </Button>
        </>
      }
    >
      <form ref={formRef} id={id("form")} noValidate onSubmit={submit} className="flex flex-col gap-5">
        {/* Live preview */}
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-brand/30 bg-brand-soft/40 p-3" aria-live="polite">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface text-brand ring-1 ring-brand/15 ring-inset">
            <TypeIcon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">{t("promotions.preview")}</p>
            <p className="truncate font-semibold text-ink">{previewValue}</p>
          </div>
          <span dir="ltr" className="tabular max-w-[45%] truncate rounded-md bg-surface px-2 py-1 text-[13px] font-semibold tracking-wider text-brand-ink ring-1 ring-brand/20 ring-inset">
            {form.code || "CODE"}
          </span>
        </div>

        {serverError && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-danger-soft px-3 py-2.5 text-[13px] text-danger">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t("promotions.errServer", { message: serverError })}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t("promotions.fieldCode")} htmlFor={id("code")} error={errorFor("code")} hint={t("promotions.fieldCodeHint")}>
            <div className="flex gap-2">
              <Input
                id={id("code")}
                dir="ltr"
                className="flex-1 font-semibold tracking-wider uppercase placeholder:font-normal placeholder:tracking-normal"
                value={form.code}
                maxLength={20}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="WEEKEND20"
                invalid={!!errorFor("code")}
                onChange={(e) => set("code", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                onBlur={blur("code")}
              />
              <IconButton label={t("promotions.generateCode")} variant="secondary" onClick={generateCode}>
                <Shuffle />
              </IconButton>
            </div>
          </Field>

          <Field label={t("promotions.fieldType")} htmlFor={id("type")}>
            <Select
              id={id("type")}
              value={form.type}
              onChange={(e) => set("type", e.target.value as PromotionType)}
              options={PROMO_TYPES.map((v) => ({ value: v, label: label(t, "promoType", v) }))}
            />
          </Field>

          <Field className="sm:col-span-2" label={t("promotions.fieldDescription")} htmlFor={id("description")} error={errorFor("description")}>
            <Input
              id={id("description")}
              value={form.description}
              maxLength={80}
              placeholder={t("promotions.fieldDescriptionPlaceholder")}
              invalid={!!errorFor("description")}
              onChange={(e) => set("description", e.target.value)}
              onBlur={blur("description")}
            />
          </Field>

          {form.type !== "free-delivery" && (
            <Field
              label={form.type === "percent" ? t("promotions.fieldValuePercent") : t("promotions.fieldValueFixed")}
              htmlFor={id("value")}
              error={errorFor("value")}
            >
              <Input
                id={id("value")}
                type="number"
                inputMode={form.type === "percent" ? "numeric" : "decimal"}
                min={1}
                max={form.type === "percent" ? 100 : MAX_FIXED}
                step={form.type === "percent" ? 1 : 0.5}
                value={form.value}
                invalid={!!errorFor("value")}
                onChange={(e) => set("value", e.target.value)}
                onBlur={blur("value")}
                end={<span className="pe-2 text-[13px] text-ink-3">{form.type === "percent" ? "%" : t("common.aed")}</span>}
              />
            </Field>
          )}

          <Field label={t("promotions.fieldMinOrder")} htmlFor={id("minOrder")} error={errorFor("minOrder")} hint={t("promotions.fieldMinOrderHint")}>
            <Input
              id={id("minOrder")}
              type="number"
              inputMode="decimal"
              min={0}
              step={1}
              value={form.minOrder}
              invalid={!!errorFor("minOrder")}
              onChange={(e) => set("minOrder", e.target.value)}
              onBlur={blur("minOrder")}
            />
          </Field>

          <Field
            label={
              <>
                {t("promotions.fieldUsageLimit")} <span className="font-normal text-ink-3">({t("promotions.optional")})</span>
              </>
            }
            htmlFor={id("usageLimit")}
            error={errorFor("usageLimit")}
            hint={t("promotions.fieldUsageLimitHint")}
          >
            <Input
              id={id("usageLimit")}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={form.usageLimit}
              placeholder={t("promotions.fieldUsageLimitPlaceholder")}
              invalid={!!errorFor("usageLimit")}
              onChange={(e) => set("usageLimit", e.target.value)}
              onBlur={blur("usageLimit")}
            />
          </Field>

          <Field label={t("promotions.fieldAudience")} htmlFor={id("audience")} className={cn(form.type === "free-delivery" && "sm:col-span-2")}>
            <Select
              id={id("audience")}
              value={form.audience}
              onChange={(e) => set("audience", e.target.value as PromotionAudience)}
              options={PROMO_AUDIENCES.map((v) => ({ value: v, label: label(t, "audience", v) }))}
            />
          </Field>

          <Field label={t("promotions.fieldStart")} htmlFor={id("start")} error={errorFor("start")}>
            <Input id={id("start")} type="date" value={form.start} invalid={!!errorFor("start")} onChange={(e) => set("start", e.target.value)} onBlur={blur("start")} />
          </Field>
          <Field label={t("promotions.fieldEnd")} htmlFor={id("end")} error={errorFor("end")}>
            <Input
              id={id("end")}
              type="date"
              value={form.end}
              min={form.start || undefined}
              invalid={!!errorFor("end")}
              onChange={(e) => set("end", e.target.value)}
              onBlur={blur("end")}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
