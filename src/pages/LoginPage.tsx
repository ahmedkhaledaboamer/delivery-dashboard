import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { ArrowRight, Eye, EyeOff, Languages, Lock, Mail, Moon, Sun } from "lucide-react";
import { Button, Checkbox, Field, IconButton, Input } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { useSession } from "@/lib/session";
import { useTheme } from "@/lib/theme";

export default function LoginPage() {
  const { t, lang, setLang } = useI18n();
  const { resolved, setTheme } = useTheme();
  const { user, signIn } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("ahmed@apexaora.ae");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const emailError = touched && !/^\S+@\S+\.\S+$/.test(email) ? t("auth.invalidEmail") : undefined;
  const pwError = touched && !password ? t("auth.passwordRequired") : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!/^\S+@\S+\.\S+$/.test(email) || !password) return;
    setLoading(true);
    await signIn(email, remember);
    navigate(from, { replace: true });
  };

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1fr_1.05fr]">
      {/* Form side */}
      <div className="relative flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5" dir="ltr">
            <img src="/logo-mark.png" alt="" className="h-8 w-auto" />
            <span className="text-[15px] font-light tracking-[0.28em] text-ink">APEX AORA</span>
          </div>
          <div className="flex items-center gap-1">
            <IconButton label={t("common.language")} size="icon-sm" className="w-auto gap-1.5 px-2.5" onClick={() => setLang(lang === "en" ? "ar" : "en")}>
              <Languages />
              <span className="text-[13px] font-semibold">{lang === "en" ? "ع" : "EN"}</span>
            </IconButton>
            <IconButton label={t("common.theme")} size="icon-sm" onClick={() => setTheme(resolved === "dark" ? "light" : "dark")}>
              {resolved === "dark" ? <Sun /> : <Moon />}
            </IconButton>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">{t("auth.title")}</h1>
          <p className="mt-2 text-sm text-ink-3">{t("auth.subtitle")}</p>

          <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5">
            <Field label={t("auth.email")} htmlFor="email" error={emailError}>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                dir="ltr"
                className="[&_input]:text-start"
                icon={<Mail />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("auth.emailPlaceholder")}
                invalid={!!emailError}
              />
            </Field>
            <Field label={t("auth.password")} htmlFor="password" error={pwError}>
              <Input
                id="password"
                type={showPw ? "text" : "password"}
                autoComplete="current-password"
                icon={<Lock />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("auth.passwordPlaceholder")}
                invalid={!!pwError}
                autoFocus
                end={
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-subtle hover:text-ink"
                    aria-label={showPw ? t("auth.hidePassword") : t("auth.showPassword")}
                  >
                    {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                }
              />
            </Field>
            <div className="flex items-center justify-between">
              <Checkbox checked={remember} onChange={setRemember} label={t("auth.remember")} />
              <button type="button" className="text-[13px] font-medium text-brand hover:underline">
                {t("auth.forgot")}
              </button>
            </div>
            <Button type="submit" variant="gradient" size="lg" loading={loading} iconEnd={!loading && <ArrowRight className="rtl:rotate-180" />} className="mt-1 w-full">
              {loading ? t("auth.signingIn") : t("auth.signIn")}
            </Button>
            <p className="rounded-xl bg-brand-soft px-3.5 py-2.5 text-center text-[13px] text-brand-ink">{t("auth.demoHint")}</p>
          </form>
        </div>

        <p className="text-center text-xs text-ink-3">{t("auth.copyright", { year: new Date().getFullYear() })}</p>
      </div>

      {/* Brand side */}
      <div className="relative m-3 hidden overflow-hidden rounded-[28px] bg-[#140b34] lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_10%_0%,rgba(162,31,224,0.55),transparent_60%),radial-gradient(80%_60%_at_100%_100%,rgba(18,168,224,0.45),transparent_60%),radial-gradient(60%_50%_at_80%_20%,rgba(106,47,232,0.45),transparent_70%)]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] [background-size:44px_44px]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <img src="/logo-full-light.png" alt="APEX AORA" className="w-40" />
          <div>
            <h2 className="max-w-md text-4xl leading-tight font-semibold tracking-tight">{t("auth.heroTitle")}</h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/70">{t("auth.heroBody")}</p>
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-3">
              {[
                ["16", "", t("auth.heroStat1")],
                ["96", "%", t("auth.heroStat2")],
                ["40+", "", t("auth.heroStat3")],
              ].map(([v, unit, l]) => (
                <div key={l} className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10 backdrop-blur">
                  <p className="text-2xl font-semibold" dir="ltr">
                    {v}
                    <span className="ms-0.5 text-base font-normal text-white/60">{unit}</span>
                  </p>
                  <p className="mt-1 text-xs text-white/60">{l}</p>
                </div>
              ))}
            </div>
          </div>
          <img src="/scooter.png" alt="" className="pointer-events-none absolute -end-10 top-24 w-[46%] max-w-md opacity-90 drop-shadow-[0_30px_60px_rgba(0,0,0,0.5)]" />
        </div>
      </div>
    </div>
  );
}
