import { useEffect, useRef, useState } from "react";
import { SearchInput } from "./form";

/**
 * Search box that types instantly but reports changes after a short pause (for URL-backed filters).
 * External changes to `value` (back button, "clear filters") flow back into the box.
 */
export function DebouncedSearch({
  value,
  onChange,
  placeholder,
  className,
  delay = 280,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  delay?: number;
}) {
  // text = what's in the box, synced = last `value` seen, pushed = last text we reported.
  const [s, setS] = useState({ text: value, synced: value, pushed: value });
  if (value !== s.synced) {
    // Our own report landing → keep typing undisturbed; anything else is an outside change.
    setS(value === s.pushed ? { ...s, synced: value } : { text: value, synced: value, pushed: value });
  }

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    if (s.text === s.synced || s.text === s.pushed) return;
    const id = setTimeout(() => {
      setS((p) => ({ ...p, pushed: p.text }));
      onChangeRef.current(s.text);
    }, delay);
    return () => clearTimeout(id);
  }, [s.text, s.synced, s.pushed, delay]);

  return <SearchInput className={className} value={s.text} onChange={(text) => setS((p) => ({ ...p, text }))} placeholder={placeholder} />;
}
