import { useTraducaoCampanha } from "@/hooks/use-idioma-checkout";
import { useState } from "react";
import { ArrowUpRight, Check, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatarMoedaCampanha, type MoedaCampanha } from "@/lib/moedas";
import {
  VALORES_UPSELL,
  percentagemMeta,
  valorOferta,
  type Crianca,
} from "@/lib/ofertas-campanhas";

type Props = {
  /** A criança destacada neste ecrã. */
  crianca: Crianca;
  /** A outra criança, como alternativa. */
  alternativas: Crianca[];
  moeda: MoedaCampanha;
  onEscolher: (valor: number, alvo: Crianca) => void;
  onRecusar: () => void;
  ocupado?: boolean;
  jaAjudou?: boolean;
};

function eurMeta(v: number, en: boolean) {
  return en
    ? `€${Math.round(v).toLocaleString("en-US")}`
    : `${Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} €`;
}

/** Upsell: a história da criança que a pessoa ainda não ajudou. */
export function UpsellOutraCrianca({ crianca: inicial, alternativas, moeda, onEscolher, onRecusar, ocupado = false, jaAjudou = true }: Props) {
  const { en, t, traduzir } = useTraducaoCampanha(moeda);
  const opcoes = [inicial, ...alternativas];
  const [selecionada, selecionar] = useState(inicial.id);
  const crianca = opcoes.find(c => c.id === selecionada) ?? inicial;
  const [escolhido, setEscolhido] = useState<number>(valorOferta(VALORES_UPSELL[1]?.valor ?? 25, moeda));
  const percentagem = percentagemMeta(crianca);
  const falta = Math.max(0, crianca.meta - (crianca.angariado ?? 0));

  const retratoCompleto = crianca.id === "scarlett" || crianca.id === "ayla";
  return (
    <div data-etapa className="mt-6 overflow-hidden rounded-2xl border border-cause/25 bg-card shadow-[var(--shadow-cause)]">
      <div role="group" aria-label={t("Ajudar outra criança", "Help another child")} className="grid grid-cols-3 gap-1 p-2">
        {opcoes.map(c => (
          <button key={c.id} type="button" disabled={ocupado} aria-pressed={c.id === crianca.id}
            className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border py-2 text-sm font-bold aria-pressed:border-cause aria-pressed:bg-cause-soft aria-pressed:text-cause"
            onClick={() => selecionar(c.id)}>
            <img src={c.foto.url} alt="" className="size-10 rounded-full object-cover object-top" />
            {c.nome}
          </button>
        ))}
      </div>
      <div key={crianca.id} data-etapa className={retratoCompleto ? "bg-slate-900" : "relative h-64"}>
        {retratoCompleto ? (
          <div className="relative isolate h-[clamp(13rem,34dvh,18rem)] overflow-hidden">
            <img src={crianca.hero.url} alt="" aria-hidden="true"
              className="absolute inset-0 size-full scale-125 object-cover opacity-60 blur-xl" />
            <img src={crianca.hero.url} alt={t(crianca.heroAlt.pt, crianca.heroAlt.en)}
              className="relative size-full object-contain" />
          </div>
        ) : (
          <>
            <img src={crianca.hero.url} alt={t(crianca.heroAlt.pt, crianca.heroAlt.en)} className="size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/45 to-black/85" aria-hidden="true" />
          </>
        )}
        <div className={retratoCompleto ? "px-5 py-4" : "absolute inset-x-5 bottom-4"}>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/80">
            {t("Ainda há mais uma história", "There is one more story")}
          </p>
          <h3 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-white">
            {t(crianca.titulo.pt, crianca.titulo.en)}
          </h3>
          <p className="mt-2 text-xs leading-5 text-white/85">
            {t(crianca.resumo.pt, crianca.resumo.en)}
          </p>
        </div>
      </div>

      <div className="p-5">
        <blockquote className="border-l-[3px] border-cause pl-3">
          <p className="text-[15px] italic leading-6 text-foreground">
            {t(crianca.citacao.pt, crianca.citacao.en)}
          </p>
          <footer className="mt-1 text-[11px] text-muted-foreground">
            {t(crianca.citacaoFonte.pt, crianca.citacaoFonte.en)}
          </footer>
        </blockquote>

        {crianca.angariado === null ? (
          <p className="mt-4 text-sm font-bold">{t(`Meta de ${eurMeta(crianca.meta, en)}`, `Goal of ${eurMeta(crianca.meta, en)}`)}</p>
        ) : <div className="mt-4">
          <div className="flex items-baseline justify-between text-[11.5px]">
            <strong className="font-extrabold">{eurMeta(crianca.angariado, en)}</strong>
            <span className="text-muted-foreground">
              {t(`meta ${eurMeta(crianca.meta, en)} · faltam ${eurMeta(falta, en)}`, `goal ${eurMeta(crianca.meta, en)} · ${eurMeta(falta, en)} to go`)}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={percentagem}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t(`Meta de ${eurMeta(crianca.meta, en)}`, `Goal of ${eurMeta(crianca.meta, en)}`)}
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-cause-info"
          >
            <div className="h-full rounded-full bg-cause transition-all duration-700" style={{ width: `${percentagem}%` }} />
          </div>
        </div>}

        <div className="mt-4 grid grid-cols-3 gap-2">
          {VALORES_UPSELL.map((opcao) => {
            const unidades = valorOferta(opcao.valor, moeda);
            const activo = escolhido === unidades;
            return (
              <Button
                variant="ghost"
                key={opcao.valor}
                type="button"
                aria-pressed={activo}
                disabled={ocupado}
                onClick={() => setEscolhido(unidades)}
                className={`block h-auto min-h-16 min-w-0 whitespace-normal rounded-lg border-[1.5px] px-1 py-2.5 text-center transition disabled:opacity-60 ${
                  activo ? "border-cause bg-cause-soft text-cause hover:bg-cause-soft hover:text-cause" : "border-border bg-background hover:bg-cause-soft"
                }`}
              >
                <span className="mb-1 flex h-4 items-center justify-center" aria-hidden="true">
                  {activo ? <Check className="size-4" strokeWidth={3} /> : null}
                </span>
                <span className={`block text-sm font-extrabold ${activo ? "underline decoration-2 underline-offset-4" : ""}`}>{formatarMoedaCampanha(unidades, moeda)}</span>
              </Button>
            );
          })}
        </div>

        <Button
          variant="ghost"
          type="button"
          onClick={() => onEscolher(escolhido, crianca)}
          disabled={ocupado}
          className="animate-chamada-doacao mt-3.5 inline-flex h-auto min-h-12 w-full items-center justify-center gap-2 whitespace-normal rounded-full bg-cause px-3 text-sm font-extrabold text-cause-foreground transition hover:bg-cause hover:text-cause-foreground hover:opacity-95 disabled:opacity-60"
        >
          <Heart className="size-4 fill-current" aria-hidden="true" />
          {t("Ajude com {amount}", "Help with {amount}").replace("{amount}", formatarMoedaCampanha(escolhido, moeda))}
        </Button>

        {opcoes.filter(c => c.id !== crianca.id).map(alternativa => (
        <a key={alternativa.id}
          href={alternativa.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3.5 flex items-center gap-2.5 rounded-xl bg-cause-soft p-2.5"
        >
          <img
            src={alternativa.foto.url}
            alt={t(alternativa.fotoAlt.pt, alternativa.fotoAlt.en)}
            loading="lazy"
            className={alternativa.id === "scarlett" ? "h-12 w-11 shrink-0 rounded-lg object-contain" : "size-11 shrink-0 rounded-lg object-cover object-top"}
          />
          <span className="min-w-0 flex-1 text-[11.5px] leading-4 text-muted-foreground">
            <strong className="block text-[12.5px] font-extrabold text-foreground">
              {t(`Preferes ajudar a ${alternativa.nome}?`, `Would you rather help ${alternativa.nome}?`)}
            </strong>
            {t(alternativa.necessidade.pt, alternativa.necessidade.en)}
          </span>
          <ArrowUpRight className="size-4 shrink-0 text-cause" aria-hidden="true" />
        </a>))}

        <Button
          variant="ghost"
          type="button"
          onClick={onRecusar}
          disabled={ocupado}
          className="mt-1.5 min-h-10 w-full rounded-full px-5 py-2 text-xs font-bold text-muted-foreground transition hover:text-foreground disabled:opacity-60"
        >
          {jaAjudou ? t("Já ajudei — não, obrigado", "I already helped — no thank you") : t("Agora não, obrigado", "Not now, thank you")}
        </Button>
      </div>
    </div>
  );
}
