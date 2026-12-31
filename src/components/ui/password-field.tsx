"use client";

import { useId, useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Field, Input } from "./field";

/** Password box with a show/hide button, so a typing mistake can be seen before it is saved. */
export function PasswordField({ label, error, hint, ...rest }: Omit<ComponentProps<"input">, "type"> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={id}>
      <div className="relative">
        <Input {...rest} id={id} type={shown ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={error ? true : undefined} className="pr-11" />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-faint hover:text-ink"
        >
          <Icon className="size-4" aria-hidden />
        </button>
      </div>
    </Field>
  );
}
