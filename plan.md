# mercadomotion.ai — Plan (MVP → V1 concluída + próximos passos)

## 1) Objectives
- Entregar um marketplace “premium/imersivo” (Motionvid/AutoAE/Envato vibes) para vender **templates de motion narrativo**, **packs avulsos** e **assinatura** (mensal/anual) que libera downloads.
- Suportar **criadores** (submissão + aprovação/admin + vendas) com comissão **70%** e **repasse manual** (por enquanto).
- Vender também **ferramentas premium**:
  - (a) **acesso a ferramentas externas** (entrega pós-pagamento/instruções na Biblioteca),
  - (b) **plugins/scripts para download**,
  - (c) **gerador de roteiro com IA** no site (streaming), com seletor de modelo.
- Integrar e validar end-to-end:
  - **Clerk (email + Google) + roles** (buyer/creator/admin),
  - **Stripe Checkout + webhook** (one-off + subscription),
  - **Object Storage** para uploads e downloads protegidos,
  - **LLM** para roteiros (ChatGPT/Gemini/Claude).

**Status atual:**
- **Phase 1 concluída** (POC green).
- **Phase 2 concluída** (V1 app completa) e **testada** pelo `testing_agent_v3` (iteration 1) com fluxos core passando.
- Correções pós-teste aplicadas: preview/title fallback no form de criador, “apply to template” no AI Script navega corretamente, previews distintos para plugins/tools (preview_v=2), arquivamento de `TEST_` products, navbar/search “squish” corrigido.
- Observação: **Stripe Managed Payments indisponível por região**, mas **Stripe Checkout padrão funciona** (modo de teste e arquitetura pronta para produção).

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation)
**Goal:** provar o fluxo mais frágil (pagamento + storage + IA) antes do app.

User stories:
1. Como usuário, quero iniciar um checkout de assinatura por Stripe e receber um `checkout_url` válido.
2. Como usuário, quero validar o status do pagamento por `session_id` e ver “paid/pending/failed”.
3. Como admin, quero confirmar que webhooks do Stripe atualizam o estado (ex.: subscription status).
4. Como usuário, quero subir um arquivo (zip/mp4/png) e conseguir baixá-lo de volta via backend.
5. Como usuário, quero gerar um roteiro via IA com streaming e salvar histórico.

Steps:
- Websearch rápida: melhores práticas Stripe Checkout + webhook idempotente; catálogo com `lookup_key`; tax config para digital goods; limites upload.
- Criar `backend/test_core.py` que:
  - (Stripe) cria sessão de checkout para um `lookup_key` do CATALOG e valida resposta.
  - (Storage) faz `put_object`/`get_object` com um payload pequeno e valida roundtrip.
  - (LLM) faz 1 chamada streaming curta e valida recepção de deltas.
- Implementar no backend o mínimo necessário para o teste:
  - `payments.py` (CATALOG BRL, subscription + packs; webhook `/api/stripe/webhook`; status route).
  - `storage.py` + rotas de upload/download mínimas.
  - `ai.py` (SSE/streaming) com persistência simples em Mongo.
- Rodar `python backend/test_core.py` até ficar 100% green (sem seguir adiante com core quebrado).

**Status:** ✅ Concluída (POC green para Stripe checkout/subscription, storage e LLM).

### Phase 2 — V1 App Development (MVP)
**Goal:** app navegável e “premium” com catálogo, preview, checkout, biblioteca e painéis básicos.

User stories:
1. Como visitante, quero ver uma home “dopaminérgica” com sections claras e CTA para explorar templates.
2. Como usuário, quero navegar categorias, abrir um template e ver preview imersivo (mockups/kinetic text) + amostra em vídeo/preview.
3. Como usuário, quero assinar (mensal/anual) e, após pago, baixar templates liberados.
4. Como usuário, quero comprar um pack avulso/tool e acessar somente o que comprei.
5. Como criador, quero submeter um template (metadados + uploads) e acompanhar aprovação e vendas.

Scope (V1 entregue):
- Frontend (React):
  - Landing page premium + catálogo (Explorar/Packs/Ferramentas) + página de produto com preview (MotionPreview).
  - Pricing (assinatura) + checkout redirect + páginas de sucesso/cancelamento.
  - Biblioteca do usuário (downloads/acessos disponíveis) + histórico/itens adquiridos.
  - Auth UI com Clerk (sign-in/sign-up) + header com estado de usuário.
  - Criador: submissão com formulário, live preview e upload.
  - Admin: painel (stats, aprovação, produtos, vendas, criadores, usuários).
