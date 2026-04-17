# FluxoAgil - SaaS de Gestão de Escalas Hospitalares

Este projeto implementa a lógica central do FluxoAgil, um SaaS para gerenciamento de escalas médicas, trocas de turno e cobrança de hospitais.

## Arquitetura do Banco de Dados Firestore

Para garantir que as consultas de turnos disponíveis sejam eficientes e suportar as regras de conformidade (como o limite de 24h contínuas), a estrutura do banco de dados no Firestore é otimizada em coleções principais, desnormalizando dados onde for necessário para leituras rápidas:

### Coleções

1. **`users` (Profissionais / Gestores)**
   - Armazena as informações de cada profissional.
   - Campos: `id`, `name`, `email`, `role` (medico, gestor), `specialties` (array), `maxConsecutiveHours` (default 24).

2. **`departments` (Setores)**
   - Armazena os setores do hospital (ex: UTI, Emergência).
   - Campos: `id`, `name`, `hospitalId`.

3. **`shifts` (Turnos / Escalas)**
   - Representa os turnos criados (manhã, tarde, noite) e a quem estão alocados.
   - Campos:
     - `id`, `departmentId`, `date` (Timestamp), `period` (morning, afternoon, night).
     - `startTime` e `endTime` (Timestamps, essenciais para validar limites de horas).
     - `assignedUserId` (null se disponível).
     - `specialtyRequired` (para filtrar quem pode pegar o turno).
     - `status` (open, assigned).
   - **Eficiência**: Para buscar turnos disponíveis, criamos índices compostos no Firestore em `status` == 'open' e `specialtyRequired`, permitindo consultas rápidas `where("status", "==", "open").where("specialtyRequired", "in", userSpecialties)`.

4. **`shift_exchange_requests` (Trocas de Turno)**
   - Para gerenciar solicitações de troca.
   - Campos: `id`, `shiftId`, `requestingUserId`, `status` (pending, approved, rejected).
   - Quando um médico solicita troca, o status do turno muda, ou uma solicitação é criada e notifica outros qualificados.

### Regra de Conformidade (Limite de 24h)

Antes de permitir que um médico assuma um turno, o backend ou a lógica de cliente robusta (idealmente validado por Firebase Security Rules ou Cloud Functions) deve consultar os `shifts` atribuídos àquele usuário nas últimas 24h e nas próximas 24h a partir do início do turno desejado. Se a soma das horas contíguas exceder 24h, a operação é bloqueada.

## Estratégia de Integração com Stripe

Para um modelo SaaS B2B hospitalar, o faturamento geralmente é feito por uso ou capacidade.

1. **Cobrança por "Leito Ativo" ou "Número de Usuários":**
   - Utilizamos **Stripe Billing** (Subscriptions) com o modelo de **Metered Billing** (Cobrança Medida) ou **Per-seat Pricing** (Preço por assento).
   - **Per-seat Pricing (Número de Usuários):**
     - O hospital tem uma assinatura base no Stripe. Quando um novo médico é adicionado à base do hospital no Firestore, disparamos um Webhook (ou Cloud Function) que atualiza o `quantity` do plano de assinatura no Stripe (`stripe.subscriptions.update(subId, { items: [{ id: itemId, quantity: newCount }] })`).
   - **Metered Billing (Uso dinâmico ex: leitos):**
     - Criamos um Produto no Stripe com preço "Usage-based" (Medido). Periodicamente (ou ao fechar o mês), o sistema relata o uso via Stripe API (ex: número máximo de leitos ativos no mês).

2. **Fluxo do Checkout:**
   - O gestor hospitalar cria a conta e é redirecionado ao Stripe Checkout Session para configurar o cartão.
   - Uma vez configurado, webhooks mantêm o status da assinatura atualizado no Firestore para restringir/permitir acesso à plataforma.
