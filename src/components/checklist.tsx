import { useEffect, useState } from "react";

const KEY = "checklist-rotina-v1";

function ler(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Record<string, boolean>;
  } catch {
    return {};
  }
}

/** Checklist marcável, salvo automaticamente no dispositivo. */
export function Checklist({ itens }: { itens: readonly string[] }) {
  const [marcados, setMarcados] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setMarcados(ler());
  }, []);

  function alternar(item: string) {
    setMarcados((atual) => {
      const proximo = { ...atual, [item]: !atual[item] };
      if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(proximo));
      return proximo;
    });
  }

  return (
    <ul className="space-y-3">
      {itens.map((item) => {
        const ativo = Boolean(marcados[item]);
        return (
          <li key={item}>
            <button
              type="button"
              onClick={() => alternar(item)}
              aria-pressed={ativo}
              className="flex w-full items-center gap-3 rounded-lg px-1 py-1 text-left transition hover:bg-secondary/40"
            >
              <span
                className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border text-xs transition ${
                  ativo ? "border-gold bg-gold/15 text-gold" : "border-border text-transparent"
                }`}
              >
                ✓
              </span>
              <span className={ativo ? "text-foreground line-through" : "text-muted-foreground"}>
                {item}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