- Backend (FastAPI + Mongo):
  - Modelagem para products/templates/packs/tools, purchases, subscriptions, files, creator requests/submissions.
  - Regras de acesso server-side: download permitido se (assinatura ativa cobre templates elegíveis) OU (purchase do item) OU (admin/owner).
  - Stripe: assinaturas via `lookup_key` (mm_mensal, mm_anual); one-off para packs/tools; webhook idempotente.
  - Storage: upload e download protegido.
  - IA: geração de roteiro com streaming, seletor de modelo (ChatGPT/Gemini/Claude) e histórico.

Testing:
- Executar 1 rodada do testing agent (E2E: navegação, login, checkout sandbox, upload, download, IA).
- Corrigir issues e rerodar se necessário.

**Status:** ✅ Concluída e validada pelo `testing_agent_v3` (iteration 1 passou nos fluxos core).

**Fixes pós-teste (aplicados):**
- Creator ProductForm: fallback de título/cenas para manter live preview consistente.
- AI Script: botão “Aplicar no template” navega para o primeiro template quando nenhum foi escolhido.
- Previews para plugins/tools: arte distinta (preview_v=2) + upgrade one-time.
- Produtos `TEST_`: arquivados (sem hard delete).
- Navbar: evitar “squish” do search em larguras menores (ajustes de breakpoints/layout).

### Phase 3 — Features Expansion (Creators/Admin + Qualidade)
User stories:
1. Como admin, quero aprovar/rejeitar templates com feedback e publicar no catálogo.
2. Como admin, quero ver vendas, transações e status de assinaturas.
3. Como criador, quero ver ganhos (70%) e extrato por período.
4. Como usuário, quero gerenciar assinatura (portal do Stripe) e ver status atual.
5. Como usuário, quero gerar roteiros por “estilo” (SaaS, UGC, ads) e salvar versões.

Steps (atualizados):
- (Já feito) Roles (admin/creator/member) e enforcement server-side.
- (Já feito) Painel admin (Users + roles, queue de aprovação, editor/arquivar produtos, sales dashboard).
- (Já feito) Painel creator (submissões, uploads, vendas/earnings básicos).
- (Próximo) **Stripe Billing Portal** para gerenciar/cancelar/renovar assinatura.
- (Próximo) Melhorias IA:
  - presets de prompt por categoria,
  - versões por template,
  - limites/quota e UX mais clara.
- (Próximo) Marketplace de criadores:
  - termos/licença e aceite no onboarding,
  - validação de pacote (estrutura/arquivos obrigatórios) antes de enviar,
  - auditoria simples (eventos de publish/unpublish).

### Phase 4 — Polish & Hardening
User stories:
1. Como usuário, quero busca rápida e filtros (duração, formato, categoria, “SaaS motion”).
2. Como usuário, quero previews mais rápidos (cache, skeletons, lazy loading).
3. Como admin, quero auditoria simples (eventos: publish/unpublish, payouts manuais).
4. Como criador, quero checklist de qualidade e validação de arquivos antes do envio.
5. Como usuário, quero UX impecável em mobile.

Steps (atualizados):
- Performance: caching/paginação, lazy loading, thumbnails, melhorias do MotionPreview, fallbacks de reduced-motion.
- Upload hardening: limites de tamanho, tipos permitidos, checksum, varredura básica/antivírus (se aplicável).
- Observabilidade: logs e alarmes para webhook Stripe, falhas de download/storage, erros de IA.
- Seed vs produção:
  - manter itens “house” claramente como catálogo inicial (não apresentar como criadores reais),
  - evitar “mock data” em produção sem sinalização.
- Testing final: regressão completa + multi-roles + permissões e downloads.

## 3) Next Actions
1. **Stripe Billing Portal** (gerenciar assinatura) + UX de status na Biblioteca/Conta.
2. **Localização pt-BR do Clerk** (UI strings e consistência de idioma).
3. **Google Drive import** (usar connection_id `789fb61c-af41-48bb-bb06-c3787366d6c6`) para:
   - importar assets do criador (zips/mp4/thumbs) direto do Drive,
   - evitar re-upload local e simplificar fluxo.
4. **Stripe Connect** para payouts (automatizar repasses; hoje é manual).
5. **Reviews/ratings** e “quality signals” (para marketplace de criadores).

## 4) Success Criteria
- POC: Stripe checkout + webhook + status funcionando; storage upload/download OK; IA streaming OK. ✅
- V1: usuário consegue (a) explorar catálogo + previews, (b) assinar/comprar, (c) ver pagamento confirmado, (d) baixar conforme regra de acesso. ✅ (test agent iteration 1)
- Creator/admin: submissão → aprovação → publicação; tracking de vendas/comissão. ✅ (V1 básico)
- Zero vazamento de acesso: downloads bloqueados sem assinatura ativa ou purchase. ✅ (validado nos fluxos core)
- Transparência de pagamentos: **Managed Payments indisponível por região**; **Stripe Checkout padrão** é o caminho suportado. ✅