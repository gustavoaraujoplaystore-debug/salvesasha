import { Check, Heart, MessageCircle } from "lucide-react";

export function DoacaoAgradecimento({
  campanha,
  valorFormatado,
  linkWhatsApp,
  onVoltar,
}: {
  campanha: string;
  valorFormatado: string;
  linkWhatsApp: string;
  onVoltar: () => void;
}) {
  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-cause/20 bg-cause-soft/60 px-5 py-8 text-center" role="status" aria-live="polite">
      <div className="relative mx-auto flex size-20 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-cause/10" />
        <span className="relative flex size-16 items-center justify-center rounded-full bg-cause text-cause-foreground shadow-[var(--shadow-cause)]">
          <Check className="size-8" strokeWidth={3} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-5 text-xs font-extrabold uppercase tracking-widest text-cause">Pagamento confirmado</p>
      <h3 className="mt-2 font-serif text-3xl font-bold leading-tight text-foreground">Obrigado pelo teu coração generoso!</h3>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
        O teu donativo de <strong className="text-foreground">{valorFormatado}</strong> foi recebido e vai ajudar {campanha}. Que este gesto de amor volte para ti em bênçãos.
      </p>
      <div className="mx-auto mt-5 flex max-w-xs items-center justify-center gap-2 rounded-xl bg-card/80 px-4 py-3 text-sm font-semibold text-cause">
        <Heart className="size-4 fill-current" aria-hidden="true" />
        A tua ajuda faz a diferença.
      </div>
      <a
        href={linkWhatsApp}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-cause px-5 py-3 text-sm font-extrabold text-cause-foreground shadow-[var(--shadow-cause)] transition hover:opacity-95"
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        Partilhar esta história
      </a>
      <button type="button" onClick={onVoltar} className="mt-3 min-h-11 w-full rounded-full px-5 py-3 text-sm font-bold text-muted-foreground transition hover:bg-card/70 hover:text-foreground">
        Voltar à história
      </button>
    </div>
  );
}
