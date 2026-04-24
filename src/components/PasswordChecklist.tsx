import { useMemo } from "react";
import { Check, X } from "lucide-react";

export function PasswordChecklist({ senha }: { senha: string }) {
  const rules = useMemo(
    () => [
      { label: "Pelo menos 6 caracteres", ok: senha.length >= 6 },
      { label: "Uma letra maiúscula (A–Z)", ok: /[A-Z]/.test(senha) },
      { label: "Um número (0–9)", ok: /[0-9]/.test(senha) },
      { label: "Um caractere especial (!@#$...)", ok: /[^A-Za-z0-9]/.test(senha) },
    ],
    [senha],
  );

  if (!senha) return null;

  return (
    <ul className="mt-2 space-y-1">
      {rules.map((r) => (
        <li key={r.label} className="flex items-center gap-1.5 text-xs">
          {r.ok ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <X className="h-3.5 w-3.5 text-muted-foreground/60" />
          )}
          <span className={r.ok ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}>
            {r.label}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function allPasswordRulesMet(senha: string) {
  return (
    senha.length >= 6 &&
    /[A-Z]/.test(senha) &&
    /[0-9]/.test(senha) &&
    /[^A-Za-z0-9]/.test(senha)
  );
}
