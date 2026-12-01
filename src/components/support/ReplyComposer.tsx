import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { SendHorizontal, Sparkles } from "lucide-react";
import { useReplyToTicket } from "@/api/hooks";
import type { Ticket } from "@/api/types";
import { Button, Kbd, Textarea } from "@/components/ui";
import { useT } from "@/i18n/context";
import { useSession } from "@/lib/session";
import { IS_MAC } from "./helpers";

/** Canned replies: chip label key + body key ({name} = requester's first name). */
const QUICK_REPLIES = [
  ["support.qrGreetingLabel", "support.qrGreeting"],
  ["support.qrOrderNumberLabel", "support.qrOrderNumber"],
  ["support.qrRefundLabel", "support.qrRefund"],
  ["support.qrEscalatedLabel", "support.qrEscalated"],
  ["support.qrConfirmLabel", "support.qrConfirm"],
] as const;

export function ReplyComposer({ ticket }: { ticket: Ticket }) {
  const t = useT();
  const { user } = useSession();
  const reply = useReplyToTicket();
  const [body, setBody] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const hintId = useId();
  const firstName = ticket.requesterName.split(" ")[0] ?? ticket.requesterName;
  const canSend = body.trim().length > 0 && !reply.isPending;

  const send = () => {
    if (!canSend) return;
    reply.mutate(
      { id: ticket.id, body: body.trim(), author: user?.name ?? t("support.agent") },
      {
        onSuccess: () => {
          setBody("");
          toast.success(t("support.replySent", { name: ticket.requesterName }));
        },
        onError: () => toast.error(t("support.replyFailed")),
      },
    );
  };

  const insert = (text: string) => {
    setBody((b) => (b.trim() ? `${b.replace(/\s+$/, "")}\n${text}` : text));
    requestAnimationFrame(() => {
      const el = box.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  return (
    <form
      className="border-t border-line bg-surface px-3 pt-3 pb-3 sm:px-5"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <div className="-mx-1 mb-2.5 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5" role="group" aria-label={t("support.quickReplies")}>
        <Sparkles className="size-3.5 shrink-0 text-brand" aria-hidden />
        {QUICK_REPLIES.map(([labelKey, bodyKey]) => (
          <button
            key={labelKey}
            type="button"
            onClick={() => insert(t(bodyKey, { name: firstName }))}
            className="h-7 shrink-0 rounded-full border border-line bg-surface px-3 text-xs font-medium text-ink-2 transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand-ink"
          >
            {t(labelKey)}
          </button>
        ))}
      </div>
      <Textarea
        ref={box}
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            send();
          }
        }}
        placeholder={t("support.replyPlaceholder", { name: firstName })}
        aria-label={t("support.replyLabel")}
        aria-describedby={hintId}
        className="min-h-16 resize-none sm:min-h-20"
      />
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <p id={hintId} className="hidden items-center gap-1 text-xs text-ink-3 sm:flex">
          <Kbd>{IS_MAC ? "⌘" : "Ctrl"}</Kbd>
          <span>+</span>
          <Kbd>Enter</Kbd>
          <span className="ms-1">{t("support.toSend")}</span>
        </p>
        <Button type="submit" size="sm" className="ms-auto" disabled={!canSend} loading={reply.isPending} icon={<SendHorizontal className="rtl:rotate-180" />}>
          {t("support.send")}
        </Button>
      </div>
    </form>
  );
}
