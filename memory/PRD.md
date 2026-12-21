# mercadomotion.ai — PRD

## Problem
Marketplace (pt-BR, BRL) for editable narrative motion templates, one-off packs, premium tools (external-tool access, downloadable plugins/scripts, AI script generator), subscriptions + individual purchases, third-party creators. Immersive "dopaminergic" homepage with live template previews (refs: Motionvid, AutoAE, Envato). Admin: kauasocialmedia7@gmail.com.

## Implemented (Dec 2026)
- Auth: Emergent-managed Clerk (email + Google); roles buyer/creator/admin; admin = configured email.
- Catalog: 36 house items (templates, packs, plugins, tools) with live code-rendered motion previews; explore filters/search; product page with personalization.
- Cart + Stripe checkout (one-off) and subscriptions (Ilimitado Mensal R$59,90 / Anual R$479); webhook/status entitlement.
- Library: gated downloads (purchase or active subscription), external-tool access instructions.
- Creator: application, product submit with live preview + file upload (object storage), sales & payouts (creator commission).
- Admin: stats, approval queue, product edit/archive (soft), sales, creators, users.
- AI script generator: GPT-5.5, Gemini, Claude, streaming, quota, "apply to template".

## Backlog
- pt-BR Clerk sign-in localization; Google Drive asset import; creator payout automation (Stripe Connect); reviews; reference-site analysis (altoae.online DNS failed).
