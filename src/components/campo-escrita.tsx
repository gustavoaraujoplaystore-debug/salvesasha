import { useEffect, useRef, useState } from "react";

const KEY = "diario-escrita-v1";

type Estado = Record<string, string>;

function ler(): Estado {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Estado;
  } catch {
    return {};
  }
}

/** Campo de escrita do diário, salvo automaticamente no dispositivo. */
export function CampoEscrita({
  id,
  rotulo,
  linhas = 2,
}: {
  id: string;
  rotulo: string;
  linhas?: number;
}) {
  const [valor, setValor] = useState("");
  const [salvo, setSalvo] = useState(false);
  const area = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setValor(ler()[id] ?? "");
  }, [id]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, linhas * 28)}px`;
  }, [valor, linhas]);

  function alterar(texto: string) {
    setValor(texto);
    const estado = ler();
    estado[id] = texto;
    if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(estado));
    setSalvo(true);
    window.setTimeout(() => setSalvo(false), 1200);
  }

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-primary">
        {rotulo}
      </label>
      <textarea
        id={id}
        ref={area}
        value={valor}
        onChange={(e) => alterar(e.target.value)}
        rows={linhas}
        placeholder="Escreva aqui…"
        className="mt-2 w-full resize-none rounded-xl border border-border bg-background/60 px-4 py-3 text-base leading-7 text-foreground outline-none focus:border-gold focus:ring-2 focus:ring-gold/25"
      />
      <span className={`text-xs text-gold transition-opacity ${salvo ? "opacity-100" : "opacity-0"}`}>
        Salvo
      </span>
    </div>
  );
}
