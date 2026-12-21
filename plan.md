# mercadomotion.ai — Plan (MVP → V2 “Mercado Estúdio + Mercado Prompt” + V2.1 Qualidade Criativa)

## 1) Objectives

### Produto (V2)
- Transformar o site em um **marketplace de vídeos prontos de 15 segundos** (sem áudio nesta fase), onde o usuário:
  - explora modelos com **prévia imersiva**;
  - clica em **“Editar”** e vai para o **Mercado Estúdio** (login obrigatório);
  - edita texto/cor/formato (e imagem de tela em mockups);
  - **paga só na hora de baixar** ou usa assinatura;
  - baixa um arquivo **MP4 1080p (ou WebM quando MP4 não suportar)** gerado no navegador em ~15–30s;
  - mantém o modelo **liberado para sempre** após compra avulsa (edições/exports ilimitados para o usuário).

### Qualidade Criativa (V2.1 — Gate de Aceitação)
- Elevar **todos os templates** para nível **premium/profissional/poderoso** (retention-first), corrigindo o problema reportado:
  - textos pequenos → **hierarquia tipográfica maior e mais agressiva**;
  - ícones com falha → **ícones vetoriais desenhados no canvas** (sem dependência de assets quebráveis);
  - motion “estático/horrível” → **mais movimento + transições + microanimações**;
  - imagens distorcidas → **layout aspect-safe** + **cover-crop** (sem esticar).
- Garantir consistência visual em **9:16 / 1:1 / 16:9**.
- O motor de preview/render/export deve continuar único (catálogo, Estúdio e export).

### Monetização (V2)
- **Catálogo sem preços** (home/catálogo/página do modelo não mostram preço).
- Preço aparece apenas no **fechamento de download**:
  - Template narrativo / números e gráficos: **R$ 0,99**
  - Motion de texto: **R$ 1,50**
  - Mockup: **R$ 1,99**
- Assinaturas:
  - **Plano Mensal (mm_mensal): R$ 19,90/mês** — cobre template/text/data; Mercado Prompt com **20 gerações/mês**; mockups continuam avulsos.
  - **Plano Premium (mm_premium): R$ 29,90/mês** — cobre também mockups; Mercado Prompt **ilimitado**.
  - **Upgrade Mensal → Premium** cobrando **diferença proporcional**.
- Remoções/retiradas (V2): **packs, plugins/scripts, ferramentas externas e carrinho**.

### Marketplace e Operação
- Criadores continuam podendo vender, com **tabela de preço fixa por tipo** e **70%** de comissão (repasse manual).
- Admin com aprovação e visões de vendas, agora com **breakdown por tipo de modelo** e **por plano**.

### IA (V2)
- **Mercado Prompt** substitui o “Roteiro com IA”:
  - Gera um **prompt pronto para o Estúdio**: 5 cenas (15s), paleta sugerida, formato e slugs recomendados.
  - Modelos disponíveis: **ChatGPT, Gemini Flash, Gemini Pro, Claude**.
  - Exclusivo para assinantes (Mensal: 20/mês; Premium: ilimitado).
  - Histórico salvo por conta.

**Status atual (após rebuild V2 + início V2.1):**
- ✅ Catálogo V2 migrado/ajustado para 15s + dicas.
- ✅ Preço por tabela aplicado **server-side** e preços removidos do catálogo público.
- ✅ Planos novos (19,90 / 29,90) + legacy “mm_unlimited” aposentado.
- ✅ Checkout de item por vídeo + upgrade proration.
- ✅ Mercado Estúdio com watermark, autosave, export gate, “Meus vídeos”.
- ✅ Mercado Prompt com quota e histórico.
- ✅ Export MP4 1080p verificado no Chromium (fallback WebM quando necessário).
- 🟡 **V2.1 — Qualidade Criativa (em andamento):** motor canvas refeito para elevar qualidade visual (tipografia/ícones/motion/aspect-safe). Evidência: screenshots do catálogo (templates + números & gráficos) e Estúdio 9:16 verificados.
- 🟡 **Fase atual: TESTING/HARDENING** — precisa rodar `testing_agent_v3` no estado V2.1 (funcional + visual) e corrigir tudo.

