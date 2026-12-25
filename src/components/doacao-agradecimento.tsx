import type { IdiomaCampanha } from "@/lib/pais-campanha";
import { traduzirCampanha, usaTextoIngles } from "@/lib/traducao-campanhas";
import { Check, Heart, MessageCircle, Pill } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DoacaoAgradecimento({
  campanha,
  valorFormatado,
  linkWhatsApp,
  onVoltar,
  valorExtraFormatado,
  onExtra,
  lang = "pt-PT",
}: {
  lang?: IdiomaCampanha;
  valorExtraFormatado?: string | undefined;
  onExtra?: () => void;
  campanha: string;
  valorFormatado: string;
  linkWhatsApp: string;
  onVoltar: () => void;
}) {
  const en = usaTextoIngles(lang);
  const traduzir = (texto: string) => traduzirCampanha(lang, texto);
  return (
    <div data-etapa className="mt-4 overflow-hidden rounded-xl border border-cause/20 bg-cause-soft/60 px-4 py-4 text-center" role="status" aria-live="polite">
      <div className="relative mx-auto flex size-10 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-cause/10" />
        <span className="relative flex size-9 items-center justify-center rounded-full bg-cause text-cause-foreground shadow-[var(--shadow-cause)]">
          <Check className="size-5" strokeWidth={3} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-[11px] font-extrabold uppercase text-cause">{traduzir(en ? "Payment confirmed" : "Pagamento confirmado")}</p>
      <h3 className="mt-1 font-serif text-xl font-bold leading-tight text-foreground">{traduzir(en ? "Thank you for your generous heart!" : "Obrigado pelo teu coração generoso!")}</h3>
      <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
        {traduzir(en ? "Your donation of " : "O teu donativo de ")}<strong className="text-foreground">{valorFormatado}</strong>{traduzir(en ? ` was received and will help ${campanha}. May this act of love come back to you as blessings.` : ` foi recebido e vai ajudar ${campanha}. Que este gesto de amor volte para ti em bênçãos.`)}
      </p>
      <div className="mx-auto mt-2 flex max-w-xs items-center justify-center gap-2 text-xs font-semibold text-cause">
        <Heart className="size-4 fill-current" aria-hidden="true" />
        {traduzir(en ? "Your help makes a difference." : "A tua ajuda faz a diferença.")}
      </div>
      {valorExtraFormatado && onExtra ? (
        <div className="relative mt-6 overflow-hidden rounded-2xl border-2 border-dashed border-cause/40 bg-card p-5 text-left shadow-[var(--shadow-cause)]">
          <span className="absolute right-3 top-3 rounded-full bg-cause px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-cause-foreground">{traduzir(en ? "One-time offer" : "Oferta única")}</span>
          <div className="flex size-11 items-center justify-center rounded-full bg-cause-soft text-cause">
            <Pill className="size-5" aria-hidden="true" />
          </div>
          <h4 className="mt-3 font-serif text-xl font-bold leading-snug text-foreground">{traduzir(en ? "Would you like to go a little further?" : "Queres ir um pouco mais longe?")}</h4>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {traduzir(en ? "With an extra " : "Com mais ")}<strong className="text-foreground">{valorExtraFormatado}</strong>{traduzir(en ? " you help buy essential medicine for the next days of treatment. A small gesture that eases pain and brings hope." : " ajudas a comprar medicamentos essenciais para os próximos dias de tratamento. Um pequeno gesto que alivia a dor e traz esperança.")}
          </p>
          <Button
            variant="ghost"
            type="button"
            onClick={onExtra}
            className="animate-chamada-doacao mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-cause px-5 py-3 text-sm font-extrabold text-cause-foreground transition hover:opacity-95"
          >
            <Heart className="size-4 fill-current" aria-hidden="true" />
            {traduzir(en ? `Yes, I want to help with ${valorExtraFormatado}` : `Sim, quero ajudar com ${valorExtraFormatado}`)}
          </Button>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">{traduzir(en ? "Secure one-time payment. You can skip this offer." : "Pagamento único e seguro. Podes ignorar esta oferta.")}</p>
        </div>
      ) : null}
      <div className="mt-3 grid grid-cols-2 items-stretch gap-2">
      <Button asChild variant="ghost" className="h-auto min-h-10 min-w-0 whitespace-normal rounded-lg bg-cause px-2 py-2 text-xs font-extrabold text-cause-foreground transition hover:bg-cause hover:text-cause-foreground hover:opacity-95">
      <a
        href={linkWhatsApp}
        target="_blank"
        rel="noopener noreferrer"
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        {traduzir(en ? "Share this story" : "Partilhar esta história")}
      </a>
      </Button>
      <Button variant="ghost" type="button" onClick={onVoltar} className="h-auto min-h-10 min-w-0 whitespace-normal rounded-lg px-2 py-2 text-xs font-bold text-muted-foreground transition hover:bg-card/70 hover:text-foreground">
        {traduzir(en ? "Back to the story" : "Voltar à história")}
      </Button>
      </div>
    </div>
  );
}
