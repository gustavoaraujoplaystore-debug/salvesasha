<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Payment retries
- Telegram refusal notices use the verified Stripe webhook's stored decline code, falling back to the error code or an explicit unknown reason; never forward raw provider messages or card data.
- Reuse the original order and Stripe PaymentIntent for retries; only off-session-authorized cards may be charged directly, while all other customers use expiring signed links, preventing duplicate or unauthorized charges.

## Campaign totals
- Keep campaign percentage fees and total calculation in the tested currency utilities, shared by custom amounts and preset checkout actions, to prevent display/charge mismatches.

## Campaign entry
- Reuse the homepage through the shared invisible entry wrapper for campaign and payment pages; never paint or announce it, preserving each URL and preventing a visible homepage flash.

## Public landing pages
- Keep the nutrition homepage separate from the devotional page at `/deus`; devotional navigation points to `/deus` so existing product payments and access remain unchanged.

## Checkout localization
- Resolve visitor country separately from payment currency and share render-time translations across campaign and offer screens, so euro payments can preselect Spain without changing Portugal.
- Translate campaign languages other than Portuguese and English from the English copy through `traduzirCampanha`, one dictionary per language with a key-parity test, so a new language cannot silently miss strings.
- Keep country and Stripe language separate: Canadian English must preselect Canada, Brazilian Portuguese Brazil; translate product checkout presentation without changing its BRL pricing.

## Campaign upsell triggers
- Reuse the campaign upsell in an optional pre-payment dialog with tested timing guards; preserve the original checkout and acknowledge only the separately approved offer to avoid treating abandoned payments as paid.
- Persist unpaid checkout entry for navigation returns, but require a separate exit recorded by visibilitychange hidden or pagehide before reacting to window focus; Stripe iframe focus is not abandonment. Clear the entry after approval so returning never implies abandonment of a paid order.


## Campaign page loading
- Private Telegram transaction notices resolve the campaign separately from ad UTM attribution and use the stored request-country code, never currency, so missing attribution or country stays explicit.
- Resolve campaign country and currency in the root loader during server render and seed `IdiomaCheckoutProvider` with it, so pages paint from the HTML; the browser lookup is only the fallback.
- Campaign galleries use the resized `-grande` and `-mini` image assets; only the first photo loads eagerly, and the hidden homepage copy must not load its hero image.
- Campaign-path files import the payment form from `cartao-form-lazy` so Stripe loads only on first interaction; fonts are self-hosted `@fontsource-variable` imports in `styles.css`, and the Meta and Utmify scripts load through `aposCarregar`, keeping third parties off first paint.

## Donor ebook delivery
- Register the ebook delivery from `rastrearVendaAprovada`, the one step every paid path reaches, with eligibility and delay in `envio-ebook.ts`; one row per email in `envios_ebook` so renewals and extra offers never resend. The PDF is built by `scripts/gerar-ebook.py` and read from the private `ebooks` bucket, never from a public URL.
- Send donor ebooks from the Cloudflare scheduled handler every 15 minutes or the authenticated job route, which reads due `envios_ebook` rows and writes each real outcome back; a paused email service leaves rows scheduled instead of failed, so the admin record never claims an unsent email.

## Campaign payment naming
- Tag campaign offer keys with `-oferta-order-bump` or `-oferta-upsell` and persist the derived `oferta_tipo` for private Telegram notices; preserve origin lookup and never guess the type of legacy extras.
- Read and write the internal name of campaign payments only through `produto-gorjeta.ts` (product value, placeholder email, default ad-campaign value); it writes the current name and still reads the legacy one, so records created before the rename keep working.
- Keep the order product constraint compatible with both current and legacy campaign product names, so renamed payments and in-flight orders can both be recorded.

## Meta purchase events
- Resolve a campaign order's Meta pixel, source page and currency only through `pixels.ts` (`pixelDaCampanha`, `paginaDaCampanha`, `moedaDoEvento`), used by both the browser Purchase (`trackSingle`) and the server send; no hardcoded or env-overridden campaign pixel IDs, so both copies reach the same pixel and deduplicate.

## Monthly payment presentation
- Campaign payment summaries and forms use the frequency captured for that payment attempt, not the live selector; show the monthly amount and automatic renewal clearly while keeping extra offers one-time.

## Shamila first paint
- Render Shamila's sized priority poster before mounting its video on a user gesture, and defer offscreen story sections with content-visibility; this reduces first-paint work without changing the payment form. Do not preload its large font faces: the throttled check showed they compete with render-blocking CSS.

## Subscription notices
- Telegram identifies subscriptions from stored monthly/renewal flags or a Stripe subscription reference, never from the selected UI tab; a legacy reference alone does not prove its billing interval.