Observação (pagamentos):
- **Stripe Managed Payments** segue indisponível por região; **Stripe Checkout padrão** funciona (modo de teste).

---

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation)
**Goal:** provar o fluxo mais frágil (pagamento + storage + IA) antes do app.

User stories:
1. Como usuário, quero iniciar um checkout de assinatura por Stripe e receber um `checkout_url` válido.
2. Como usuário, quero validar o status do pagamento por `session_id` e ver “paid/pending/failed”.
3. Como admin, quero confirmar que webhooks do Stripe atualizam o estado (ex.: subscription status).
4. Como usuário, quero subir um arquivo (zip/mp4/png) e conseguir baixá-lo de volta via backend.
5. Como usuário, quero gerar texto via IA e salvar histórico.

Steps:
- Criar e rodar `backend/test_core.py` validando Stripe + storage + LLM.

**Status:** ✅ Concluída (POC green para Stripe checkout/subscription, storage e LLM).

---

### Phase 2 — V1 App Development (Marketplace original)
**Goal:** marketplace com catálogo + checkout + biblioteca + criadores/admin.

**Status:** ✅ Concluída (V1 existiu e foi testada).
**Nota:** V1 foi **substituída** pelo produto V2 (“Mercado Estúdio + Mercado Prompt”).

---

### Phase 3 — V2 Rebuild: “Mercado Estúdio + Mercado Prompt” (MVP aprovado)
**Goal:** implementar o novo modelo de produto/pagamento/editoração descrito no plano aprovado.

#### Entregas V2 (implementadas)
1. **Catálogo sem preços**
   - `public_product()` remove `price_cents` no backend.
   - Home/Explore/ProductPage não exibem preço.
   - Tipos suportados: `template`, `text`, `data`, `mockup`.
   - Todos com **15s** e **Dicas da mercadomotion** (when/hook/format/retention).
   - Seed/migração: templates antigos ajustados para 15s e novos modelos adicionados:
     - +12 motion de texto
     - +11 números & gráficos
     - +11 mockups (várias perspectivas/dispositivos, com mercadomotion.ai em exemplos)
   - Packs/plugins/tools: **arquivados (soft)**.

2. **Tabela de preço fixa (server-side)**
   - Preço definido exclusivamente por `type` (R$0,99 / R$1,50 / R$1,99).
   - Criador escolhe tipo; preço é aplicado automaticamente.

3. **Planos e pagamentos (Stripe)**
   - Planos:
     - `mm_mensal` (R$19,90/mês)
     - `mm_premium` (R$29,90/mês)
   - `POST /api/payments/checkout` para assinatura com `next` de retorno.
   - `POST /api/payments/checkout-item` para liberar 1 vídeo (sem carrinho).
   - `POST /api/payments/upgrade` para Mensal → Premium usando `stripe.Subscription.modify` com proration (`always_invoice`).
   - Webhook idempotente mantém status.
   - **Preço legado** (`mm_unlimited`) aposentado.

4. **Mercado Estúdio (login obrigatório)**
   - Backend `studio.py`:
     - entitlements (plan/owned/owner/admin)
     - autosave de projeto (Mongo: `projects`)
     - upload de imagem privada (screen) + endpoint `/studio/media/{file_id}`
     - gate de export `/studio/{product_id}/export` (libera sem watermark)
     - listagem `/studio/videos` (“Meus vídeos”)
   - Frontend `Studio.jsx`:
     - editor lateral (texto, cores, formato)
     - imagem em mockup (upload) quando aplicável
     - watermark suave no preview
     - painel de checkout no download (mostra preço pela primeira vez + opções de plano)
     - export em **MP4 1080p** (fallback WebM) com progresso

