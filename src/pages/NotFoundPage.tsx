import { Compass } from "lucide-react";
import { ButtonLink, EmptyState } from "@/components/ui";
import { useT } from "@/i18n/context";

export default function NotFoundPage() {
  const t = useT();
  return (
    <div className="card mx-auto mt-10 max-w-lg">
      <EmptyState
        icon={<Compass />}
        title={t("common.notFoundTitle")}
        body={t("common.notFoundBody")}
        action={
          <ButtonLink to="/" variant="primary">
            {t("common.goHome")}
          </ButtonLink>
        }
      />
    </div>
  );
}
