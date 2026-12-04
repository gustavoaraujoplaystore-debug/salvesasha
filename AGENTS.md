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
- Reuse the original order and Stripe PaymentIntent for retries; only off-session-authorized cards may be charged directly, while all other customers use expiring signed links, preventing duplicate or unauthorized charges.

## Campaign totals
- Keep Shamila's optional fee and total calculation in the tested currency utilities, shared by custom amounts and preset checkout actions, to prevent display/charge mismatches.

## Campaign entry
- Reuse the homepage view inside Shamila's page but never paint it: the campaign must be the first thing drawn on screen, so no flash of the main site is visible; this preserves the campaign URL without a redirect or duplicated homepage content.
