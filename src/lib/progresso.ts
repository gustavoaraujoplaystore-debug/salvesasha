import { useCallback, useEffect, useState } from "react";

export type ProdutoId = "21dias" | "oracao30" | "bonus7";

const KEY = "jornada-progresso-v1";

type Estado = Record<string, number[]>;

function ler(): Estado {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Estado;
  } catch {
    return {};
  }
}

export function useProgresso(produto: ProdutoId) {
  const [concluidos, setConcluidos] = useState<number[]>([]);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    setConcluidos(ler()[produto] ?? []);
    setPronto(true);
  }, [produto]);

  const alternar = useCallback(
    (dia: number) => {
      setConcluidos((atual) => {
        const proximo = atual.includes(dia)
          ? atual.filter((d) => d !== dia)
          : [...atual, dia].sort((a, b) => a - b);
        const estado = ler();
        estado[produto] = proximo;
        window.localStorage.setItem(KEY, JSON.stringify(estado));
        return proximo;
      });
    },
    [produto],
  );

  return { concluidos, alternar, pronto };
}

export function useProgressoGeral() {
  const [estado, setEstado] = useState<Estado>({});
  useEffect(() => setEstado(ler()), []);
  return estado;
}