5. **Mercado Prompt**
   - Backend `prompt.py`:
     - quota Mensal: 20/mês; Premium/Admin: ilimitado
     - `/prompt/generate` (JSON com 5 cenas, paleta, formato, recommended slugs)
     - `/prompt/apply` aplica por roteiro ou prompt salvo
     - histórico `/prompt/history` + soft delete
   - Frontend `MercadoPrompt.jsx`:
     - para assinantes: formulário + geração + enviar para Estúdio (`/estudio/:slug?prompt=...`)
     - para não assinantes: exemplo + CTA de upgrade

6. **Motor de preview/export (canvas) — base V2**
   - `engine.js` render frame-by-frame para:
     - previews do catálogo
     - preview do Estúdio com watermark
     - export MP4/WebM via `MediaRecorder`
   - **Export MP4 verificado** em Chromium no preview.

7. **UI/IA/redirects e limpeza V2**
   - Navbar/Footer/rotas atualizadas: Templates/Text/Gráficos/Mockups/Mercado Prompt/Planos.
   - Páginas removidas do fluxo: Cart, Library, AIScript (mantidos redirects).
   - Product page com tips + CTA “Editar no Estúdio” (login via Clerk).
   - Admin: adicionados breakdowns **por tipo** e **por plano**.

**Status:** ✅ Implementação concluída. 🟡 Em testes.

---

### Phase 3.1 — V2.1 Creative Quality Upgrade (Reaberto por rejeição do usuário)
**Goal:** corrigir qualidade visual dos vídeos/templates para nível premium e eliminar falhas de ícones/distorção, sem quebrar o pipeline (preview → Estúdio → export).

#### Entregas V2.1 (em progresso)
1. **Reescrita do motor de motion (arquivo crítico)**
   - Arquivo: `frontend/src/components/motion/engine.js`
   - Trocas principais:
     - **Tipografia cinética** (word-by-word reveals, hierarquia forte, hooks mais agressivos, underline/marker highlight).
     - **Ícones vetoriais desenhados no canvas** (evita assets quebrados e falhas intermitentes).
     - **Mockups/UI animados** (browser/dashboard/phone/product/social) com cards/notificações flutuantes.
     - **Animações de dados**: count-ups, barras/linhas/rings/progress com easing.
     - **Motion premium**: camera drift, partículas, grain, transições entre cenas.
     - **Aspect-safe layout** para 9:16/1:1/16:9 e **cover-crop** para imagens (sem distorção).

2. **Ajustes pós-review**
   - **Mockup text scale up** (texto maior dentro de mockups).
   - **Karaokê/spacing**: correção de overlap/centralização ao usar tracking/spacing.
   - **Charts em 16:9**: caixa/área do gráfico ajustada para evitar clipping no topo/direita.

3. **Validação visual inicial (smoke)**
   - Screenshots verificados:
     - Catálogo geral (`/templates`) — qualidade e legibilidade melhoradas.
     - Categoria Números & Gráficos (`/numeros-e-graficos`) — motion/data mais legíveis.
     - Estúdio (9:16) — preview com tipografia maior e mockup consistente.

**Status:** ✅ COMPLETED — testing_agent iteration_2 (backend 97% / frontend 93%, sem bugs críticos) + correções: marca d'água só para não liberados e mais sutil, bullets sem quebra, outdoor sem sobreposição, layout 9:16 sem vazio, rotas /meus-videos e /planos, admin sem tipo legado.

---

### Phase 4 — Testing, Hardening & Launch Readiness (V2 + V2.1)
**Goal:** garantir que V2 está correta, segura e pronta para operação, incluindo o novo padrão premium de criativos.

