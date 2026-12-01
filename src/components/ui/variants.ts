import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "gradient" | "secondary" | "ghost" | "soft" | "danger" | "danger-soft";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon" | "icon-sm";

const base =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-[background-color,color,box-shadow,opacity,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&_svg]:size-4 [&_svg]:shrink-0";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white shadow-sm shadow-brand/20 hover:bg-brand-strong dark:hover:bg-brand-strong dark:text-white",
  gradient: "bg-brand-gradient text-white shadow-md shadow-brand/25 hover:opacity-95",
  secondary: "border border-line bg-surface text-ink shadow-card hover:bg-subtle hover:border-line-strong",
  ghost: "text-ink-2 hover:bg-subtle hover:text-ink",
  soft: "bg-brand-soft text-brand-ink hover:bg-brand/15",
  danger: "bg-danger text-white hover:opacity-90 dark:text-canvas",
  "danger-soft": "bg-danger-soft text-danger hover:bg-danger/15",
};

const sizes: Record<ButtonSize, string> = {
  xs: "h-7 px-2.5 text-xs rounded-lg [&_svg]:size-3.5",
  sm: "h-8 px-3 text-[13px] rounded-lg",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-[15px]",
  icon: "size-10 p-0",
  "icon-sm": "size-8 p-0 rounded-lg",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export const inputClasses =
  "h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 shadow-card transition-colors outline-none hover:border-line-strong focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/10";
