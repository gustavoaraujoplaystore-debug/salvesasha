import { useTraducaoCampanha } from "@/hooks/use-idioma-checkout";
import { useState } from "react";
import { Check, Heart } from "lucide-react";
import { formatarMoedaCampanha, type MoedaCampanha } from "@/lib/moedas";
import {
  VALORES_OFERTA,
  valorOferta,
  type CampanhaId,
  type Crianca,
} from "@/lib/ofertas-campanhas";

export type EscolhaOferta = { id: CampanhaId; valor: number };

type Props = {
  /** As outras crianças — nunca a da página em que a pessoa está. */
  criancas: Crianca[];
  moeda: MoedaCampanha;
  onAvancar: (escolhas: EscolhaOferta[]) => void;
  onRecusar: () => void;
  ocupado?: boolean;
};

/** Order bump: ajudar outra criança, com valores escolhidos e pagamento único. */
export function OfertaOutrasCriancas({ criancas, moeda, onAvancar, onRecusar, ocupado = false }: Props) {
  const { en, t, traduzir } = useTraducaoCampanha(moeda);
  const [ligadas, setLigadas] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(criancas.map((c) => [c.id, true])),
  );
  const [valores, setValores] = useState<Record<string, number>>(() =>
    Object.fromEntries(criancas.map((c) => [c.id, VALORES_OFERTA[VALORES_OFERTA.length - 1] ?? 20])),
  );

  const escolhidas = criancas.filter((c) => ligadas[c.id]);
  const totalUnidades = escolhidas.reduce((s, c) => s + valorOferta(valores[c.id] ?? 0, moeda), 0);

  function alternar(crianca: Crianca) {
    setLigadas((atual) => ({ ...atual, [crianca.id]: !atual[crianca.id] }));
  }

  function escolherValor(crianca: Crianca, valor: number) {
    setValores((atual) => ({ ...atual, [crianca.id]: valor }));
    setLigadas((atual) => ({ ...atual, [crianca.id]: true }));
  }

  const rotulo =
    escolhidas.length === 0
      ? t("Escolhe uma criança para ajudar", "Choose a child to help")
      : escolhidas.length === 1
        ? t(`Ajudar a ${escolhidas[0]?.nome}`, `Help ${escolhidas[0]?.nome}`)
        : t("Sim, quero ajudar as duas", "Yes, I want to help both");

  function avancar() {
    if (escolhidas.length === 0) return;
    onAvancar(
      escolhidas.map((c) => ({ id: c.id, valor: valorOferta(valores[c.id] ?? 0, moeda) })),
    );
  }

  return (
    <div className="relative mt-6 rounded-2xl border-2 border-dashed border-cause/45 bg-card p-4 pb-3.5 shadow-[var(--shadow-cause)]">
      <span className="absolute -top-3 left-4 rounded-full bg-cause px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-cause-foreground">
        {t("Ajudar outra criança", "Help another child")}
      </span>

      <p className="mt-1 text-base font-extrabold leading-snug">{t("Há mais duas crianças à espera de ti", "There are two more children waiting for you")}</p>
      <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
        {t("Escolhe quem queres ajudar e o valor do teu donativo. Um pequeno gesto também faz a diferença.", "Choose who you want to help and the amount of your gift. A small gesture makes a difference too.")}
      </p>

      <div className="mt-3.5 grid gap-2.5">
        {criancas.map((crianca) => {
          const ligada = Boolean(ligadas[crianca.id]);
          return (
            <div
              key={crianca.id}
              className={`relative flex gap-3 rounded-2xl border-[1.5px] p-2.5 transition ${
                ligada ? "border-cause bg-cause-soft" : "border-border bg-background"
              }`}
            >
              <img
                src={crianca.foto.url}
                alt={t(crianca.fotoAlt.pt, crianca.fotoAlt.en)}
                loading="lazy"
                className="size-16 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1 pr-5">
                <p className="text-sm font-extrabold">{t(`Ajudar a ${crianca.nome}`, `Help ${crianca.nome}`)}</p>
                <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                  {t(crianca.necessidade.pt, crianca.necessidade.en)}
                </p>
                <div className="mt-2 flex items-stretch gap-1.5">
                  {VALORES_OFERTA.map((valor) => {
                    const activo = ligada && (valores[crianca.id] ?? 0) === valorOferta(valor, moeda);
                    return (
                      <button
                        key={valor}
                        type="button"
                        aria-pressed={activo}
                        disabled={ocupado}
                        onClick={() => escolherValor(crianca, valor)}
                        className={`min-h-9 rounded-md border px-1.5 text-xs font-extrabold transition disabled:opacity-60 ${
                          activo
                            ? "border-cause bg-cause text-cause-foreground"
                            : "border-border bg-background text-cause"
                        }`}
                      >
                        {formatarMoedaCampanha(valorOferta(valor, moeda), moeda)}
                      </button>
                    );
                  })}
                  <a
                    href={crianca.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-9 flex-1 items-center justify-center rounded-md border border-cause px-1 text-center text-[10px] font-extrabold leading-3 text-cause"
                  >
                    {t("Quero ajudar com mais ↗", "I want to give more ↗")}
                  </a>
                </div>
              </div>
              <button
                type="button"
                aria-pressed={ligada}
                aria-label={t(`Selecionar ${crianca.nome}`, `Select ${crianca.nome}`)}
                disabled={ocupado}
                onClick={() => alternar(crianca)}
                className={`absolute right-2 top-2 grid size-5 place-items-center rounded-full border text-[11px] font-black transition disabled:opacity-60 ${
                  ligada ? "border-cause bg-cause text-cause-foreground" : "border-border bg-background text-transparent"
                }`}
              >
                <Check className="size-3" strokeWidth={4} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-border pt-2.5 text-xs text-muted-foreground">
        <span>{t("Total do teu apoio", "Your total support")}</span>
        <strong className="text-lg font-black text-foreground">{formatarMoedaCampanha(totalUnidades, moeda)}</strong>
      </div>

      <button
        type="button"
        onClick={avancar}
        disabled={ocupado || escolhidas.length === 0}
        className="animate-chamada-doacao mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-cause px-5 text-sm font-extrabold text-cause-foreground transition hover:opacity-95 disabled:opacity-60"
      >
        <Heart className="size-4 fill-current" aria-hidden="true" />
        {rotulo}
      </button>
      <button
        type="button"
        onClick={onRecusar}
        disabled={ocupado}
        className="mt-1.5 min-h-10 w-full rounded-full px-5 py-2 text-xs font-bold text-muted-foreground transition hover:text-foreground disabled:opacity-60"
      >
        {t("Agora não, obrigado", "Not now, thank you")}
      </button>
      <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
        {t("Pagamento único e seguro · podes escolher só uma", "One secure payment · you can pick just one")}
      </p>
    </div>
  );
}