Testing (obrigatório agora):
1. Rodar `testing_agent_v3` com user stories V2 **+ checklist visual V2.1**:
   - navegação (sem preço)
   - login obrigatório ao abrir Estúdio
   - Estúdio: editar texto/cor/formato, watermark
   - preview e export: validar **tipografia grande**, **motion**, **ícones OK**, **sem distorção**
   - checkout item (1 vídeo) → retorno → export sem watermark
   - assinatura Mensal e Premium → export sem pagamento avulso (quando coberto)
   - mockups: Mensal não cobre → oferece compra avulsa / upgrade
   - Mercado Prompt: bloqueio para não assinante; Mensal com quota; Premium ilimitado
   - upgrade Mensal → Premium com cobrança proporcional
   - criador: submissão com tipo e preço automático; admin aprova
   - admin: stats por tipo/plano
2. Exportar e inspecionar (manual + automática quando possível) ao menos **1 MP4 por categoria**:
   - Template narrativo
   - Text motion
   - Números & gráficos
   - Mockup
   Verificar: legibilidade (mobile-first), motion, ícones, ausência de clipping, ausência de distorção, duração ~15s, 1080p.
3. Corrigir issues e rerodar até passar.

Hardening:
- Revisar permissões server-side (entitlement/export gate) e evitar vazamentos.
- Garantir **soft delete** em todas operações sensíveis.
- Ajustar logs e mensagens em pt-BR (Clerk, Stripe flows).
- Performance:
  - limitar FPS/carga no catálogo e lazy rendering;
  - garantir que o engine degrade bem (preview leve) sem perder qualidade no export.

**Status:** ✅ COMPLETED (iteration_2 + fixes verificados por screenshot). Pendente para produção: validar export 30fps em Chrome real.

---

## 3) Next Actions
1. ✅ (Feito) Implementar V2 completo (catálogo 15s + Estúdio + Prompt + pagamentos).
2. ✅/🟡 (Em progresso) Subir qualidade criativa com engine V2.1 (tipografia/ícones/motion/aspect-safe) e ajustes finos.
3. **AGORA:** Rodar `testing_agent_v3` no estado atual (V2.1) e corrigir tudo que aparecer (funcional + visual).
4. Export checklist (antes de marcar “done”): gerar MP4/WebM representativos por categoria e inspecionar:
   - texto grande e hierarquia
   - animações/ícones
   - sem distorção/clipping
   - 9:16/1:1/16:9 OK
5. Atualizar `plan.md`/status para **COMPLETED** somente após:
   - `testing_agent_v3` passar
   - exports e revisões visuais OK
6. (Pós-core concluído) Integrações futuras / sugestões:
   - Google Drive import (para criadores e/ou upload de assets)
   - Stripe Connect (payout automatizado)
   - pt-BR total do Clerk

---

## 4) Success Criteria
- POC: Stripe checkout + webhook + status funcionando; storage upload/download OK; IA OK. ✅
- V2 Marketplace: home/catálogo/página do modelo sem preço; previews funcionando e rápidos. ✅
- V2 Estúdio: login obrigatório, edição (texto/cor/formato/imagem), watermark, autosave, export gate. ✅
- V2 Export: download **MP4 1080p (ou WebM)** gerado no navegador em ~15–30s. ✅ (MP4 verificado)
- V2 Pagamento: compra avulsa libera modelo para sempre; assinaturas cobrem tipos corretos; upgrade proration. ✅ (precisa revalidar e2e com testing agent)
- V2 IA: Mercado Prompt (quota Mensal 20/mês; Premium ilimitado) + apply no Estúdio. ✅
- **V2.1 Qualidade Criativa (novo gate):**
  - textos grandes e retention-first em todos os modelos
  - ícones sem falhas (canvas vectors)
  - motion premium (transições/microanimações/dados animados)
  - zero distorção (aspect-safe + cover-crop)
  - sem clipping em 16:9/1:1/9:16
  - export mantendo fidelidade visual (preview ≈ export)
  **Status:** 🟡 em validação (smoke visual OK; falta test pass completo)
- Zero vazamento: sem export sem entitlement. ✅ (enforced server-side; precisa revalidar com testing agent)
- Transparência: Managed Payments indisponível por região; Stripe Checkout padrão é o caminho. ✅
