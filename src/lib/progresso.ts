import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getProgresso, salvarProgresso } from "@/lib/pagamentos.functions";

export type ProdutoId = "21dias" | "oracao30" | "bonus7";

const KEY = "jornada-progresso-v1";

type Estado = Record<string, number[]>;

function lerLocal(): Estado {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Estado;
  } catch {
    return {};
  }
}

function salvarLocal(estado: Estado) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(estado));
}

export function useProgresso(produto: ProdutoId) {
  const [concluidos, setConcluidos] = useState<number[]>([]);
  const [pronto, setPronto] = useState(false);
  const fetchProgresso = useServerFn(getProgresso);
  const saveProgresso = useServerFn(salvarProgresso);

  useEffect(() => {
    let cancel = false;
    setConcluidos(lerLocal()[produto] ?? []);
    setPronto(true);
    fetchProgresso({ data: undefined })
      .then((remoto) => {
        if (cancel) return;
        const mapa = new Map(remoto.map((r) => [r.produto, r.dias]));
        const diasRemoto = mapa.get(produto) ?? [];
        setConcluidos((atual) => {
          const uniao = Array.from(new Set([...atual, ...diasRemoto])).sort((a, b) => a - b);
          if (uniao.length !== atual.length || uniao.some((v, i) => v !== atual[i])) {
            salvarLocal({ ...lerLocal(), [produto]: uniao });
            return uniao;
          }
          return atual;
        });
      })
      .catch(() => {
        // offline: mantém local
      });
    return () => {
      cancel = true;
    };
  }, [produto, fetchProgresso]);

  const alternar = useCallback(
    (dia: number) => {
      setConcluidos((atual) => {
        const proximo = atual.includes(dia)
          ? atual.filter((d) => d !== dia)
          : [...atual, dia].sort((a, b) => a - b);
        const estado = lerLocal();
        estado[produto] = proximo;
        salvarLocal(estado);
        saveProgresso({ data: { produto, dias: proximo } }).catch(() => {
          // offline: salva localmente e tentará na próxima carga
        });
        return proximo;
      });
    },
    [produto, saveProgresso],
  );

  return { concluidos, alternar, pronto };
}

export function useProgressoGeral() {
  const [estado, setEstado] = useState<Estado>({});
  useEffect(() => setEstado(lerLocal()), []);
  return estado;
}
