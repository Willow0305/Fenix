# Decisões técnicas

## Como registrar

Cada decisão usa um identificador estável, estado, contexto, decisão e consequências.

Estados:

- **Aceita:** base da arquitetura; mudança exige nova decisão.
- **Provisória:** suficiente para a Fase 0, mas depende de validação.
- **Proposta:** ainda não orienta implementação funcional.
- **Substituída:** mantida para histórico e apontada para a decisão nova.

## DT-001 — Monorepo com npm workspaces

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

Web, API e pacotes compartilhados precisam evoluir juntos. A equipe ainda é pequena e não há evidência de que cache remoto ou orquestração avançada reduzam custo.

### Decisão

Usar npm workspaces com `apps/*` e `packages/*`. Scripts raiz coordenam lint, testes e build. Não adotar Turborepo nesta fase.

### Consequências

- instalação única e lockfile único;
- menor número de ferramentas;
- comandos podem ser paralelizados futuramente;
- Turborepo pode ser avaliado quando tempo de CI ou grafo de tarefas justificar.

## DT-002 — Monólito modular com web e API separadas

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

O domínio é amplo, mas a primeira entrega e a equipe não justificam microsserviços. Frontend e backend possuem ciclos e superfícies de ataque diferentes.

### Decisão

Manter dois aplicativos implantáveis: Next.js em `apps/web` e NestJS em `apps/api`. O backend é um monólito modular com limites por domínio.

### Consequências

- transações financeiras permanecem simples e atômicas;
- módulos podem ser testados separadamente sem operação distribuída;
- extração futura exige evidência de escala, segurança ou autonomia, não apenas tamanho de pasta.

## DT-003 — TypeScript estrito em toda a aplicação

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

O PDF original menciona JavaScript, enquanto o briefing da entrega exige TypeScript e proíbe `any` não justificado.

### Decisão

Usar TypeScript com `strict` em web, API e pacotes. JavaScript fica restrito a configurações incompatíveis com TypeScript ou scripts pequenos justificados.

### Consequências

- a diretriz mais segura e mais recente prevalece tecnicamente;
- contratos, nulos e refinamento nas bordas precisam ser explícitos;
- a divergência com o PDF é preservada em `PENDENCIAS.md`, não apagada.

## DT-004 — NestJS para a API REST

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

O briefing permite NestJS ou arquitetura profissional equivalente. O domínio exige módulos, injeção de dependência, validação, guards e OpenAPI.

### Decisão

Usar NestJS com controllers finos, camada de aplicação, domínio independente e adaptadores. A API inicial é REST.

### Consequências

- convenções explícitas para módulos e testes;
- `class-validator` valida DTOs de transporte;
- entidades Prisma e DTOs não são o mesmo contrato;
- GraphQL só será considerado diante de necessidade demonstrada.

## DT-005 — PostgreSQL e Prisma

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

Financeiro, estoque, pagamentos e permissões exigem integridade relacional e transações.

### Decisão

Usar PostgreSQL e Prisma ORM. Migrations serão versionadas a partir da fase de implementação. Todas as entidades persistidas usam UUID; relações e políticas de exclusão são explícitas.

### Consequências

- o banco reforça invariantes que não dependem apenas da aplicação;
- SQL específico pode ser usado em migrations justificadas para constraints que o Prisma não expressar;
- `db push` não será usado para mudança de produção.

## DT-006 — Dinheiro como Decimal/Numeric

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

O SQL do PDF sugere centavos inteiros em vários pontos; o briefing determina `Decimal/Numeric` e proíbe `float`.

### Decisão

Persistir valores monetários como `Decimal` no Prisma e `NUMERIC` no PostgreSQL. O contrato REST transporta valor como string decimal e moeda separada.

### Consequências

- não há erro binário de ponto flutuante;
- escala e arredondamento serão definidos por caso de uso antes da Fase 3;
- cálculos usam biblioteca/tipo decimal, nunca `number`;
- a divergência documental permanece rastreada.

## DT-007 — RBAC normalizado por permissões

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

O PDF traz um campo único de papel; o briefing exige `Role`, `Permission`, `UserRole` e `RolePermission`.

### Decisão

Usar RBAC com usuários podendo receber múltiplos papéis e papéis agrupando permissões. A API autoriza por permissão específica.

### Consequências

- atende diretoria, administração, atleta e funções futuras sem enum rígido;
- a matriz inicial precisa de aprovação;
- mudanças de papel/permissão são auditadas;
- negações explícitas e escopo por registro não serão adicionados sem necessidade.

## DT-008 — Datas em UTC e datas civis separadas

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

Instantes como pagamento e publicação precisam ser comparáveis; nascimento, competência e vencimento são conceitos civis.

### Decisão

Armazenar instantes como timezone-aware/UTC e serializar com `Z`. Armazenar datas civis como `DATE`, sem conversão de fuso. A zona operacional do time será configurável.

### Consequências

- evita deslocamento acidental de data;
- agendamentos exigem zona de origem e conversão explícita;
- a zona operacional ainda precisa ser confirmada.

## DT-009 — Exclusão lógica e histórico financeiro imutável

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

Cadastros referenciados, conteúdo moderado e registros financeiros precisam preservar rastreabilidade.

### Decisão

Preferir `deletedAt` em agregados relevantes. Movimentos financeiros confirmados, pagamentos, fechamentos, estornos e auditoria não são apagados pela aplicação. Correção cria evento ou movimento relacionado.

### Consequências

- consultas comuns precisam filtrar exclusão lógica;
- unicidade com registros excluídos pode exigir índice parcial em migration SQL;
- retenção LGPD deve combinar restrição, anonimização e obrigação legal, sem prometer apagamento incompatível com auditoria.

## DT-010 — Arquivos em object storage

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

Logos, imagens e comprovantes podem crescer, exigem controle de acesso e não devem inflar o banco.

### Decisão

Persistir no PostgreSQL somente metadados, chave do objeto, hash e classificação. Conteúdo fica em armazenamento externo privado; acesso usa URL assinada quando necessário. A pasta `uploads/` é apenas convenção local e não armazenamento de produção.

### Consequências

- provedor, antivírus, limites e retenção precisam ser escolhidos;
- backups incluem banco e objetos;
- referências nunca usam URL pública permanente para comprovantes privados.

## DT-011 — OpenAPI e formato uniforme de erros

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

Web e API são unidades separadas e precisam de contrato testável.

### Decisão

Gerar OpenAPI a partir da API NestJS e usar Problem Details com código de erro estável, `requestId` e erros de campo.

### Consequências

- breaking changes ficam visíveis;
- exemplos não podem conter dados reais;
- geração de cliente só será adicionada quando o contrato da Fase 1 estabilizar.

## DT-012 — Autenticação com sessão revogável e refresh rotativo

- **Estado:** Provisória
- **Data:** 2026-07-23

### Contexto

O briefing pede JWT e refresh token. A topologia final de domínios ainda não foi escolhida.

### Decisão

Planejar access token curto e refresh token rotativo, revogável e armazenado como hash no banco. Preferir cookie `HttpOnly`, `Secure` e `SameSite` compatível com a topologia para o refresh; manter access token fora de armazenamento persistente do browser.

### Consequências

- exige tabela de sessões, detecção de reutilização e proteção CSRF adequada;
- formato do refresh token (opaco ou JWT identificável), duração, domínio de cookie, transporte e estratégia exata dependem do deploy e de `PEN-013`/`PEN-043`;
- até a aprovação, os demais documentos devem tratar essa topologia como recomendação condicional, não contrato definitivo;
- não há autenticação implementada na Fase 0.

## DT-013 — Operações críticas síncronas na mesma transação

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

Pagamento, estoque e Caixa não podem divergir por processamento parcial.

### Decisão

Manter alterações internas críticas em uma transação PostgreSQL coordenada pela aplicação. Integrações externas ocorrem após commit. Avaliar outbox transacional quando notificações e webhooks forem implementados.

### Consequências

- consistência forte dentro do monólito;
- chamadas externas não ficam dentro de transação longa;
- consumidores futuros devem ser idempotentes.

## DT-014 — Paleta da marca provisória

- **Estado:** Provisória
- **Data:** 2026-07-23

### Contexto

O PDF define vermelho `#B80012` e escuro `#7A000A`; o briefing da entrega sugere `#C8102E` e `#8F001A`.

### Decisão

Usar provisoriamente os tokens mais recentes do briefing (`#C8102E` e `#8F001A`) no esqueleto, preservar a paleta do PDF como referência histórica e pedir validação da diretoria.

### Consequências

- a troca futura fica centralizada em tokens;
- nenhuma arte é modificada;
- a identidade da parceria Floresta não compõe a marca principal.

## DT-015 — Estratégia inicial de testes

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

A Fase 0 precisa comprovar que o esqueleto é executável sem criar testes fictícios de domínio.

### Decisão

Manter testes unitários mínimos da página/base e do endpoint de saúde. Nas fases seguintes, aplicar pirâmide de testes, integração real com PostgreSQL para persistência, contratos da API e E2E para fluxos críticos.

### Consequências

- cobertura numérica isolada não define pronto;
- finanças, autorização e transições exigem casos negativos e concorrentes;
- lint, testes e build são gates obrigatórios.

## DT-016 — Relações editoriais em vez de duplicação

- **Estado:** Proposta
- **Data:** 2026-07-23

### Contexto

Uma partida ou evento pode aparecer em notícias, calendário, página inicial, fórum e notificações.

### Decisão proposta

Manter `News`, `Event` e `Match` como entidades próprias com vínculos opcionais e projeções de publicação, evitando copiar manualmente título, data e local entre módulos.

### Consequências

- uma correção pode refletir nos canais relacionados;
- regras de publicação e arquivamento precisam ser definidas na Fase 7;
- a decisão será confirmada antes do schema de produção desse módulo.

## DT-017 — Next.js App Router e preferência por Server Components

- **Estado:** Provisória
- **Data:** 2026-07-23

### Contexto

O esqueleto web da Fase 0 precisa validar roteamento, metadata, conteúdo público indexável e limites claros entre execução no servidor e interação no navegador.

### Decisão provisória

Usar o App Router do Next.js no esqueleto. Preferir Server Components para composição e leitura, especialmente em conteúdo público, e introduzir Client Components somente onde estado ou interação no navegador forem necessários.

### Consequências

- reduz JavaScript no cliente quando a jornada permitir;
- dados sensíveis continuam sujeitos a autorização na API e não podem ser embutidos em HTML estático;
- cache, rendering e fronteiras servidor/cliente devem ser reavaliados com os fluxos reais da Fase 1;
- a decisão será confirmada antes de estabilizar a arquitetura funcional do frontend.

## DT-018 — Topologia gerenciada de produção como referência

- **Estado:** Proposta
- **Data:** 2026-07-23

### Contexto

A aplicação precisa de hospedagem para web e API, PostgreSQL, armazenamento de objetos, e-mail, observabilidade e recuperação, mas provedor, região, orçamento e escala ainda não foram aprovados.

### Decisão proposta

Usar como referência de avaliação web e API implantáveis separadamente, PostgreSQL gerenciado, armazenamento de objetos privado e serviços observáveis. A referência não escolhe fornecedor nem autoriza produção; a decisão final depende de `PEN-042`, `PEN-044` e `PEN-048`.

### Consequências

- o desenvolvimento evita acoplamento desnecessário a um único provedor;
- custos, região, backups, rede, limites e responsabilidades precisam ser comparados antes do staging;
- Docker Compose permanece ferramenta local, não desenho de produção;
- o documento de infraestrutura deve identificar a topologia como recomendação provisória.

## DT-019 — Resolução temporária de dependências vulneráveis da toolchain

- **Estado:** Provisória
- **Data:** 2026-07-23

### Contexto

Na validação da Fase 0, `npm audit` identificou versões vulneráveis de `postcss` e `sharp` trazidas pela versão corrente do Next.js, além de uma versão vulnerável de `shell-quote` na linha mais recente do executor local de processos. A versão estável disponível do Next.js ainda declarava as dependências afetadas.

### Decisão provisória

Fixar `postcss` e `sharp` em versões corrigidas por `overrides` no workspace raiz e declarar as mesmas versões diretamente para que o npm 11 gere uma única resolução segura no lockfile. Manter o Next.js como dependência funcional de `apps/web` e também como restrição de resolução na raiz enquanto esse comportamento for necessário. Usar temporariamente a linha segura `9.x` de `concurrently`.

### Consequências

- `npm audit`, testes e build precisam passar após toda atualização do lockfile;
- a duplicidade declarativa de Next.js não representa um segundo runtime instalado;
- os overrides devem ser removidos quando uma versão estável do Next.js trouxer dependências corrigidas e uma instalação limpa confirmar a resolução;
- upgrades não podem aplicar automaticamente o downgrade incompatível sugerido pelo auditor como correção de segurança.

## DT-020 — Resolução de módulos Node16 no backend

- **Estado:** Aceita
- **Data:** 2026-07-23

### Contexto

O valor histórico `moduleResolution: "Node"` é interpretado pelo TypeScript como `node10`. Essa estratégia foi descontinuada e deixará de funcionar no TypeScript 7. O backend NestJS continua emitindo CommonJS por ser executado como um pacote Node sem `"type": "module"`.

### Decisão

Usar o par coerente `module: "Node16"` e `moduleResolution: "Node16"` na configuração TypeScript compartilhada do NestJS. Não silenciar a depreciação com `ignoreDeprecations`.

### Consequências

- a resolução do backend acompanha as regras modernas de pacotes do Node;
- o JavaScript emitido permanece CommonJS enquanto `apps/api/package.json` não declarar outro tipo;
- uma migração futura para ESM exigirá decisão própria e revisão de imports, execução, Jest e artefatos;
- o teste de configuração resolve o `apps/api/tsconfig.json` pela API do TypeScript e impede regressão para `node10`.

## DT-021 — Aceite da Fase 0 e responsável único

- **Estado:** Aceita
- **Data:** 2026-10-18

### Contexto

A Fase 0 estava tecnicamente concluída, mas dependia de `PEN-001` e `PEN-002`. O responsável do projeto informou ser, por ora, a única pessoa envolvida e autorizou a continuidade até a aplicação completa, delegando decisões técnicas ao agente.

### Decisão

Aceitar a baseline documental v1.2, registrar o responsável único para todas as áreas e autorizar as fases 1 a 8 em sequência, mantendo os gates técnicos (lint, testes e build) de cada fase.

### Consequências

- cada fase continua entregue de forma incremental, com changelog e decisões;
- pendências jurídicas (menores, retenção, políticas) seguem abertas como gate de **produção com dados reais**, não de desenvolvimento;
- quando houver mais pessoas, as permissões separáveis permitem segregar funções sem refatoração.

## DT-022 — Implementação de autenticação, sessões e RBAC

- **Estado:** Aceita
- **Data:** 2026-10-18

### Contexto

`DT-012` deixou duração, formato e topologia em aberto.

### Decisão

- senha com `scrypt` nativo do Node (N=2^15, r=8, p=1, sal aleatório de 16 bytes, formato versionado) e comparação em tempo constante;
- access token JWT HS256 de 15 minutos, assinado com `AUTH_ACCESS_TOKEN_SECRET`, contendo apenas `sub` e `sid`; permissões são recarregadas do banco a cada requisição para revogação imediata;
- refresh token opaco de 32 bytes, guardado como SHA-256 em `user_sessions`, entregue em cookie `HttpOnly`, `SameSite=Strict`, `Path=/api/v1/auth`, `Secure` fora de desenvolvimento; validade de 30 dias;
- cada uso rotaciona a sessão; reuso de token já rotacionado revoga todas as sessões do usuário;
- o navegador fala com uma única origem: o Next.js reescreve `/api/v1/*` para a API;
- papéis de sistema `admin`, `board`, `athlete` e `user`; autorização por permissão granular via decorator `@RequirePermissions`;
- rate limiting por IP em login, cadastro e recuperação.

### Consequências

- logout e troca de senha revogam sessões imediatamente;
- CSRF mitigado por `SameSite=Strict`, cookie restrito ao caminho de autenticação e validação de `Origin` no refresh;
- MFA para perfis privilegiados continua necessário antes de produção (`PEN-013`).

## DT-023 — Organização interna dos módulos da API

- **Estado:** Aceita
- **Data:** 2026-10-18

### Contexto

`07-ARQUITETURA.md` pede limites entre transporte, aplicação, domínio e infraestrutura sem burocracia desnecessária.

### Decisão

Cada módulo em `apps/api/src/modules/<modulo>` contém:

- `domain/`: funções e políticas puras (transições de estado, cálculos monetários, invariantes), sem NestJS nem Prisma, com testes unitários;
- `application/`: serviços de caso de uso que orquestram transação, autorização contextual, auditoria e chamam o domínio; acessam dados pelo `PrismaService` injetado (infraestrutura compartilhada);
- `http/`: controllers finos e DTOs com `class-validator`.

Repositórios dedicados só são criados quando a consulta for reutilizada por mais de um caso de uso ou quando houver necessidade de troca de adaptador.

### Consequências

- regras de negócio testáveis sem banco;
- menos camadas de repasse; o acoplamento a Prisma fica limitado à aplicação;
- testes de integração com PostgreSQL cobrem as consultas.

## DT-024 — Adaptadores locais de e-mail e armazenamento

- **Estado:** Provisória
- **Data:** 2026-10-18

### Contexto

Provedores de e-mail e objetos ainda não foram escolhidos (`PEN-042`).

### Decisão

Definir portas `MailSender` e `ObjectStorage`. Em desenvolvimento, e-mails são gravados como arquivos em `var/mail-outbox/` e objetos em `var/storage/`, ambos ignorados pelo Git. Nenhum token ou conteúdo de e-mail vai para logs. Uploads validam tamanho, extensão e assinatura binária real (PNG, JPEG, WebP, PDF); SVG não é aceito.

### Consequências

- trocar por SMTP/S3 exige apenas um novo adaptador;
- em produção, os adaptadores locais são recusados na inicialização, salvo opt-in explícito.

## DT-025 — Paginação por offset limitada

- **Estado:** Provisória
- **Data:** 2026-10-18

### Decisão

Listas administrativas usam `page`/`pageSize` (máximo 100) e retornam `{ data, meta: { page, pageSize, total } }`. Os volumes previstos são pequenos; cursor pode ser adotado por endpoint quando medição justificar (`PEN-049`).

## DT-026 — Menores de idade

- **Estado:** Revista por `DT-088` em 2026-11-01 (idade mínima da conta própria passou a 18 anos)
- **Data:** 2026-10-18

### Decisão

Conta própria somente com declaração de idade mínima de 12 anos. Cadastro de atleta calcula a idade pela data de nascimento: menor de 18 exige nome e telefone do responsável; menor de 12 exige ainda a confirmação de ciência do responsável e só é feito pela diretoria. Nenhum dado de saúde é coletado.

## DT-027 — Mensalidades sem encargos automáticos e com pagamento parcial

- **Estado:** Aceita
- **Data:** 2026-10-18

### Decisão

Mensalidade preserva o valor do plano no momento da geração; chave única atleta + mês de referência. Não há multa ou juros automáticos; desconto/isenção é ajuste manual motivado e auditado. Pagamentos parciais são somados; a cobrança passa a `PAID` quando a soma confirmada atinge o valor devido; excedente é rejeitado. Cada pagamento confirmado gera exatamente uma entrada no Caixa (idempotente por pagamento). Atraso é derivado da data de vencimento.

## DT-028 — Modelo de recrutamento: interessados e inscrições em seletiva

- **Estado:** Aceita
- **Data:** 2026-10-18

### Contexto

O schema possui `InterestedPerson`, `Registration` (inscrição geral) e `TryoutRegistration`. `PEN-016` recomenda manter entidades separadas e conversão explícita.

### Decisão

- "Quero jogar no Fênix" grava `InterestedPerson`; inscrição em seletiva grava `TryoutRegistration`. Nenhum dos dois cria conta ou atleta;
- a tabela `Registration` (inscrição geral sem seletiva) permanece reservada no schema, sem endpoint, porque o fluxo de interessado cobre o caso sem duplicar dados;
- conversão em atleta é uma ação da diretoria que recebe os dados completos revisados e grava a origem (`InterestedPerson`/`TryoutRegistration`) na auditoria do atleta criado;
- estados e transições seguem `sports-rules.ts`; recusa e cancelamento exigem motivo; "não compareceu" foi incluído como estado (`RN-ATL-003`);
- inscrição pública registra versão do aviso de privacidade e instante do consentimento; menores de 12 não se inscrevem publicamente (`DT-026`);
- vagas são verificadas em transação serializável; conflito concorrente responde 409.

### Consequências

- `Registration` pode ser ativada no futuro sem migração;
- atletas convertidos mantêm rastreabilidade até a inscrição de origem.

## DT-029 — Notificações internas idempotentes

- **Estado:** Aceita
- **Data:** 2026-10-18

### Decisão

`NotificationsService.notify` grava notificações in-app com `deduplicationKey` única por usuário (`createMany ... skipDuplicates`), permitindo chamar o mesmo evento mais de uma vez sem duplicar. Mensagens não carregam dados de terceiros; o link é relativo à área do usuário. E-mail transacional permanece pendente de provedor (`PEN-040`).

## DT-030 — Livro-caixa, pagamentos e fechamento

- **Estado:** Aceita
- **Data:** 2026-10-18

### Contexto

Fase 3 exige saldo derivado, confirmação idempotente, histórico imutável e bloqueio de períodos (RN-FIN-001..012, RF-025..030).

### Decisão

- todo lançamento passa por `LedgerService.post`, que valida conta/categoria ativas, natureza da categoria × direção, moeda da conta e período fechado;
- valores são `Decimal` (armazenados em `NUMERIC(19,4)`), recebidos e devolvidos como string com 2 casas; arredondamento half-up;
- operações financeiras exigem o cabeçalho `Idempotency-Key`; o mesmo autor reenviando a mesma chave recebe o resultado original, outro autor recebe 409;
- alterações concorrentes na mesma mensalidade, pagamento, lançamento, conta ou obrigação são serializadas com `SELECT … FOR UPDATE` dentro da transação;
- pagamento é criado `PENDING`; confirmá-lo cria exatamente um lançamento (`payment_id` único) na conta escolhida; estorno de pagamento confirmado cria `Refund` e lançamento oposto vinculado (`reverses_transaction_id`, origem `REFUND`); pendente é apenas cancelado;
- lançamento confirmado nunca é cancelado nem editado; correção é estorno datado de hoje; estorno de estorno e estorno duplo são recusados; transferências e lançamentos de pagamento só são corrigidos pelos fluxos de origem;
- a data contábil de filtro e de fechamento é o dia civil de `occurred_at` no fuso do time;
- fechamento por conta/período: saldo esperado = soma assinada dos confirmados até o fim do período; exige zero pendências no período; bloqueia confirmar/criar movimentos datados no período; reabertura exige `cash.reopen` e motivo; refechar atualiza o mesmo registro e a auditoria guarda os valores anteriores;
- saldo inicial é um lançamento `OPENING_BALANCE` único por conta;
- plano de contas provisório semeado por código (`finance-catalog.ts`); categorias de sistema não podem ser inativadas (`PEN-020` segue aberta para validação contábil).

### Consequências

- `npm run db:seed` também semeia contas, categorias e formas de pagamento padrão;
- a área do atleta permite enviar comprovante PIX, que vira pagamento pendente com anexo confidencial.

## DT-031 — Loja: estoque por razão, reserva, pedido e visitante

- **Estado:** Aceita
- **Data:** 2026-10-18

### Decisão

- estoque é derivado de `inventory_movements`; não existe quantidade editável. Disponível = soma dos deltas; reservado = reservas não liberadas;
- checkout trava as variações (`FOR UPDATE`, em ordem de id), revalida preço, disponibilidade, janela de venda, limite por comprador e limites de remessa, cria o pedido com itens congelados (nome, SKU, variação, preço) e registra `RESERVATION` por item de pronta entrega — tudo em uma transação;
- reservas expiram após `STORE_RESERVATION_HOURS` (padrão 72 h) sem pagamento e sem comprovante em análise; uma rotina interna a cada 10 min e um endpoint administrativo cancelam e liberam o estoque;
- "pedido confirmado" (RF-016) = pagamento confirmado: a reserva vira `RELEASE` + `STOCK_OUT` (efeito líquido zero no disponível, saída registrada) e a venda gera uma entrada única no Caixa (categoria vendas da loja ou de parceiros, origem `ORDER`);
- `PAID` só é alcançado pela confirmação do pagamento; cancelar pedido pago exige `payments.correct`, estorna os pagamentos com reembolso vinculado e, opcionalmente, devolve ao estoque (`RETURN`);
- pedido de visitante exige nome, e-mail, telefone e aceite; a consulta usa número + código secreto (hash no banco) enviados por e-mail, nunca na URL; a chave PIX só aparece para o dono do pedido aguardando pagamento;
- carrinho fica no servidor (usuário ou visitante com cookie `HttpOnly` de token opaco), preço sempre recalculado, mesclado ao fazer login;
- exclusão de produto é arquivamento com motivo auditado; produto digital continua indisponível.


## DT-032 — Remessas (campanhas de pré-venda)

- **Estado:** Aceita
- **Data:** 2026-10-19

### Decisão

- ciclo: rascunho → agendada/aberta → encerrada → encomendada → em produção → recebida → pronta para retirada → concluída; cancelamento até antes do recebimento; encerrada pode ser reaberta informando novo prazo (extensão, PEN-031);
- produtos com modo "Remessa" só são vendidos com remessa aberta e dentro da janela; preço da remessa prevalece; máximo da remessa e do produto conferido no checkout com trava da remessa; sem estoque físico;
- pedido de remessa não se mistura com outros itens nem com outra remessa, para que o cancelamento da remessa cancele pedidos inteiros sem afetar compras comuns;
- encomendar exige mínimo de unidades **pagas**, nenhum comprovante pendente e cancela pedidos sem pagamento; configuração (produtos, período, quantidades) fica imutável após a encomenda;
- relatório consolidado e CSV (separador ";", BOM UTF-8) consideram apenas pedidos pagos;
- "pronta para retirada" muda pedidos pagos para pronto e notifica (in-app e e-mail) somente os compradores afetados, uma única vez por item (`arrival_notified_at`); retirada registra `picked_up_at` e entrega o pedido;
- cancelamento exige motivo e permissão de estorno: cada pedido é cancelado com reembolso vinculado (lançamento original preservado);
- política para mínimo não atingido (PEN-032) é texto obrigatório-recomendado exibido na loja antes da compra; o sistema só cobra antes da encomenda, e a devolução é estorno manual registrado.

## DT-033 — Parceiros, comissão, repasses e agendamento manual

- **Estado:** Aceita
- **Data:** 2026-10-19

### Decisão

- parceiro nasce `PENDING`; aprovar (`ACTIVE`) exige início de vigência; `INACTIVE` e `ENDED` exigem motivo, e `ENDED` é terminal. Publicação no site e venda na loja exigem `ACTIVE` **e** data atual (fuso do time) dentro da vigência (`partnerOperational`/`operationalPartnerWhere`, usados pela loja, carrinho e páginas públicas — RN-PAR-001, PEN-034);
- CNPJ/CPF do parceiro e registro do profissional são cifrados (AES-GCM) com hash cego para duplicidade; documentos são arquivos `CONFIDENTIAL`, enviados com `partners.manage` + `partner.documents.read`, lidos só com `partner.documents.read` por rota própria, e cada leitura é auditada; listagens nunca trazem documentos;
- comissão (PEN-035) é a parte do time: `NONE` (repasse integral), `PERCENTAGE` (0–100% do total do item) ou `FIXED` (valor por unidade), limitada ao total do item, arredondamento comercial em 2 casas. O produto pode sobrepor a regra do parceiro. No checkout o item grava `commissionTypeSnapshot`, taxa ou valor fixo e `partnerAmountSnapshot`; mudanças posteriores de regra não alteram vendas feitas;
- a receita da venda continua entrando inteira no Caixa (categoria `vendas-parceiros`); o valor devido ao parceiro sai no repasse (categoria `repasses-parceiros`, origem `PARTNER_SETTLEMENT`). O relatório de vendas por parceiro separa receita do time, valor devido, já repassado e a pagar (RN-PAR-003);
- repasse agrupa itens de pedidos pagos (pago, em separação, pronto, entregue) no período por `paidAt` e ainda não repassados; criação idempotente (`Idempotency-Key`) e serializada por trava no parceiro; ajuste assinado exige motivo e o líquido não pode ficar negativo. Estados `DRAFT → PENDING → APPROVED → PAID`, com volta de `PENDING` a `DRAFT` e cancelamento antes do pagamento;
- pagar exige `transactions.confirm` e lança **uma** saída confirmada com chave natural `partner-settlement:<id>` (reenvios devolvem o mesmo estado); repasse com líquido zero é marcado pago sem lançamento;
- cancelar repasse não pago remove seus itens (que voltam a ficar elegíveis, já que `order_item_id` é único) e registra a lista liberada na auditoria; como não houve efeito financeiro, não há histórico financeiro a preservar. Repasse pago não é cancelado;
- pedido com item em repasse ainda não pago não pode ser cancelado/estornado (`IN_PARTNER_SETTLEMENT`): cancele o repasse antes. Estorno de venda já repassada é permitido e o valor é recuperado por ajuste negativo motivado no próximo repasse (detecção automática pendente, `PEN-052`);
- profissionais e serviços só são cadastrados para parceiro `ACTIVE`; serviço nasce rascunho; inativar ou encerrar o parceiro desativa os serviços. Contato do profissional só aparece no site com autorização explícita (`publicContact`);
- disponibilidade por intervalos (máximo de 12 h) sem sobreposição para o mesmo profissional, com trava na linha do profissional; horários são bloqueados, nunca apagados;
- agendamento manual (PEN-037): usuário autenticado escolhe um horário livre; o horário fica `RESERVED` e o agendamento `REQUESTED` (máximo de 5 pendentes por pessoa); a diretoria confirma (verificando conflito com atendimentos confirmados do profissional), cancela com motivo ou registra realizado/ausência após o horário. Cancelar libera o horário. O solicitante pode cancelar antes do horário. Notificações in-app ao solicitante e a quem tem `appointments.manage`; e-mail mínimo ao profissional na confirmação e no cancelamento;
- nenhum dado de saúde (RN-PAR-008): só observação livre de até 500 caracteres com aviso explícito; a observação interna da diretoria não aparece para o solicitante;
- parceiro não tem login nesta fase (PEN-036): a diretoria opera tudo.

### Consequências

- `NotificationsService.permissionHolders` resolve destinatários operacionais por permissão (limite defensivo de 50);
- migration `fase6_parceiros` adiciona `partners.website_url`, `partner_professionals.public_contact`, `appointments.requester_notes` e `partner_settlements.adjustment_reason`.

## DT-034 — Comunicação: notícias, eventos, fórum e avisos

- **Estado:** Aceita
- **Data:** 2026-10-19

### Decisão

- **fonte editorial única (PEN-038, DT-016):** a notícia é a fonte; "página inicial" e "comunicados do fórum" são canais (`showOnHome`, `showOnForum`) consultados sobre a mesma linha, sem cópia. Editar, ocultar ou arquivar reflete em todos os canais. `News.forumTopicId` fica reservado para um futuro tópico de discussão ligado à notícia;
- **publicação agendada (RN-COM-005):** publicar grava `publishedAt` (agora ou o instante UTC agendado) e o estado `PUBLISHED` ou `SCHEDULED`; o público vê notícias publicadas/agendadas com `publishedAt ≤ agora`, sem depender de rotina. Reagendar é permitido; o slug fica fixo após a primeira publicação; ocultar exige motivo;
- **eventos e partidas (RCF-001, RN-COM-006):** evento rascunho → confirmado (publica se público) → realizado ou cancelado (com motivo); partida guarda adversário, competição, mando, equipe e placar; seletiva e notícia ligam-se ao evento por referência. O evento só lista notícias já visíveis;
- **texto simples:** títulos e textos de notícias, eventos e fórum passam por `sanitizeText` (remove marcação HTML e caracteres de controle) e a interface renderiza sempre como texto (`white-space: pre-line`), nunca como HTML;
- **fórum (PEN-039):** "usuário verificado" é conta ativa autenticada, porque a verificação de e-mail não bloqueia o login (`PEN-008`). Visibilidades: `PUBLIC` (qualquer pessoa lê, contas participam), `MEMBERS` (nova permissão `forum.members.access`, concedida a atleta e diretoria) e `STAFF` (`forum.moderate`). O tópico herda a visibilidade da categoria, e mudar a categoria propaga aos tópicos. Conteúdo restrito responde 404 e não entra em listas nem contagens;
- participação: criar tópico, responder, editar ou apagar a própria mensagem em até 24 h (o texto anterior fica na auditoria), reação única por pessoa e mensagem (idempotente, trocável) e denúncia (uma aberta por pessoa e alvo). Limites antiabuso no servidor: 6 mensagens por minuto, 5 tópicos por hora e 10 denúncias por hora, além do rate limit HTTP;
- moderação (`forum.moderate`): ocultar, restaurar, remover mensagem; ocultar, restaurar, fechar, reabrir, fixar e desafixar tópico. Toda ação exige motivo, grava `ForumModerationAction` (antes/depois) e auditoria, e avisa o autor quando o conteúdo é ocultado ou removido. Exclusão é sempre lógica. Comunicados fixados na criação exigem `forum.publish`;
- **avisos (`notifications.send`):** envio manual a atletas ativos, atletas de uma equipe, diretoria ou todos os usuários ativos; somente in-app (PEN-040), link apenas interno, idempotente pela `Idempotency-Key` (a chave vira a deduplicação de cada notificação) e registrado na auditoria, que também serve de histórico.

### Consequências

- nova permissão `forum.members.access` no catálogo, sincronizada por `npm run db:seed` (concedida uma vez ao papel atleta e, como as demais, à diretoria e ao administrador);
- sem migration: o schema da Fase 0 já tinha as entidades de comunicação.

## DT-035 — Relatórios, exportação, auditoria e direitos do titular

- **Estado:** Aceita
- **Data:** 2026-10-19

### Decisão

- **relatórios integrados (RF-021, RF-045):** módulo `reports` com catálogo fixo (atletas por status e equipe, inscrições por seletiva, mensalidades e inadimplência por mês, Caixa agrupado por categoria/conta/centro de custo/origem, pendências de comprovante, vendas por produto, vendas por parceiro e remessas). Todos devolvem a mesma estrutura de tabela, com período, fuso, moeda, instante de geração e totais calculados em Decimal; nenhum relatório expõe dados pessoais além do necessário (atletas só em contagem);
- consultas síncronas com período limitado a 2 anos e listas limitadas; relatórios assíncronos e volumes maiores ficam para quando houver medição (`PEN-049`);
- **exportação (`reports.export`):** permissão separada de `reports.read`; CSV com separador `;`, BOM UTF-8, cabeçalho com relatório, período, fuso e geração e linha de total; **toda célula de texto iniciada por `=`, `+`, `-`, `@`, tabulação ou retorno de carro recebe apóstrofo** contra injeção de fórmulas (`common/util/csv.ts`, também usado pelas remessas); cada exportação gera `report.exported` na auditoria com relatório, filtros e quantidade de linhas;
- **auditoria:** filtros por ação, entidade, ID da entidade, autor, requisição e período (datas civis no fuso do time); detalhe com antes/depois, metadados e as demais ações da mesma requisição;
- **direitos do titular (LGPD art. 18):** o titular baixa a cópia dos próprios dados a qualquer momento (`me/privacy/export`, JSON sem segredos nem dados de terceiros, auditado) e pede eliminação; um pedido aberto por tipo. A fila é atendida por quem tem `privacy.requests.manage` (somente administrador, como já definido no catálogo);
- **anonimização:** exige também `users.update`, não pode ser feita pela própria pessoa nem sobre conta com papel além de usuário/atleta. Substitui nome, e-mail, telefone e senha, inativa a conta, revoga sessões, remove tokens, favoritos, reações e papéis, apaga logicamente notificações e mensagens do fórum (texto substituído), limpa observações de agendamento e desvincula o cadastro de atleta. **Mantém** pedidos, pagamentos, lançamentos, repasses e auditoria (obrigação legal e prestação de contas) e o cadastro esportivo até a política de retenção (`PEN-011`);
- **otimizações medidas:** índices em `notifications(deduplication_key)`, `audit_logs(action, occurred_at)` e `orders(status, paid_at)`; a lista pública de parceiros passou de uma consulta por parceiro para uma única consulta (p50 de 104 ms para 41 ms no teste de carga local);
- **teste de carga básico:** `scripts/load-test.mjs`, sem dependências; **backup/restauração:** runbook em `15-DEPLOY-E-INFRAESTRUTURA.md` §10.1, validado com restauração e conferência de contagens e saldo.

### Consequências

- migration `fase8_privacidade_indices` (tabela `privacy_requests`, enums e índices);
- o gerador de CSV das remessas passa a neutralizar fórmulas.

## DT-036 — Expiração de sessão por inatividade e duração máxima; endurecimento de segurança

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto (prazos escolhidos explicitamente em 2026-10-25)

### Contexto

Pela `DT-022`, cada renovação emitia um refresh token com mais 30 dias. Com o site renovando o acesso a cada ~14 minutos, a sessão nunca expirava se usada ao menos uma vez por mês. O responsável abriu o sistema após mais de 5 dias sem uso e entrou direto no painel administrativo. Não havia limite de inatividade nem duração máxima.

### Decisão

- **perfis:** conta *privilegiada* é a que tem qualquer permissão além de `forum.members.access` (administrador, diretoria ou papel customizado com permissão administrativa). As demais são *comuns*. A classificação usa as permissões vigentes em cada verificação, então uma promoção encurta imediatamente uma sessão já aberta;
- **inatividade:** 30 minutos para conta privilegiada; 7 dias para conta comum;
- **duração máxima desde o login por senha:** 12 horas para conta privilegiada; 30 dias para conta comum. Não é prorrogada pela rotação;
- `user_sessions` ganha `authenticated_at`, herdado na rotação, e `last_activity_at`. O `expires_at` passa a ser o prazo absoluto;
- **uso real:** toda requisição autenticada registra atividade, gravada no máximo uma vez por minuto. A renovação automática **não** conta como uso; o site só envia `active: true` quando houve clique, tecla, toque ou rolagem desde a renovação anterior;
- a API recusa sessões vencidas tanto na renovação quanto em cada requisição autenticada, revoga com motivo `IDLE_TIMEOUT` ou `ABSOLUTE_TIMEOUT` e registra `auth.session.expired` na auditoria;
- o site também descarta a sessão da memória ao atingir o limite sem interação, mesmo com a aba aberta ou após o computador hibernar, e leva ao login com aviso. A sessão não é revogada no servidor nesse momento, para não derrubar outra aba ainda em uso;
- a regra fica em `auth-rules.ts` (domínio); a persistência, em `SessionLifetimeService`.

#### Endurecimento aplicado na mesma revisão

- **CSP e HSTS no site** (a parte de scripts foi substituída pela CSP com nonce da `DT-046`): política sem nonces, só `'self'` (o site não usa recursos de terceiros), `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`, `Cross-Origin-Opener-Policy: same-origin`; HSTS de 2 anos apenas em produção;
- **redirecionamento aberto:** o parâmetro `next` do login aceitava `/\dominio-externo`, que o navegador normaliza para `//dominio-externo`. Agora só são aceitos caminhos do próprio site (`lib/safe-redirect.ts`);
- **API somente em loopback por padrão** (`API_HOST=127.0.0.1`); `0.0.0.0` só por configuração explícita em contêiner;
- **dependências:** `multer` 2.5.0, `body-parser` 2.4.0 e `zod` 4.6.7 corrigem negação de serviço com severidade alta; `fast-uri` 3.1.9 corrige falhas moderadas. `npm audit` sem vulnerabilidades.

### Consequências

- migração `20261025180000_sessao_inatividade_limite`. Sessões existentes usam o instante de criação como referência e, se já excedem os limites, expiram no próximo uso;
- `refreshTokenTtlSeconds` sai da configuração: o prazo é regra de domínio;
- administradores e diretoria precisam entrar novamente ao menos uma vez por dia de trabalho e após 30 minutos parados;
- 7 testes unitários e 7 de integração cobrem os limites, a não prorrogação pela renovação automática e a herança do instante de login.

## DT-037 — Login em duas etapas (TOTP) para perfis privilegiados

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto decidiu em 2026-10-20 a obrigatoriedade para quem acessa o painel (`PEN-013 (MFA)`); os detalhes de implementação são delegados

### Decisão

- **algoritmo:** TOTP (RFC 6238), HMAC-SHA1, 6 dígitos, passo de 30 s e tolerância de ±1 passo. É o padrão aceito por todos os aplicativos autenticadores. Implementação própria com `node:crypto`, validada pelos vetores oficiais da RFC;
- **quem:** obrigatório para perfis privilegiados, com o mesmo critério da `DT-036` (qualquer permissão além de `forum.members.access`). Contas comuns podem ativar e desativar por opção;
- **aplicação no servidor:** a sessão guarda `mfa_verified_at`, herdado na rotação. Sem ele, um perfil privilegiado fica só com as permissões comuns, e as rotas administrativas respondem `403 MFA_REQUIRED`. Negação por padrão: toda verificação de permissão, inclusive dentro dos serviços, enxerga apenas as permissões efetivas;
- **login:** com a segunda etapa ativa, a senha correta devolve um desafio opaco (hash em `user_tokens`, 5 min, no máximo 5 tentativas), sem sessão nem cookie. `POST /auth/mfa/verify` troca o desafio e o código pela sessão;
- **reutilização:** o último passo aceito fica em `users.mfa_last_used_step` e é gravado de forma condicional, então o mesmo código não vale duas vezes, nem em requisições simultâneas;
- **segredo:** gerado com 160 bits, cifrado com AES-256-GCM (`DATA_ENCRYPTION_KEY`) e mostrado só na ativação. Fica pendente até ser confirmado por um código válido. O QR code é gerado na própria API (`qrcode` 1.5.4, em SVG exibido como imagem), sem serviço externo;
- **ativação:** exige a senha atual e um código válido; a sessão atual passa a ser verificada e as demais são encerradas;
- **recuperação:** 10 códigos de uso único (60 bits, `XXXX-XXXX-XXXX`), guardados só como hash e exibidos uma única vez. Gerar novos exige senha e código;
- **perda do celular:** um administrador com a segunda etapa comprovada redefine a de outra pessoa (`users.update` + `sessions.revoke`, motivo obrigatório, auditado, sessões encerradas). Ninguém redefine a própria. Se o único administrador perder o acesso, `npm run mfa:reset -- <e-mail> "<motivo>"` faz o mesmo a partir do servidor, também auditado;
- **auditoria:** `auth.login.mfa_challenge`, `auth.login` (com o fator usado), `auth.mfa.failed`, `auth.mfa.enabled`, `auth.mfa.disabled`, `auth.mfa.recovery_codes.regenerated` e `auth.mfa.reset`.

### Consequências

- migração `20261025175820_mfa_totp`. Sessões abertas antes dela não têm a segunda etapa comprovada: administradores e diretoria precisam ativá-la para voltar ao painel;
- o helper de testes de integração passa pelo fluxo real (ativa na primeira vez, responde ao desafio nas seguintes), e todas as fases continuam exercitando rotas administrativas como em produção;
- 9 testes unitários de TOTP, 3 de domínio e 9 de integração.

## DT-038 — Persistência dos dados: banco de testes isolado, arquivos fora do projeto e backup

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto ("quero que os dados estejam bem guardados, persistentes e protegidos", 2026-10-25); resolve `PEN-059`

### Contexto

A logo oficial e as configurações do time "sumiam". A auditoria mostrou a causa: os testes de integração usavam o mesmo `DATABASE_URL` do desenvolvimento. A cada execução, o teste de configurações regravava telefone, redes sociais e chave PIX e apontava a logo oficial para uma imagem gravada numa pasta temporária, que depois era apagada. Além disso, `npm run db:demo` sobrescrevia descrição e história do time, e os arquivos enviados ficavam em `apps/api/var/storage`, dentro da pasta do projeto.

### Decisão

- **banco de testes:** a suíte de integração recria o banco `<banco>_test` (ou `DATABASE_URL_TEST`) e aplica as migrations antes de rodar (`apps/api/test/global-setup.cjs`). Todo `PrismaClient` dos testes aponta para ele (`use-test-database.cjs`). A execução é recusada se o nome não terminar em `_test` ou coincidir com o banco de desenvolvimento;
- **dados de demonstração:** `db:demo` só preenche campos vazios das configurações e não grava mais contatos fictícios;
- **limpeza:** `npm run db:clean-test-data` (simula; `-- --apply` grava) identifica pela auditoria o que contas `@exemplo.test` criaram e aplica exclusão lógica só em cadastros não financeiros. Também devolve logos trocadas por teste à última enviada por pessoa real e limpa contato/PIX gravados por teste. Cada ação gera `maintenance.test_data.*` na auditoria;
- **arquivos:** `STORAGE_LOCAL_DIR` deve apontar para fora da pasta do projeto (no ambiente local, `C:/Users/William/FenixVolei-dados/storage`). Em produção, caminho absoluto obrigatório, montado como volume persistente. A API confere na inicialização se a pasta aceita leitura e escrita. A gravação usa arquivo temporário + renomeação, e arquivo ausente responde `404` em vez de erro interno;
- **backup:** `npm run backup` gera em `BACKUP_DIR` (absoluto, fora do projeto) uma pasta datada com o dump do banco (lido por inteiro pelo `pg_restore`), a cópia dos arquivos e um `manifest.json` com SHA-256. Mantém as `BACKUP_KEEP` cópias mais recentes (padrão 30, conforme `PEN-044`). A `DATA_ENCRYPTION_KEY` nunca é copiada.

### Consequências

- a suíte de integração leva alguns segundos a mais para recriar o banco; o banco de desenvolvimento não muda após rodar todos os testes (conferido: 16 equipes, 5 856 registros de auditoria e 815 usuários antes e depois);
- na limpeza de 2026-10-25, 1 053 cadastros de teste receberam exclusão lógica, a logo oficial voltou ao arquivo enviado pelo responsável e a chave PIX de teste foi removida;
- o adaptador de objetos em nuvem (S3 ou compatível) continua dependente de `PEN-042`; até lá, produção usa volume persistente com o adaptador de disco e `ALLOW_LOCAL_ADAPTERS_IN_PRODUCTION=true`.

## DT-039 — Otimização de imagens públicas

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto (fluxo upload → validação → compressão → WebP → redimensionamento → armazenamento, 2026-10-25)

### Decisão

- imagens públicas (logos, capas, fotos de produto e logos de parceiro) passam por `optimizeImage` (`apps/api/src/common/storage/image-processing.ts`, `sharp` 0.35.5, a mesma versão já usada pelo site): decodificação completa, que recusa arquivo corrompido ou truncado com `422 IMAGE_UNREADABLE`; correção da rotação da câmera; redução até 1920 × 1920 sem ampliar; conversão para WebP com qualidade 82; remoção de metadados (EXIF e GPS);
- limite de entrada de 10 MB e de 50 megapixels decodificados (contra "bombas de descompressão");
- a validação anterior continua: assinatura binária real, extensão compatível e tamanho;
- comprovantes, contratos e documentos (`DOCUMENT_POLICY`) **não** são alterados, por serem documentos de prova;
- o banco guarda só metadados do arquivo final (WebP, tamanho e SHA-256).

### Consequências

- arquivos enviados antes desta decisão continuam no formato original;
- 4 testes unitários (conversão, não ampliação, remoção de EXIF, arquivo corrompido) e o teste de integração de logo atualizado para WebP e imagem truncada.

## DT-040 — CPF, telefone e limites de caracteres compartilhados

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto (só CPF no padrão `000.000.000-00` e telefone `(00) 00000-0000`, 2026-10-25; demais pontos pela recomendação de `PEN-056` e `PEN-057`)

### Decisão

- **pacote único:** `packages/validation` passa a gerar JavaScript (`dist/`) e contém as regras de CPF, CNPJ, telefone e os limites de caracteres (`FIELD_LIMITS`). API e site importam o mesmo código; os testes usam o código-fonte via `moduleNameMapper`. A API compila o pacote antes de `build`, `dev` e `typecheck`;
- **API:** decoradores `IsCpf`, `IsCpfOrCnpj`, `IsMobilePhoneBr` e `IsPhoneBr` (`apps/api/src/common/validation/br-fields.ts`) normalizam para só dígitos e validam. `allowEmpty` aceita string vazia nos PATCH em que ela remove o valor;
- **CPF:** opcional; 11 dígitos, dígitos verificadores e recusa de sequências repetidas. Gravado cifrado como antes. Exibição `***.982.247-**`. Documento legado que não é CPF continua gravado e a ficha mostra `documentNeedsReview`;
- **telefone:** celular (DDD 11–99 sem zero, 9 dígitos começando por 9) para atleta, responsável, interessado, inscrição, conta e pedido. Emergência, parceiro, profissional e contato do time aceitam também fixo (8 dígitos começando por 2 a 5);
- **migração de dados:** telefones gravados perdem máscara e `+55`; o que não resulta em 10 ou 11 dígitos fica como está.

### Consequências

- integrações que enviavam telefone em formato livre (`+55 68 ...`) continuam aceitas, desde que o resultado tenha DDD e número válidos;
- 20 testes unitários no pacote e um teste de integração de recusa (RG, CPF inválido, telefone sem DDD ou com DDD inválido).

## DT-041 — Imagens de evento e parceiro, selo do parceiro e atualização imediata do site

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto (pedidos de imagens em notícias, eventos e parceiros, logo do parceiro nos produtos e ícones, 2026-10-25); resolve `PEN-058`

### Decisão

- **capas:** `events.cover_media_file_id` e `partners.cover_media_file_id` (FK para `media_files`, `ON DELETE SET NULL`, com índice), enviadas por `POST /events/:id/cover` e `POST /partners/:id/cover` com o fluxo de imagem pública da `DT-039` e auditoria (`event.cover.updated`, `partner.cover.updated`). A visão do evento devolve `coverUrl` própria ou, na falta, a da notícia vinculada visível;
- **produtos:** a visão pública inclui `partner.logoUrl` e `campaign.salesEndAt`; `GET /public/products?campaign=true` lista só produtos em remessa aberta;
- **cache do site:** as leituras públicas do Next levam a etiqueta `public-content`. Um interceptor global da API, depois de qualquer alteração bem-sucedida (exceto `/auth` e `/me`), chama `POST {WEB_INTERNAL_URL}/api/site-revalidate` com o cabeçalho `x-revalidate-secret` (`SITE_REVALIDATE_SECRET`), agrupando alterações em 1 s. Sem o segredo, o aviso fica desligado e vale o cache de até 60 s. Falhas viram aviso no log e nunca afetam a resposta;
- **ícones:** Bootstrap Icons 1.11.3 (MIT, publicado em 2024-01-03), carregado como fonte no layout e usado pelo componente `Icon`: decorativo por padrão (`aria-hidden`), sempre ao lado de texto;
- **componentes:** `MediaImage`, `NewsCard`, `EventCard`, `PartnerLogo` e `ImageUpload` concentram imagem com reserva, cartões e envio, sem `<img>` solto nas telas.

### Consequências

- migração `20261025210000_capas_evento_parceiro`, gerada por `prisma migrate diff` porque o banco local guarda um registro antigo e já desfeito (`20261025200000_mfa_totp`, `rolled_back`) que impede `migrate dev`; `migrate deploy` não é afetado. O registro foi removido do banco local em 2026-10-25, depois de backup (só metadado: 0 passos aplicados); `prisma migrate status` confirma o banco em dia;
- testes de integração de capa de evento (inclusive WebP e herança da notícia) e de logo e capa do parceiro; 3 testes unitários do interceptor.

## DT-042 — Equipe ativa, efeitos do status do atleta e faixa etária

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto ("aplique as mudanças", 2026-10-25), com as recomendações de `PEN-060` e `PEN-061`

### Decisão

- **equipe ativa:** `assertActiveTeam` (domínio esportivo) é a regra única para escolher equipe em partida, comunicado por equipe e seletiva; aceita manter a equipe que o registro já usava. O vínculo de atleta continua com a validação própria;
- **status do atleta:** `GET /athletes/:id/status-impact` informa mensalidades canceláveis (mês atual em diante, `OPEN`/`OVERDUE`, sem nenhum pagamento registrado), as que ficam em aberto, o plano vigente e os vínculos abertos. `PUT /athletes/:id/status` aceita `cancelFutureFees` e `endPlan` (inativar ou suspender) e `endMemberships` (só inativar), aplicados na mesma transação, com o motivo da mudança e auditoria por item (`fee.cancelled`, `fee_plan.assignment.ended`, `athlete.membership.ended`);
- **faixa etária:** só aviso na tela, com confirmação; a API não bloqueia.

### Consequências

- nenhuma mensalidade com pagamento, nem de mês passado, é cancelada por mudança de status;
- teste de integração cobre o impacto, a recusa de encerrar vínculos na suspensão e os três efeitos.

## DT-043 — Gestão de planos de mensalidade e exclusão segura de cadastros

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto ("preciso controlar as mensalidades melhor: quem paga qual mensalidade, editar, data de cobrança, adicionar ou remover atletas; categorias devem ser editadas e apagadas", 2026-10-25)

### Decisão

- **plano no centro:** cada plano tem tela própria (`/admin/planos/[id]`) com quem paga, quem já saiu e as ações. `GET /fee-plans/:id/athletes` lista os vínculos; `POST /fee-plans/:id/athletes` coloca até 100 atletas de uma vez, com início, valor individual e motivo opcionais. Sem `replaceCurrent`, quem já tem outro plano é informado e fica de fora; com ele, o plano anterior termina na véspera do novo início, sem buraco nem sobreposição. A ficha do atleta continua com a atribuição individual, que usa o mesmo núcleo (`assignInTx`);
- **edição:** nome, valor, dia de vencimento e descrição do plano valem para as próximas cobranças; as já geradas não mudam (RN-MEN). O vencimento de uma cobrança em aberto muda por `PUT /monthly-fees/:id/due-date`, com motivo e auditoria (`fee.due_date.changed`);
- **exclusão de plano:** `DELETE /fee-plans/:id` faz exclusão lógica e só é aceita sem atletas vigentes; as cobranças antigas continuam ligadas ao plano;
- **exclusão de cadastros auxiliares:** `softDeleteIfUnused` (`common/domain/safe-delete.ts`) é a regra única para excluir categoria esportiva, da loja, de notícias, do fórum, categoria financeira e centro de custo: exclusão lógica com motivo e auditoria, recusada com `409 IN_USE` quando há uso (equipes, produtos, notícias, tópicos, lançamentos, contas a pagar e receber, subcategorias). Categorias financeiras do sistema nunca são excluídas. Na interface, `CategoryManager` concentra editar, ativar/inativar e excluir nos cinco tipos.

### Consequências

- nenhum registro financeiro é apagado; cobrança gerada só muda por ajuste, vencimento ou cancelamento auditados;
- testes de integração cobrem atribuição em massa, troca, listagem, recusa de exclusão em uso, exclusão sem uso e mudança de vencimento, além da exclusão de categoria esportiva.

## DT-044 — Foto de perfil e elenco público por categoria

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto (foto de perfil pública ou privada, aberta a todos os usuários cadastrados, e elenco do time por categoria, 2026-10-25); regra para menores pela recomendação de `PEN-062`

### Decisão

- **dados:** `users.avatar_media_file_id` (FK `media_files`, `SET NULL`, indexada), `users.profile_public` (padrão `false`) e `athletes.public_profile_consent_at`. As relações `User`↔`MediaFile` passam a ter nome (`MediaUploader`, `UserAvatar`), sem mudança no banco;
- **foto:** `PUT /me/avatar` e `DELETE /me/avatar`, imagem otimizada para até 800 px em WebP (DT-039). A classificação do arquivo acompanha a escolha da pessoa: `INTERNAL` enquanto privada e `PUBLIC` com perfil público (`PUT /me/profile-visibility`). Foto trocada ou removida recebe exclusão lógica e deixa de abrir;
- **elenco:** `GET /public/teams-roster?type=` agrupa equipes ativas por categoria, com atletas ativos, de vínculo aberto, conta ativa e perfil público. Menor de 18 ou sem nascimento só entra com `public_profile_consent_at`, registrado pela diretoria em `PUT /athletes/:id/public-profile-consent` (motivo obrigatório, auditado). A resposta expõe só nome de exibição (`publicDisplayName`), posição do vínculo (ou do cadastro) e foto;
- **interface:** `Avatar` carrega foto privada pelo cliente com login (como os comprovantes); no site público, a foto já é pública e carrega direto.

### Consequências

- a política está em `docs/13-SEGURANCA-E-LGPD.md` (foto de perfil e elenco público);
- 4 testes unitários do nome de exibição e um teste de integração do fluxo completo: foto privada fechada para anônimo, perfil público, menor sem e com autorização, nome abreviado e volta para privado.

## DT-045 — Cupons de desconto

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto ("cupons para determinado produto, categoria, para a diretoria, para atletas", 2026-10-25); produto de parceiro fica de fora até decisão (`PEN-063`)

### Decisão

- **modelo:** `coupons` (código único em maiúsculas, tipo percentual ou fixo, alvo, público, validade, pedido mínimo, limites) e tabelas de alvo com UUID próprio: `coupon_products`, `coupon_categories`, `coupon_roles`. O uso fica em `coupon_redemptions`, um por pedido, com o valor do desconto congelado. Restrições `CHECK` no banco garantem valor coerente com o tipo, limites positivos e período válido;
- **regras puras:** `evaluateCoupon` (`store/domain/coupon-rules.ts`): um cupom por pedido, sobre o preço atual do item (já com promoção), nunca em produto de parceiro; percentual sobre o subtotal elegível, valor fixo limitado a ele; pedido mínimo sobre o subtotal do pedido. Público por papel aceita qualquer papel, inclusive personalizados. O desconto é repartido entre os itens elegíveis em centavos, sem sobra (`allocateDiscount`);
- **fechamento do pedido:** dentro da transação do checkout, a linha do cupom é travada (`SELECT … FOR UPDATE`) e tudo é conferido de novo, para os limites valerem com pedidos simultâneos. O pedido grava subtotal, desconto e total; cada item, sua parte do desconto. O Caixa recebe o valor efetivamente pago;
- **liberação:** cancelar, expirar ou estornar o pedido marca o uso como `RELEASED`, que deixa de contar nos limites;
- **prévia:** `POST /cart/coupon` calcula sem reservar, com limite de 15 tentativas por minuto contra adivinhação de códigos. Mensagens dizem o motivo da recusa (expirado, esgotado, público, mínimo, sem item elegível);
- **painel:** `/admin/cupons` com a permissão nova `coupons.manage` (administração e diretoria a recebem automaticamente). Cupom usado não é excluído, só inativado (`softDeleteIfUnused`).

### Consequências

- desconto aparece no resumo do pedido para cliente e diretoria; o lançamento no Caixa continua pelo total pago (receita líquida);
- 15 testes unitários das regras e um teste de integração do fluxo real (público, prévia, desconto por produto, limite por pessoa, liberação ao cancelar, inativação e permissão).

## DT-046 — Limpeza, CSP com nonce, SEO e padrão pt-BR

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto ("aplique tudo, e tem minha total aprovação de tudo que foi indicado", sobre `docs/30-REVISAO-GERAL.md`; "o padrão definitivo de todo o sistema é o português brasileiro", 2026-10-25)

### Decisão

- **remoções (R-13):** `packages/types` e `packages/ui`, que nenhuma aplicação importava, e a tabela reservada `registrations` com o tipo `RegistrationStatus` (migração `20261026042015_remove_registrations`). A migração para sem apagar nada se a tabela tiver qualquer linha. Nenhum requisito sai: a inscrição geral sem seletiva já é atendida pelo interessado (`DT-028`);
- **CSP com nonce (R-05):** substitui a política fixa da revisão de segurança (`script-src 'self' 'unsafe-inline'`). `proxy.ts` (o antigo `middleware` do Next 16) gera 16 bytes aleatórios por requisição e envia a política no pedido, para o Next marcar os próprios scripts, e na resposta. `script-src 'self' 'nonce-…' 'strict-dynamic'`; `unsafe-eval` e `ws:` só em desenvolvimento. Estilos continuam com `'unsafe-inline'` enquanto houver atributos `style` (R-09). O layout raiz lê os cabeçalhos, então todas as páginas são renderizadas por requisição; sitemap, robots e manifesto continuam estáticos;
- **SEO e compartilhamento (R-12):** `sitemap.xml` (páginas fixas, notícias, produtos, seletivas e parceiros publicados, revalidado a cada hora), `robots.txt` (bloqueia painel, Minha conta, API, carrinho e pedido) e `openGraph`/`twitter` com a logo como imagem padrão e `metadataBase` a partir de `WEB_ORIGIN`;
- **app instalável:** `manifest.webmanifest` com ícones de 192 e 512 px e versão `maskable`, gerados da logo. O service worker fica para a etapa de funcionalidades;
- **pt-BR em todo o sistema:**
  - mensagens padrão do class-validator traduzidas na borda (`validation-messages.ts`), preservando os números da regra; mensagens próprias passam sem mudança;
  - erros do framework (rota inexistente, JSON malformado, corpo grande demais) trocados por textos em português no `ProblemDetailsFilter`;
  - páginas próprias de "não encontrada" e de erro no site;
  - títulos dos testes, grupos da documentação da API (`@ApiTags`) e comentários gerados pelo Prisma nas migrações. Identificadores de código seguem em inglês.
- **checksums das migrações:** traduzir comentários muda o conteúdo dos arquivos já aplicados. O `checksum` de cada migração foi recalculado (sha256 do arquivo) no banco de desenvolvimento, e `prisma migrate status` confirma o histórico. O banco de testes é recriado a cada execução. Em outro ambiente com as migrações já aplicadas, rodar o mesmo `UPDATE _prisma_migrations SET checksum = …` antes do próximo `migrate deploy`. Hoje não existe esse ambiente.

### Consequências

- nenhum script embutido roda sem o nonce da página; testes unitários conferem a política de produção e de desenvolvimento;
- 11 testes unitários das mensagens de validação; 404 e JSON inválido conferidos na API em execução;
- `npm run check` e os 94 testes de integração passam.

## DT-047 — Tarefas automáticas e limite de requisições com mais de um servidor

- **Estado:** Aceita
- **Data:** 2026-10-25
- **Aprovador:** responsável do projeto (aprovação de `docs/30-REVISAO-GERAL.md`, item R-04, 2026-10-25)

### Contexto

As tarefas de 10 em 10 minutos (expirar reservas, encerrar remessas) rodavam com `setInterval` em cada processo, e o limite de requisições contava na memória de cada processo. Com dois ou mais servidores, as tarefas rodariam em dobro e cada servidor contaria os limites sozinho, o que enfraquece a proteção contra força bruta. Também havia erros engolidos em silêncio (`.catch(() => undefined)`).

### Decisão

- **sem serviço novo:** tudo no PostgreSQL que o projeto já usa. Redis só se a carga pedir no futuro;
- **concessão das tarefas:** `JobScheduler` (`common/jobs`) reserva cada tarefa na tabela `scheduled_job_leases` com uma instrução atômica (`INSERT … ON CONFLICT … WHERE locked_until <= now()`). A concessão dura 90% do intervalo e não é devolvida ao terminar: a tarefa roda no máximo uma vez por intervalo no conjunto de servidores. Se o servidor cair, a concessão vence e outro assume. Foi escolhida no lugar de `pg_try_advisory_lock` porque a trava de sessão do PostgreSQL exige a mesma conexão do começo ao fim, o que o pool do Prisma não garante;
- **falhas:** registradas no log com o tipo e a pilha de chamadas e na concessão (`last_status`, `last_error`), sem a mensagem do erro, que pode conter dado pessoal;
- **limite de requisições:** `PostgresThrottlerStorage` guarda a contagem em `rate_limit_buckets`, com a mesma regra da memória do Nest (janela fixa, bloqueio ao passar do limite, tentativas durante o bloqueio não somam). Uma instrução atômica por requisição. A chave é o hash que o Nest já gera (rota + IP); nenhum IP fica em claro. Contagens vencidas são apagadas a cada 10 minutos por uma tarefa do próprio agendador;
- **banco indisponível:** a contagem passa para a memória do processo até o banco voltar, com aviso no log no máximo uma vez por minuto. Sem banco a API já não atende quase nada; derrubar também as rotas que ainda funcionam não protegeria nada;
- **configuração:** `THROTTLE_STORE=memory` volta à contagem em memória (só desenvolvimento). `SCHEDULED_JOBS=off` desliga as tarefas no servidor; `ORDER_EXPIRY_JOB=off` continua valendo.

### Consequências

- uma escrita pequena no banco por requisição limitada; com a carga atual do clube não pesa (linha de base de `docs/15`);
- testes de integração simulam dois servidores: execução única com disparos simultâneos, troca de servidor quando a concessão vence, falha sem mensagem, soma das tentativas entre servidores, 12 requisições simultâneas com limite 10, recomeço após janela e bloqueio, limites com nomes separados e limpeza. Testes unitários do registro de erro sem mensagem e da configuração.

## DT-048 — Avisos por e-mail e WhatsApp, sem atendimento no site

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto ("preciso de um canal de comunicação por meio de e-mail ou WhatsApp, não quero fazer um atendimento no site", com aprovação das recomendações de `docs/30-REVISAO-GERAL.md`, 2026-10-25); resolve `PEN-040` com a recomendação registrada lá

### Decisão

- **sem chat no site:** o contato com a diretoria é pelo WhatsApp e pelo e-mail do clube. A página Contato e um atalho fixo nas páginas públicas abrem o WhatsApp (`wa.me`, com mensagem inicial) ou o e-mail de quem clica. No painel, fichas de atleta, interessados, inscrições de seletiva e pedidos ganham botões de WhatsApp e e-mail para a pessoa e o responsável. Nada passa pelo servidor;
- **avisos automáticos:** toda notificação continua no painel e, conforme a finalidade, entra na fila de e-mail e WhatsApp. A finalidade sai do tipo (`fee.` → mensalidades, `order.`/`campaign.` → pedidos, `tryout`/`athlete.` → seletivas e cadastro, `appointment.` → agenda, `announcement` → avisos da diretoria, `forum.` → fórum, `privacy.` e demais → conta);
- **padrões (recomendação de `PEN-040`):** e-mail ligado para mensalidades, pedidos, seletivas, agenda e avisos da diretoria; fórum e conta só no painel. A pessoa muda por finalidade e canal. WhatsApp segue o mesmo padrão, mas só depois do consentimento dela, com celular válido no cadastro;
- **consentimento do WhatsApp:** aceite destacado com o número exibido, retirada a qualquer momento, ambos auditados. Retirar cancela os envios pendentes;
- **fila (`notification_deliveries`):** uma entrega por notificação e canal, sem copiar destino nem conteúdo. No envio, conta ativa, preferência e consentimento são conferidos de novo. Lotes reservados com `FOR UPDATE SKIP LOCKED` (nada sai em dobro com vários servidores, `DT-047`); a fila roda logo depois do aviso e a cada 30 segundos. Falha temporária tenta de novo em 1 min, 5 min, 30 min e 2 h; recusa definitiva (destino inválido, modelo recusado) para na hora. Só um código curto fica gravado;
- **horários:** WhatsApp não sai entre 21h e 8h no fuso do clube e espera sem gastar tentativa; e-mail sai a qualquer hora. Lembretes de mensalidade são criados entre 9h e 19h;
- **lembretes de mensalidade:** mensalidade em aberto (aberta ou paga em parte), de atleta com conta ligada, recebe lembrete 3 dias antes, no dia, 1 e 7 dias depois do vencimento, uma vez por tipo. O texto não informa valor. Pedido pronto para retirada e resultado de seletiva já geravam aviso e passam a sair também por e-mail e WhatsApp;
- **sem duplicidade:** a chegada de remessa manda e-mail direto só para quem comprou sem conta; quem tem conta recebe pelo aviso, no canal que escolheu;
- **provedores:** e-mail por SMTP (`nodemailer` 10.1.7, sem dependências; adotado 8 dias após a publicação porque corrige três falhas moderadas do leitor de endereços da 10.1.0, mesmo critério de `PEN-055`) e WhatsApp pela Cloud API oficial da Meta, com modelo de mensagem aprovado de quatro variáveis (nome, título, texto, link). Sem credenciais, os dois gravam arquivos (modo de teste); em produção, o WhatsApp começa desligado e o modo de teste exige opt-in explícito.

### Consequências

- `PEN-040` resolvida; `PEN-064` registra o que depende do clube: contas nos provedores, aprovação do modelo na Meta, lembrete ao responsável de atleta menor sem conta e confirmação de entrega por webhook;
- Painel → Avisos mostra a situação dos canais, os envios dos últimos 7 dias e as falhas recentes, sem destinatário;
- 46 testes unitários (finalidades, padrões, número de WhatsApp, horários, tentativas, lembretes, textos, erros dos provedores e configuração), 3 testes de interface dos botões de contato e 11 testes de integração (envio por e-mail e WhatsApp em modo de teste, deduplicação, consentimento auditado e retirada, horário noturno, preferência conferida no envio, nova tentativa e recusa definitiva, dois processadores simultâneos, conta inativa, lembretes e resumo com permissão).

## DT-049 — Tempo real

- **Estado:** Aceita; o aviso `changed` genérico e o `X-Client-Id` foram substituídos pela `DT-116`
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto ("preciso que o sistema seja em tempo real", 2026-10-25)

### Decisão

- **transporte:** Server-Sent Events em `GET /api/v1/me/events`, lido no navegador com `fetch` e o token no cabeçalho `Authorization`, nunca na URL. Passa pelo mesmo caminho `/api/v1` do site (DT-022). `Cache-Control: no-cache, no-transform` e `X-Accel-Buffering: no` impedem compressão e buffer no caminho; comentário a cada 25 s mantém a conexão viva;
- **eventos sem dados:** `notification` (a pessoa recebeu um aviso) e `changed` (algo mudou no sistema, só para quem tem `dashboard.read`). A tela que recebe busca de novo pela API, com as permissões de quem está vendo; nada vaza pelo evento. `changed` sai depois de cada escrita bem-sucedida, exceto login, sessão, carrinho, leitura de notificações, favoritos e preferências;
- **vários servidores:** `LISTEN/NOTIFY` do PostgreSQL (driver `pg` 8.23.1), sem serviço novo. Publicado dentro da transação, o evento só sai depois do commit. Destinatários vão em lotes de 100 por evento (limite de 8000 bytes do `NOTIFY`). Sem a conexão de escuta, entrega só no próprio servidor e tenta reconectar com espera crescente até 30 s. `REALTIME_DATABASE_URL` permite uma conexão direta quando o `DATABASE_URL` passa por pooler em modo transação; `REALTIME=off` desliga;
- **sessão:** a conexão é marcada como passiva (`@Passive()`): não conta como uso e não adia a expiração por inatividade (DT-036, DT-037). Fecha sozinha a cada 10 minutos, e o navegador reconecta com o token atual; sessão revogada ou vencida não reconecta. Até 8 conexões por pessoa em cada servidor;
- **navegador:** `lib/realtime.ts` liga a conexão enquanto há sessão, reconecta sozinho e, depois de uma queda maior que 5 s, pede ressincronização. `useResource` busca de novo: recursos da própria pessoa (`/me…`) em `notification`; os demais em `changed`, exceto quando a mudança veio da mesma aba (`X-Client-Id`). Eventos seguidos viram uma busca só, e a busca espera a pessoa sair do campo que está editando;
- **sino:** cabeçalho do site e do painel mostram a contagem de notificações não lidas, que atualiza na hora.

### Consequências

- listas do painel (pedidos, inscrições, interessados, mensalidades, atletas) atualizam sozinhas quando outra pessoa ou um cliente faz uma mudança;
- desligar o servidor encerra as conexões abertas e a escuta, inclusive se ela ainda estiver abrindo;
- 5 testes unitários (endereço da escuta, destino, lotes, aba de origem, formato), 3 testes no navegador (leitura do fluxo, recursos próprios, quem recarrega) e 5 de integração com conexões reais (login exigido, sessão não tocada, aviso só ao destinatário e só após o commit, mudança só para a diretoria, login sem aviso).

## DT-050 — Lembrar o navegador na segunda etapa

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto ("adicione uma caixa de marcação para que o sistema lembre do dispositivo [...] como o gov.br", 2026-10-26)

### Contexto

Com a segunda etapa (DT-037), o código do autenticador era pedido em todo login, o que afastava as pessoas.

### Decisão

- na tela do código, a caixa **"Lembrar este dispositivo por 30 dias"** vem marcada, com o aviso para desmarcar em computador público ou de outra pessoa;
- ao confirmar o código com a caixa marcada, a API cria um token aleatório e o envia num cookie `fenix_dv` HttpOnly, `SameSite=Strict`, `Secure` em produção, restrito a `/api/v1/auth`, válido por 30 dias. O banco (`trusted_devices`) guarda só o hash, ligado à conta, com nome legível do navegador ("Chrome no Windows") e sem IP;
- no login por senha, navegador lembrado **pela mesma conta** vale como segunda etapa: a sessão nasce com a segunda etapa comprovada e a auditoria registra `secondFactor: TRUSTED_DEVICE`. Senha errada continua barrando; o cookie de uma conta não serve para outra;
- vale para contas comuns e privilegiadas, como nos serviços de referência (gov.br, bancos): o navegador lembrado é o segundo fator "algo que você tem";
- em Minha conta → Segurança, a pessoa vê os navegadores lembrados (o atual marcado) e pode esquecer um ou todos. Até 10 por conta; ao lembrar o 11º, o mais antigo é esquecido;
- **esquece todos:** troca ou redefinição de senha, desativação da segunda etapa e redefinição pelo administrador. Criar e esquecer ficam na auditoria.

### Consequências

- login de quem usa sempre o mesmo navegador pede o código só uma vez por mês;
- 7 testes unitários (nome do navegador, validade) e 6 de integração (sem marcar continua pedindo; lembrado entra só com a senha e com segunda etapa comprovada; cookie de outra conta não serve; listar e trocar a senha esquece todos; esquecer volta a pedir; listar exige login).

## DT-051 — Loja profissional e páginas públicas ao vivo

- **Estado:** Aceita; o fluxo público por assunto foi substituído pelo da `DT-116`
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto ("quero o sistema em tempo real por conta da loja e inscrições [...] melhora da loja e carrinho de compras e edição do item escolhido, campos que só podem aceitar numeração [...] mais imagens [...] mover a foto [...] zoom [...] imagem do item no carrinho", 2026-10-26)

### Decisão

- **fotos:** até 12 por produto. No painel: envio de várias de uma vez com progresso, ordem por arrastar (computador) ou pelos botões de mover (celular), "Tornar capa", descrição de cada foto e remoção com confirmação. A primeira é a capa (`PUT /store/products/:id/images/order`, que exige exatamente as fotos atuais, trava o produto e registra antes/depois na auditoria; `PATCH /store/products/:id/images/:imageId` para a descrição);
- **galeria no site:** foto principal com lupa ao passar o mouse, miniaturas, setas, teclado (← →) e tela cheia com zoom que acompanha o mouse ou o dedo. Respeita "reduzir movimento";
- **carrinho:** cada item com miniatura, troca de opção (tamanho, cor) na própria linha (`POST /cart/items/change`: valida a nova opção antes de tirar a antiga e soma se ela já estiver no carrinho), quantidade com − e +, preço unitário e total. Opções esgotadas não aparecem para troca;
- **produto:** caminho de navegação (Loja / categoria / produto), quantidade com − e + limitada pelo que ainda cabe no limite por comprador, e o aviso "Últimas unidades" quando restam 3 ou menos. O site continua sem mostrar a quantidade em estoque;
- **campos numéricos em todo o sistema:** o `TextField` com `numeric="integer"` (ou `type="number"`) só aceita dígitos, inclusive ao colar; o `type="number"` do navegador, que aceita "e", "+" e "-", deixou de ser usado. Valores em reais (`numeric="decimal"`) aparecem com vírgula e seguem com ponto para a API; com vírgula, pontos são lidos como milhar ("1.234,50" → 1234.50). Isso corrige também o erro de quem digitava "89,90";
- **páginas públicas ao vivo:** `GET /api/v1/public/live?topics=store,tryouts` (Server-Sent Events, sem login, até 6 conexões por IP em cada servidor). A loja (vitrine, produto e carrinho) e as seletivas (lista e página) recarregam os dados quando estoque, preço, pedidos ou vagas mudam. O aviso sai **depois** do descarte do cache do site (DT-041), para a página não recarregar dados velhos; as tarefas que liberam estoque (reservas vencidas, remessas encerradas) também avisam. Mexer no carrinho não descarta o cache nem gera aviso.

### Consequências

- correção de passagem: o carrinho fica em `/cart`, e as mexidas nele geravam aviso de mudança à diretoria (DT-049); agora não geram;
- 8 testes de integração (ordem das fotos e capa no site, ordem inválida, descrição e permissão, opções com estoque e troca, troca sem estoque mantém o item, soma e opção de outro produto, fluxo público com assunto inválido e aviso ao mudar estoque), 6 testes de unidade da API (assuntos públicos e ordem cache → aviso) e 7 de interface (números, quantidade, ordem das fotos, campo de valor e galeria).

## DT-052 — Cache de dados nas telas

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto (aprovação de `docs/30-REVISAO-GERAL.md`, item R-08)

### Decisão

- **TanStack Query** 5.104.2 por trás do `useResource`, com a mesma interface (`data`, `error`, `loading`, `reload`, `setData`): nenhuma das 110 telas precisou mudar;
- **cache:** chave = caminho + parâmetros não vazios em ordem fixa. Telas que pedem o mesmo recurso dividem uma busca; dados vistos há menos de 30 s aparecem na hora ao voltar para a tela, que busca de novo ao ficar desatualizada ou quando a janela volta ao foco. Mudar só a página ou o filtro mantém a lista anterior até a nova chegar (sem piscar);
- **invalidação:** depois de qualquer alteração bem-sucedida pela API, todo o cache fica desatualizado (a tela aberta segue o que já fazia; as outras buscam ao abrir). Os avisos em tempo real (DT-049) invalidam num ponto só, com a mesma regra de quem recarrega e a mesma espera por quem está editando;
- **novas tentativas:** só para falha de rede ou do servidor (5xx), no máximo 2; validação, permissão e "não encontrado" não repetem;
- **privacidade:** um cache por renderização no servidor e um só no navegador; ao sair da conta, ou quando a sessão expira, o cache é apagado, para a próxima pessoa no mesmo computador não ver dados de quem saiu;
- buscas canceladas quando a tela não precisa mais delas (`AbortSignal`).

### Consequências

- menos chamadas à API ao navegar no painel e listas compartilhadas (equipes, categorias) buscadas uma vez;
- 4 testes de interface (chave estável, busca única, troca de página sem piscar, cache apagado).

## DT-053 — Produção com Docker, Nginx e armazenamento S3

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto (aprovação de `docs/30-REVISAO-GERAL.md`, itens R-06 e R-11)

### Decisão

- **imagens:** um `Dockerfile` com alvos `api`, `web` e `migrate`, base Node 24.22.0 fixada por digest, usuário sem privilégio, `tini` como processo inicial e `HEALTHCHECK`. O site usa a saída `standalone` do Next (só na imagem; local segue com `next start`). Medidos: site 411 MB, API 806 MB;
- **`docker-compose.prod.yml`:** PostgreSQL → `migrate` (aplica migrações e sai) → `preparar` (catálogo de papéis, permissões e plano de contas, repetível, e primeiro administrador por `SEED_ADMIN_*`) → API → site → Nginx. Só o Nginx publica portas; os demais ficam na rede interna. Volumes persistentes para banco e arquivos. S3 próprio opcional (perfil `s3-proprio`, SeaweedFS fixado por digest), já que o MinIO deixou de publicar imagens;
- **Nginx:** HTTP → HTTPS, TLS 1.2/1.3, HTTP/2, certificados montados (Let's Encrypt com desafio HTTP), uploads até 12 MB, API direto (sem passar pelo site), fluxos ao vivo sem buffer e com 1 h de leitura, cache longo para `/_next/static`, rota interna de cache do site bloqueada para fora. O cabeçalho `X-Forwarded-For` é **substituído** pelo IP real, para ninguém forjar o próprio IP;
- **IP real:** `TRUST_PROXY` (padrão `loopback`; em contêiner, `loopback,uniquelocal`) define quem pode informar o IP. Sem isso, atrás do Nginx todos os visitantes dividiriam o mesmo limite de requisições;
- **leituras do próprio site:** as páginas renderizadas no servidor chamam a API com o segredo já compartilhado (`SITE_REVALIDATE_SECRET`, cabeçalho `x-fenix-internal`, comparação em tempo constante) e ficam fora do limite por IP; antes, sob tráfego alto, o limite bloquearia o próprio site;
- **armazenamento S3 (R-11):** `STORAGE_DRIVER=s3` com AWS ou compatível (R2, B2, SeaweedFS, MinIO), criptografia no servidor ligada por padrão, bucket privado (a API continua sendo a única porta, com autorização). Endereço público exige `https`; serviço da rede interna pode usar `http`. Versionamento do bucket é recomendado para recuperar arquivos;
- **migração dos arquivos:** `npm run storage:migrate` copia cada arquivo do disco para o S3, confere o SHA-256 antes e depois (lendo de volta) e só então atualiza o registro; repetível; `--simular` só confere;
- **erros 500:** o log passa a trazer onde ocorreram (pilha de chamadas), ainda sem a mensagem.

### Consequências

- verificado de ponta a ponta numa pilha real (banco, migrações, preparo, API, site, Nginx com HTTPS e S3): páginas públicas, cabeçalhos de segurança, fluxo ao vivo, redirecionamento HTTP → HTTPS, rota interna bloqueada, cadastro de conta e foto de perfil gravada no S3 e lida de volta;
- **bug de implantação encontrado e corrigido:** num banco novo, sem o catálogo do seed, o cadastro de qualquer pessoa dava erro 500. A etapa `preparar` resolve;
- **arquivos fora do lugar no desenvolvimento:** o servidor local, iniciado antes da mudança de `STORAGE_LOCAL_DIR` (DT-038), gravava em `apps/api/var/storage`. Os 2 envios afetados foram copiados para o lugar certo (conferidos pelo hash); a API agora mostra no início onde guarda os arquivos e avisa se for dentro do projeto. Ver `PEN-065`;
- 3 testes de integração contra S3 real (opcionais, com `S3_TEST_ENDPOINT`) e 4 testes unitários (rede interna, regras do S3, proxy confiável, leitura interna).

## DT-054 — Prisma 7

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto (aprovação de `docs/30-REVISAO-GERAL.md`, item R-01)

### Decisão

- **versão 7.10.1** (CLI, cliente e `@prisma/adapter-pg`), adotada 11 dias após a publicação porque a 7.10.0 trazia no CLI uma dependência (`mysql2`) com falha alta, mesmo critério de `PEN-055`. O projeto só usa PostgreSQL;
- **gerador `prisma-client`** em CommonJS (`moduleFormat = "cjs"`), com saída em `apps/api/src/generated/prisma` (fora do git; gerado no `npm install`, antes do build, do typecheck e dos testes). As 61 importações de `@prisma/client` passaram a apontar para o cliente gerado;
- **adaptador do driver** obrigatório: `PrismaService` e `createPrismaClient()` usam `PrismaPg` com o endereço limpo dos parâmetros do Prisma e 5 s para conectar (padrão do Prisma 6; o `pg` esperaria para sempre). Fora de produção, sem `DATABASE_URL`, a aplicação sobe e só a consulta falha; em produção, falta de endereço impede iniciar;
- **`prisma.config.ts`** na raiz com o caminho do esquema, das migrações e do banco (lido do ambiente; opcional para gerar sem banco, como no Docker). O esquema não tem mais `url`;
- **`.env`:** o Prisma 7 não carrega mais o `.env` sozinho. Os scripts do projeto já usavam `dotenv`; um teste dependia sem saber do carregamento automático e foi corrigido para declarar o que precisa;
- **testes:** o motor novo carrega o compilador de consultas (WebAssembly) com `import()` dinâmico; o Jest da API roda com `--experimental-vm-modules`. A preparação do banco de testes usa o `pg` direto;
- **Docker:** a imagem da API leva o motor novo; a de migrações usa o CLI 7.10.1 e o `prisma.config.ts`.

### Consequências

- nenhuma mudança no esquema nem nas migrações; consultas, transações, travas de linha e `LISTEN/NOTIFY` seguem iguais;
- verificado: `npm run check` (lint, typecheck, 216 + 56 testes, build), 132 testes de integração, pilha Docker completa (migrações, preparo, cadastro e arquivo no S3) e a API local contra o banco de desenvolvimento;
- `prisma migrate dev` não gera mais o cliente sozinho: rodar `npm run prisma:generate` depois de mudar o esquema.

## DT-055 — NestJS 12

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto (aprovação de `docs/30-REVISAO-GERAL.md`, item R-02)

### Decisão

- **versões:** `@nestjs/common`, `core`, `platform-express` e `testing` 12.1.3; `@nestjs/swagger` 12.0.2; `@nestjs/cli` 12.0.8; `@nestjs/throttler` 6.7.1 (já aceita o 12). Todas com 14 dias ou mais. Os `overrides` da raiz passaram a fixar o Nest em 12.1.3;
- **continua CommonJS:** os pacotes do Nest 12 são só ESM, e o Node 24 permite `require` de ESM. O TypeScript do backend passou de `Node16` para `node20`/`nodenext`, o modo que entende isso (no `Node16`, o compilador recusa). O teste que protege essa configuração foi atualizado;
- **adaptador HTTP explícito:** `NestFactory.create(AppModule, new ExpressAdapter())` e o mesmo nos testes. A busca automática parte do `@nestjs/core`, na raiz do `node_modules`, e não achava o `@nestjs/platform-express`, que o npm instalou dentro da API. Sem isso, **a API não iniciava**; os testes não mostravam porque o problema só aparecia fora deles. Encontrado ao subir a API de verdade;
- **imagem Docker:** passa a copiar também `apps/api/node_modules`, pelo mesmo motivo;
- **DTOs com nome repetido** no Swagger (`CategoryDto`, `ReasonDto`), que virarão erro na próxima versão maior, receberam nomes por módulo (`FinanceCategoryDto`, `SportCategoryDto`, `AccessReasonDto`, `PartnerReasonDto`). A API sobe sem avisos.

### Consequências

- nenhuma mudança de comportamento; a mudança de ordem dos ganchos de ciclo de vida do Nest 12 não afetou nada (testes de integração passam);
- verificado: `npm run check`, 132 testes de integração, API local contra o banco de desenvolvimento (inclusive `/docs/openapi.json`) e a pilha Docker completa.

## DT-056 — TypeScript 7 com o 6 de compatibilidade

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto (aprovação de `docs/30-REVISAO-GERAL.md`, item R-03)

### Contexto

O TypeScript 7.0 (compilador nativo) ainda não tem a API em JavaScript que typescript-eslint, ts-jest, Next.js e o CLI do Nest usam; ela deve chegar na 7.1, hoje só em versões noturnas.

### Decisão

- **arranjo recomendado pela Microsoft:** `@typescript/native` → `typescript@7.0.2` (comando `tsc`) e `typescript` → `@typescript/typescript6@6.0.2` (API do 6.0.3 para as ferramentas, comando `tsc6`);
- **o TypeScript 7 verifica os tipos** de todo o projeto (`npm run typecheck`) e compila o pacote compartilhado; lint, testes, Next e o build do Nest usam o 6 até as ferramentas suportarem o 7;
- opções removidas no 7: a biblioteca compartilhada saiu de `CommonJS`/`node10` para `node20`/`nodenext` (continua gerando CommonJS). O backend já estava em `node20` (DT-055);
- decoradores do Nest (`experimentalDecorators`, `emitDecoratorMetadata`) passam na verificação do 7.

### Consequências

- verificado: `npm run check`, 132 testes de integração e a pilha Docker completa;
- medido na API: verificação de tipos em cerca de 7 s nas duas versões; o ganho de velocidade anunciado não apareceu neste projeto e nesta máquina;
- revisar quando o typescript-eslint, o ts-jest, o Next e o Nest suportarem a API do 7.1: aí sai o pacote de compatibilidade.

## DT-057 — Busca global no painel

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto (Fase 9, `docs/30-REVISAO-GERAL.md` §4 item 7)

### Decisão

- `GET /api/v1/search?q=` (mínimo 2, máximo 80 caracteres; `dashboard.read`; 60 por minuto) procura em atletas, pedidos (número e cliente), produtos (nome e SKU), parceiros, usuários (nome e e-mail), interessados, seletivas e notícias, até 5 por grupo;
- cada grupo só aparece para quem tem a permissão daquele módulo; o resultado traz nome, uma linha de contexto e o link, sem documento, telefone ou e-mail de terceiros;
- sem diferenciar maiúsculas nem acentos, com a extensão `unaccent` do PostgreSQL (migração `20261026200000_busca_sem_acento`); curingas digitados (`%`, `_`) são tratados como texto;
- no painel, botão "Buscar" e atalho Ctrl+K (⌘K), resultados enquanto se digita, setas e Enter.

### Consequências

- 3 testes de integração (acentos e link, curingas, tamanho mínimo e permissão).

## DT-058 — Painel financeiro com gráficos

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto (Fase 9, `docs/30-REVISAO-GERAL.md` §4 item 5)

### Decisão

- `GET /api/v1/finance/trend?months=` (3 a 24, padrão 12; `finance.read`): por mês, no fuso do clube, receita e despesa **confirmadas** (transferências entre contas não contam) e resultado. Com `fees.read`, também a inadimplência e o previsto a receber;
- **inadimplência do mês** = valor ainda em aberto das mensalidades daquele mês de referência que já venceram ÷ valor cobrado delas. Sem mensalidade vencida no mês, não há taxa (o gráfico mostra lacuna, não zero). **Previsto** = mensalidades em aberto que vencem nos próximos 30 dias;
- tela Caixa → Painel financeiro: números do mês, colunas de receita × despesa e linha de inadimplência, em SVG próprio (sem biblioteca). Cores validadas por ferramenta para daltonismo e contraste; dica ao passar o mouse e no foco do teclado; tabela equivalente; marcas do eixo em passos redondos.

### Consequências

- conferido com uma prévia renderizada: corrigidos rótulos do eixo cortados e marcas quebradas (1,3 mil), e o eixo repetido "R$ 0" num clube sem movimento;
- 3 testes de unidade da API, 3 de interface e 3 de integração (meses em ordem, só lançamentos confirmados, inadimplência só com permissão).

## DT-059 — App instalável (PWA)

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto (Fase 9, `docs/30-REVISAO-GERAL.md` §4 item 6)

### Decisão

- manifesto com ícones (DT-046) e **service worker conservador** (`public/sw.js`), registrado só em produção: guarda apenas arquivos estáticos com hash no nome e a pasta da marca; **nunca** páginas, respostas da API ou fotos, para que dados de uma conta não fiquem no aparelho. Sem internet, abre `/offline` ("Você está sem internet");
- botão "Instalar aplicativo" no rodapé, visível só quando o navegador oferece a instalação;
- CSP com `worker-src 'self'` e `manifest-src 'self'`; `/offline` fora da indexação.

### Consequências

- verificado na pilha Docker (modo produção): `/sw.js`, `/offline` e o manifesto servidos e liberados pela CSP. O comportamento no navegador entra nos testes de ponta a ponta;
- avisos no celular por notificação push ficam para depois: hoje os avisos saem por e-mail e WhatsApp (DT-048).

## DT-060 — Presença em treinos: cancelada

- **Estado:** Cancelada
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto ("cancela treinos e chamada", 2026-10-26)

### Decisão

- a presença em treinos (treinos por equipe e chamada por atleta), recomendada em `docs/30-REVISAO-GERAL.md` §4 item 3, foi cancelada durante a implementação, antes de qualquer entrega. Nada foi commitado; a migração aplicada só no banco de desenvolvimento foi desfeita (tabelas vazias removidas e o registro da migração apagado), e o esquema voltou a coincidir com o banco;
- o item volta para "itens futuros sem fase autorizada" do roadmap.

## DT-061 — Pendências no menu do painel e avisos flutuantes

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto ("mostrar bolinhas informando quando chegar coisas novas" e "notificações flutuantes em tempo real", 2026-10-26)

### Decisão

- **bolinhas do menu** (`GET /dashboard/badges`): contam o que espera ação, não o que cada pessoa já viu, para todos da diretoria verem o mesmo número e ele zerar quando a tarefa é feita. Pedidos: comprovantes a conferir + pedidos pagos a separar; Mensalidades: comprovantes a conferir; Interessados e Seletivas: novos; Agendamentos: pedidos; Fórum: denúncias abertas; Privacidade: pedidos de titulares em aberto. Cada contagem só sai com a permissão do módulo; o botão "Menu" do celular mostra o total; tudo se atualiza pelo tempo real (DT-049);
- **avisos à diretoria:** pedido novo, comprovante de pedido, comprovante de mensalidade, interessado novo e inscrição em seletiva viram notificação para quem tem a permissão do módulo. Finalidade nova **"Tarefas da diretoria"** (`OPERATIONS`, tipos `staff.*`): no painel sempre, e-mail e WhatsApp desligados por padrão, para não lotar a caixa de entrada; só quem acessa o painel vê essa finalidade nas preferências. O aviso roda depois da operação e nunca a desfaz;
- **avisos flutuantes:** ao chegar uma notificação nova, ela surge no canto superior direito, some em 7 s (pausa com o mouse ou o foco), pode ser fechada ou clicada para abrir; no máximo 3 de uma vez; só o que chegou depois de a página abrir.

### Consequências

- migração `finalidade_tarefas_diretoria` (valor novo no enum);
- 3 testes de integração (interessado novo soma na bolinha e avisa a diretoria; sem pendência o item some; finalidade só para a diretoria, com e-mail desligado).

## DT-062 — Excluir contas financeiras e remessas sem apagar histórico

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto ("poder excluir Contas financeiras criadas, poder criar, editar, excluir (CRUD) e remessas? [...] e cupons", 2026-10-26)

### Decisão

- **conta financeira:** exclusão lógica (`deletedAt`) só quando a conta nunca foi movimentada (sem lançamentos, transferências nem fechamentos). Com uso, a API recusa (409) dizendo onde está em uso e sugere inativar, que esconde a conta sem perder o histórico (AGENTS.md: registros financeiros não podem sumir). A única conta ativa não pode ser excluída, senão o clube fica sem onde registrar recebimentos. A tela usa o mesmo gerenciador das categorias (editar nome, inativar/reativar, excluir com motivo);
- **remessa:** exclusão lógica só em rascunho, agendada ou cancelada e sem nenhum item de pedido; remessa aberta precisa ser cancelada antes, e remessa com pedidos fica para sempre (os pedidos e estornos apontam para ela). Ao excluir, os produtos vinculados saem junto e itens de carrinho que apontavam para ela são removidos (carrinho não é histórico). A tela de detalhes ganha **Editar** (nome, descrição, política, previsão de chegada; período e quantidades só até a encomenda, como a API já exigia) e **Excluir**;
- **cupons:** o cadastro completo já existia (criar, editar, ativar/inativar, excluir sem uso), sem mudança;
- toda exclusão pede motivo e vai para a auditoria (`finance.account.deleted`, `campaign.deleted`).

### Consequências

- `DELETE /finance/accounts/:id` (`finance.setup`) e `DELETE /campaigns/:id` (`campaigns.manage`);
- 2 testes de integração (conta usada recusada e preservada; conta sem uso excluída; remessa aberta e com pedido recusadas; rascunho editado e excluído).
- correção junto: o ajuste de estoque (+/−) não aceitava o sinal de menos depois de o campo virar só números (DT-051); ganhou o modo "inteiro com sinal", com o teclado comum no celular.

## DT-063 — Logos de cada contexto usadas no site

- **Estado:** Aceita
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto ("existe logo dos times, mas elas não são usadas de fato", 2026-10-26)

### Decisão

As imagens enviadas em Configurações → Marca passam a aparecer onde fazem sentido; sem a do contexto, usa-se o brasão oficial (`lib/brand.ts`):

- **time masculino / feminino:** nos cartões "Nossos times" do Início, no título de Times quando filtrado e em cada time da página Times (misto e outros usam o brasão);
- **diretoria:** no topo do menu do painel;
- **capa:** faixa no topo do Sobre e imagem padrão ao compartilhar links do site (sem capa, o brasão). Notícias continuam com a própria capa.

## DT-064 — Logo própria em cada equipe

- **Estado:** Aceita (substitui a parte "time masculino / feminino" da DT-063)
- **Data:** 2026-10-26
- **Aprovador:** responsável do projeto ("seria bom transferir essa parte de imagens para dentro das configurações dos times criados [...] ficaria lá apenas a logo do time oficial", 2026-10-26)

### Contexto

As logos "time masculino" e "time feminino" ficavam em Configurações e eram associadas pelo **tipo** da equipe: qualquer equipe masculina herdava a mesma logo, e equipes de outros tipos (ex.: 4x4, misto) não tinham como ter logo própria.

### Decisão

- cada equipe tem `logoMediaFileId` (opcional), enviado em Painel → Equipes, na edição do time (`PUT /teams/:id/logo`, `DELETE /teams/:id/logo`, permissão `teams.manage`); imagem pública validada e otimizada como as demais logos; troca e remoção auditadas;
- sem logo própria, o site usa o brasão oficial;
- no site: cada cartão em Times mostra a logo da equipe; o título de Times filtrado e os cartões Masculino/Feminino do Início usam a logo da primeira equipe daquele tipo que tenha logo;
- Configurações → Marca fica com **brasão oficial, logo da diretoria e capa**, que não pertencem a uma equipe; o envio de "masculino"/"feminino" lá passa a responder 422 (`TEAM_LOGO_MOVED`) indicando Equipes;
- a migração `logo_por_equipe` copia as logos antigas para as equipes desse tipo e remove as duas entradas de Configurações, para nada sumir do site. Equipes criadas depois começam sem logo (brasão) até receberem a própria.

### Consequências

- 1 teste de integração (permissão, envio sem arquivo, envio, elenco público com a logo, remoção) e ajuste do teste de logos de Configurações.

## DT-065 — Excluir conta financeira com histórico

- **Estado:** Aceita (amplia a DT-062)
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto ("não consigo excluir contas desativadas e nem excluir", 2026-10-27)

### Contexto

A DT-062 só deixava excluir conta nunca movimentada e, nas demais, sugeria inativar. Conta já inativa ficava sem saída e a lista crescia sem fim.

### Decisão

- conta sem lançamentos, transferências nem fechamentos: exclusão lógica direta (como antes);
- conta com histórico: exclusão lógica permitida se estiver **inativa**, **sem lançamento pendente** e com **saldo zero** (calculado de todos os lançamentos confirmados). Os lançamentos, transferências e fechamentos continuam ligados à conta e aparecem nos relatórios pelo nome; nada do histórico financeiro é apagado ou reescrito (AGENTS.md);
- conta com saldo: recusa (`BALANCE_NOT_ZERO`) pedindo transferir o saldo antes; ativa: recusa (`ACCOUNT_ACTIVE`) pedindo inativar antes; a única conta ativa não pode ser excluída;
- a verificação trava a conta (`FOR UPDATE`) para nenhum lançamento entrar no meio; motivo, contagens e saldo vão para a auditoria;
- na tela, contas inativas ficam recolhidas em "Contas inativas (N)".

## DT-066 — Mensalidades de planos inativados ou excluídos

- **Estado:** Aceita (complementa RN-MEN-001)
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto ("existe um plano ativo, mas ainda tem muitas mensalidades antigas ainda vigentes. construa a regra de negócio das mensalidades desativadas ou apagadas", 2026-10-27)

### Contexto

Inativar ou excluir um plano não tocava nas cobranças já geradas: mensalidades futuras de um plano excluído continuavam em aberto para sempre, e os atletas seguiam vinculados a ele (sem poder receber outro plano).

### Decisão

Mesmo padrão da inativação de atleta (COR-018):

- **inativar:** antes de confirmar, a tela mostra o impacto (`GET /fee-plans/:id/impact`: atletas vigentes, mensalidades canceláveis e as que continuam) e oferece, já marcados: cancelar as mensalidades **do mês atual em diante sem nenhum pagamento** e encerrar hoje o vínculo dos atletas. Com algum efeito, o motivo é obrigatório;
- **excluir:** os dois efeitos valem sempre (plano excluído não pode seguir cobrando); antes era recusado com atletas vigentes;
- **nunca mudam:** mensalidades de meses passados (dívida real) e qualquer mensalidade com pagamento; reativar o plano não recria o que foi cancelado;
- cada mensalidade cancelada e cada vínculo encerrado gera auditoria com o motivo;
- dados anteriores à regra: `npm run db:fees-ended-plans` (simula; grava com `--apply`) aplica o mesmo aos planos já excluídos, com auditoria `maintenance.fee_plan.ended`.

## DT-067 — Avisos de notícias, eventos e tópicos do fórum

- **Estado:** Aceita
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto ("colocar nas opções para receber avisos sobre notícias, eventos, fórum por e-mail ou WhatsApp (qualquer usuário pode configurar se recebe ou não)", 2026-10-27)

### Decisão

- finalidades novas: **Notícias do clube** (`NEWS`), **Eventos e jogos** (`EVENTS`) e **Novos tópicos no fórum** (`FORUM_TOPICS`); "Fórum" passa a se chamar "Fórum: respostas aos meus tópicos e moderação";
- disponíveis para qualquer conta; começam **desligadas**. Só quem liga e-mail ou WhatsApp recebe (inclusive o aviso no painel), para ninguém ser inundado;
- notícia: ao publicar agora, ou quando a agendada fica visível (rotina a cada 5 min); evento: público, agendado e ainda por acontecer; tópico: só em categoria pública, sem avisar o autor;
- cada conteúdo é anunciado uma vez (`announcedAt` + chave idempotente por pessoa); conteúdo com mais de 7 dias não é anunciado; o que já estava no ar na atualização foi marcado como anunciado;
- envio em lotes de 500 pessoas pela fila de entregas existente (DT-048); falha no aviso nunca desfaz a publicação.

## DT-068 — Carteirinha digital: atleta e afiliado, benefícios de parceiros

- **Estado:** Aceita
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto (regras A a G aprovadas em 2026-10-27; "a carteirinha será usada para conseguir desconto em lojas parceiras e outras coisas"; "QR só confere"; "a diretoria faz a suspensão quando achar necessário"; menores "foto só com autorização"; afiliação "como pedido da loja", "período em meses", impressão "incluir agora")

### Decisão

**A. Tipos.** *Atleta:* quem faz parte do time; gratuita, existe enquanto o atleta estiver Ativo. *Afiliado:* qualquer pessoa compra um plano de afiliação na loja e ganha os benefícios dos parceiros. Diretoria só tem carteirinha se também for atleta ou afiliado.

**B. Situações.** Ativa, suspensa (pela diretoria, com motivo, quando achar necessário), vencida (afiliação depois da data final) e cancelada. Nada suspende sozinho (atraso de mensalidade não afeta). *Revisto em 2026-11-09 por `DT-101`: a carteirinha de atleta fica suspensa por mensalidade atrasada além da tolerância e volta ao pagar.* Suspensa: o dono vê "Carteirinha suspensa, fale com a diretoria"; quem confere vê "inválida". Carteirinha de atleta também é inválida se o atleta não estiver Ativo.

**C. QR e conferência.** O QR leva só um código assinado (sem dado pessoal) que muda a cada minuto e vale no máximo 2 minutos; print não serve. Ler o QR abre `/validar/<código>`: válida/inválida, tipo, nome curto (ex.: "Ana S."), foto, validade (afiliado) e os benefícios que valem para aquele tipo. Parceiro só confere, sem login e sem registrar uso. Quem tem a permissão **Conferir carteirinhas** (`cards.read`) vê, logado, nome completo, equipes e situação; "mensalidade em dia" só com `fees.read`. Reemitir (com motivo) cria versão nova e invalida na hora os QR anteriores, inclusive o impresso.

**Menores de idade.** Para quem confere sem login, a foto só aparece se o responsável autorizou o perfil público do menor; sem autorização, só o primeiro nome e "menor de idade: confira documento". A diretoria sempre vê a foto.

**D. Benefícios.** Por parceiro: título, desconto em % (1 a 100), condições opcionais (texto), para quem vale (Atletas, Afiliados ou Ambos), início e fim opcionais, ativo/inativo. Criar, editar, desativar/reativar e excluir (lógico). Só aparecem os ativos, dentro do período e de parceiro ativo; aparecem na página do parceiro no site e na carteirinha.

**E. Administração** (Painel → Carteirinhas; permissões `cards.manage` e `benefits.manage`). Lista com filtro por tipo e situação; suspender/reativar e cancelar (com motivo), reemitir, estender a validade de afiliado, corrigir nome de beneficiário (só erro de digitação, com motivo) e histórico de conferências.

**F. Visual.** Três modelos prontos (Clássico escuro e vermelho, Claro, Faixa), logo oficial (ou a logo da equipe, para atleta) e imagem de fundo opcional enviada pela diretoria; configuração única para todas as carteirinhas.

**Impressão.** Botão Imprimir gera a carteirinha no tamanho de cartão (85,6 × 54 mm, frente e verso). O impresso tem QR fixo daquela versão (o papel não muda a cada minuto); reemitir o invalida.

**G. Registro e privacidade.** Cada conferência registra carteirinha, instante e resultado, sem dados de quem leu; retenção de 12 meses. Quem confere nunca vê CPF, contato, idade ou mensalidade.

**Afiliação na loja** (detalhe aprovado em 2026-10-27: "a afiliação é especial [...] quantidade de vezes comprada é preciso informar o nome do beneficiário 1, 2 [...] a diretoria informa o tempo de validade [...] podendo estender, revogar benefícios quando quiser [...] é de uso pessoal"):

- produto do tipo **Afiliação**, com preço e validade em meses definidos pela diretoria;
- comprar quantidade N exige N beneficiários (nome completo obrigatório, e-mail opcional; o beneficiário 1 vem preenchido com quem compra);
- pagamento confirmado: nasce uma carteirinha de afiliado por beneficiário, da confirmação até a data final. Com e-mail de conta existente, aparece na conta do beneficiário; senão, em "Carteirinhas que comprei" de quem pagou, e passa para o beneficiário quando ele criar conta com aquele e-mail;
- pessoal e intransferível; renovar (comprar de novo para a mesma carteirinha) soma ao período atual; aviso 15 dias antes de vencer;
- enquanto houver afiliação à venda, o Início mostra o bloco "Afiliações abertas", e o painel tem o botão "Avisar todos" (uma notificação, finalidade "Avisos da diretoria").

## DT-069 — Produtos personalizados

- **Estado:** Aceita
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto ("a Fênix vende produtos personalizados com tamanho, variação de modelo e cor, nome na camisa, isso tem que entrar como um cadastro especial da loja"; ajuste: "adicione na planilha para envio tamanho")

### Decisão

- a diretoria marca o produto como **personalizado** e define os campos (ex.: "Nome na camisa", texto até 12 letras, maiúsculas automáticas; "Número", de 0 a 99), cada um obrigatório ou opcional e com acréscimo de preço opcional;
- tamanho, modelo e cor continuam como variações; a página do produto os mostra como seletores por atributo, com guia de medidas opcional;
- no carrinho, cada personalização diferente é uma linha própria, editável até fechar o pedido; depois do pagamento a personalização fica travada;
- a planilha de produção da remessa (envio à malharia) traz, por peça, **tamanho, modelo, cor, nome e número**;
- no checkout, item personalizado exige marcar "Este item é personalizado: não tem troca ou devolução por arrependimento".

## DT-070 — Entrega comprovada, desistência e defeito

- **Estado:** Aceita; a exceção de itens personalizados foi revista por `DT-093` (2026-11-01)
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto ("ao comprar online qualquer item da loja o usuário tem direito a pedir reembolso com 7 dias [...] produtos feitos personalizadamente não têm reembolso"; prazo "da retirada do produto"; prova de entrega "foto ou confirmação")

### Decisão

- **entrega comprovada:** ao registrar a retirada, a diretoria anexa uma foto (item entregue ou documento assinado) **ou** o comprador toca em "Recebi" em Meus pedidos. Sem nenhum dos dois, a retirada fica "aguardando confirmação" e o comprador é avisado; os prazos só começam com uma das provas;
- **arrependimento (CDC art. 49):** "Desistir da compra" em Meus pedidos até 7 dias depois da entrega comprovada, para itens não personalizados; afiliação, 7 dias a partir da ativação (a carteirinha é cancelada). Não exige motivo. Pedido ainda não retirado pode ser cancelado com estorno. Dentro do prazo, a diretoria não pode negar: registra a devolução do item e faz o estorno integral pelo fluxo do Caixa;
- **defeito (CDC arts. 18 e 26):** "Problema com o produto" por 90 dias depois da entrega comprovada, para qualquer item, inclusive personalizado; a diretoria analisa e resolve com troca, conserto ou estorno, sempre com resposta registrada;
- solicitações geram aviso e bolinha no painel; os textos dos direitos aparecem na página do produto, no carrinho, no checkout e em Termos;
- ressalva registrada: a exclusão de personalizados do arrependimento segue o entendimento usual dos tribunais, não um texto expresso do CDC; recomenda-se conferência jurídica antes da publicação.

## DT-071 — PIX automático

- **Estado:** Aceita
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto (intermediário "Mercado Pago"; alcance "pedidos e mensalidades"; "PIX com comprovante continua como alternativa"; validade "pedido: reserva; mensalidade: 24 h")

### Decisão

- módulo `pix` com conector trocável (`PIX_PROVIDER`): `sandbox` (modo de teste: QR com chave fictícia, pagamento só por "Simular pagamento"; proibido em produção), `mercadopago` (`/v1/payments` com `payment_method_id: pix`) ou `off`;
- o QR vale pela reserva do pedido (mínimo de 30 minutos, exigência do Mercado Pago; com menos, a tela orienta usar o comprovante) e por 24 horas na mensalidade; QR pendente que ainda vale é reaproveitado;
- **baixa:** o aviso do intermediário (webhook) só é aceito com assinatura válida (HMAC-SHA256 sobre `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`, conforme a documentação oficial) e nunca é usado sozinho: a situação é sempre buscada no intermediário. Avisos repetidos são ignorados (`pix_webhook_events`); uma conferência a cada 2 minutos cobre avisos perdidos;
- pago e conferido: cria o pagamento (intermediário e referência guardados), confirma e lança a entrada no Caixa sem pessoa da diretoria (auditoria com ator "sistema"), pela mesma rotina do pagamento manual;
- pago fora do esperado (pedido cancelado ou vencido, valor diferente do saldo, mensalidade cancelada): **nada é baixado**; a cobrança fica "para revisar", a diretoria recebe aviso e bolinha em Painel → PIX automático, estorna no intermediário ou registra manualmente e marca como resolvido (com motivo);
- a conta do Caixa que recebe é escolhida no painel (padrão: "Conta bancária / PIX");
- o PIX com comprovante continua disponível ao lado, e o intermediário fora do ar só desliga o botão automático;
- segredos só no ambiente; token nunca em log ou mensagem de erro; o QR guarda só o "copia e cola".

### Consequências

- tabelas `pix_charges` e `pix_webhook_events`; `team_settings.pix_account_id`; confirmação de pagamento aceita ator nulo (sistema);
- testes: assinatura, CRC do BR Code e conector do Mercado Pago (unidade, com a API simulada); pedido, mensalidade, revisão e visitante (integração, modo de teste). O conector real só é exercitado com credenciais do clube (passo a passo em `docs/COMO-EXECUTAR.md`).

## DT-072 — Aba Afiliação no painel

- **Estado:** Aceita
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto ("assim como existe uma aba para remessas eu gostaria de uma aba para a afiliação")

### Decisão

- área própria no painel, **Afiliação**, com abas: Visão geral, Planos de afiliação, Benefícios, Carteirinhas e Visual da carteirinha; sai de Loja → Produtos e de Parceiros;
- o plano de afiliação **continua sendo um produto da loja** (tipo afiliação) por baixo, para manter carrinho, beneficiários, pagamento, PIX, desistência e estorno iguais aos da DT-068/DT-070. Nenhuma regra de negócio mudou;
- plano novo pela aba: nome, preço (por carteirinha), validade em meses e descrição; nasce como rascunho na categoria "Afiliação" da loja, criada na primeira vez; edição com preço promocional, período de venda opcional (de/até, que pode ser limpo), limite por comprador, destaque, fotos, publicar, pausar venda, excluir (com motivo) e aviso "afiliações abertas";
- validade alterada vale para as próximas vendas; carteirinhas já emitidas mantêm a data (estender é ação da carteirinha);
- visão geral: afiliados válidos, vencendo em 15 dias, suspensas e vencidas, atletas com carteirinha, benefícios valendo, planos com carteirinhas ativas/emitidas e benefícios valendo hoje;
- "Tipos de carteirinha" fixos na visão geral (confirmados pelo responsável em 2026-10-27): **atleta**, gratuita e automática para todo atleta com cadastro ativo, que deixa de valer só quando o atleta é inativado (escolha "Só quando inativado"; sair de uma equipe não basta); **afiliado**, paga, comprada por qualquer pessoa num plano, podendo ter descontos maiores ou benefícios a mais. Cada tipo mostra os benefícios valendo para ele e leva à lista filtrada (`?publico=ATHLETES|AFFILIATES`), que já vem com o público preenchido no novo benefício. A diretoria suspende ou cancela qualquer uma a qualquer momento;
- carteirinhas filtráveis por plano; Produtos lista só mercadorias e não oferece mais o tipo afiliação; endereços antigos (`/admin/carteirinhas`) redirecionam.

### Consequências

- rotas `POST /store/memberships`, `GET /cards/overview`, filtros `kind` (produtos) e `planId` (carteirinhas); `availableFrom/Until` aceitam string vazia para limpar;
- produto de afiliação nasce com uma única variação "Afiliação";
- testes: integração (criação, permissões, visão geral por plano, filtros e período de venda) e E2E da aba em 390 px e 1280 px.

## DT-073 — Permissões novas sincronizadas ao iniciar a API

- **Estado:** Aceita
- **Data:** 2026-10-27
- **Motivo:** as permissões da carteirinha (`cards.read`, `cards.manage`, `benefits.manage`) existiam no código, mas só chegavam ao banco com `npm run db:seed`; a diretoria recebia "Você não tem permissão para esta ação" na aba Afiliação.

### Decisão

- ao subir, a API roda a mesma sincronização do seed (`syncAccessCatalog`): cria permissões novas do catálogo e as concede aos papéis de sistema conforme o padrão (administrador: todas; diretoria: todas menos governança);
- permissões que a administração removeu de um papel continuam removidas (só se concede o que o banco ainda não conhecia);
- falha na sincronização (ex.: duas instâncias ao mesmo tempo) só gera aviso e não impede a API de subir.

### Consequências

- nenhuma versão nova depende de lembrar o seed para liberar telas; `npm run db:seed` continua servindo para o primeiro administrador.

## DT-074 — Benefício de parceiro sem cadastro no site

- **Estado:** Aceita
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto ("não preciso ter um parceiro cadastrado no site para dar a promoção, algumas lojas parceiras não vão querer criar um cadastro direto na nossa loja, fica só no boca a boca")

### Decisão

- o benefício (DT-068 D) passa a ter **um** de dois: parceiro cadastrado em Parceiros **ou** só o nome da loja, com "onde fica / contato" opcional (texto livre, até 500 caracteres); o banco garante exatamente um (`CHECK`);
- parceiro sem cadastro não tem página, logo nem contrato: o benefício vale enquanto estiver ativo e no período; o de parceiro cadastrado continua dependendo do parceiro ativo;
- na edição, o nome e o contato do parceiro sem cadastro podem ser corrigidos; o de parceiro cadastrado vem do cadastro dele;
- aparece na carteirinha (com o contato), na conferência pelo QR e no site em Parceiros → "Outros descontos com a carteirinha".

### Consequências

- `partner_benefits.partner_id` opcional, colunas `partner_name` e `partner_details` (migração `20261027080000_beneficio_sem_parceiro_cadastrado`);
- teste de integração cobre criação, os dois ao mesmo tempo (recusado), edição e listagem pública; E2E cria pelo formulário.

## DT-075 — Entrega em casa com comprovante de entrega

- **Estado:** Aceita; implementada em 2026-10-28 (etapa 1, entrega no pedido; etapa 2, comprovante de entrega)
- **Data:** 2026-10-27
- **Aprovador:** responsável do projeto (taxa "por bairro/região"; área "só Rio Branco"; frete grátis "acima de um valor"; código "sim, opcional"; entregador visível "primeiro nome, veículo e placa"; "não recebi" em "3 dias"; link do motoboy "sim, com as opções B e C também")
- **Substitui:** a recomendação da `PEN-028` de deixar frete para depois.

### Decisão

Regras `RN-ENT-001` a `RN-ENT-007` em `docs/04`. Em resumo:

- **checkout:** retirada grátis ou entrega em casa por pedido; endereço com CEP e bairro da lista atendida; taxa por região de Rio Branco; frete grátis opcional acima de um valor; resumo "Produtos + Entrega − Desconto = Total";
- **valores:** taxa fixada no pedido, fora do cupom, no total e no PIX; receita "Entregas" no Caixa; devolução integral na desistência (CDC art. 49);
- **andamento:** Pago → Em separação → Saiu para entrega → Entregue; tentativa sem sucesso permite nova entrega ou troca para retirada; avisos "Saiu para entrega" e "Entregue";
- **entregador:** dados opcionais (tipo, nome ou cadastro de entregadores, telefone, veículo, placa, observação); comprador vê primeiro nome, veículo e placa;
- **comprovação:** código de 4 dígitos enviado ao comprador (guardado só como hash; nunca exibido no painel), link único sem login para entregador de fora, digitação do código pela diretoria, foto anexada depois, "Recebi" do comprador; entrega só marcada abre 3 dias para "Não recebi";
- **LGPD:** endereço e dados do entregador restritos a quem cuida de pedidos, fora de logs; fotos como os comprovantes atuais.

### Implementação prevista

1. Entrega no pedido: configuração (regiões, bairros, valores, prazos, frete grátis, liga/desliga), escolha no checkout (com conta e visitante), endereços salvos, taxa no total/PIX/Caixa, estorno com a taxa.

### Como ficou a etapa 1 (2026-10-28)

- **dados:** `delivery_zones` e `delivery_neighborhoods` (bairro único entre os não excluídos, comparado sem acento e caixa), `user_addresses` (até 10 por pessoa, um padrão; o dono apaga de vez), no pedido `fulfillment`, `delivery_fee_amount`, `delivery_zone_id`, `delivery_address` (cópia em JSON com região e prazo) e `out_for_delivery_at`; configuração em `team_settings` (ligada, cidade, UF, frete grátis). Pedido com entrega sempre tem endereço (`CHECK`);
- **estado novo** `OUT_FOR_DELIVERY` ("Saiu para entrega"): pago/em separação → saiu → entregue, ou volta para separação (nova tentativa). "Pronto para retirada" só para retirada e "Saiu para entrega" só para entrega. Na chegada da remessa, pedido com entrega vai para separação com aviso próprio;
- **Caixa:** cada pagamento continua com um lançamento. Quando o pagamento que quita um pedido com entrega é confirmado, a taxa é separada num **pagamento irmão** (`is_delivery_fee`), lançado na categoria de sistema **"Entregas"**; o valor recebido não muda. Pagamentos parciais fora desse caso ficam como venda. Categorias e métodos de sistema que faltarem são criados ao subir a API, como as permissões (DT-073);
- **devolução:** estorno de item sai primeiro do pagamento dos produtos; a taxa só é devolvida quando a desistência cobre **todas** as unidades do pedido (desistência parcial mantém a entrega cobrada); cancelar o pedido estorna tudo;
- **CEP:** consultado no ViaCEP **pela API** (`GET /public/postal-codes/:cep`, com limite de requisições), para o navegador não falar com terceiros; falha ou `POSTAL_CODE_LOOKUP=off` só deixa a pessoa digitar;
- **permissão** nova `delivery.manage` (Painel → Loja → Entrega em casa), liberada a administrador e diretoria ao subir a API;
- **LGPD:** endereços salvos entram na exportação de dados e são apagados na eliminação da conta; o endereço do pedido segue a guarda do pedido.

### Como ficou a etapa 2 (2026-10-28)

- **dados:** `couriers` (entregadores, exclusão lógica) e `delivery_attempts` (cada saída: cópia de tipo, nome, telefone, veículo e placa; observação; link; tentativas de código; quem recebeu; foto; motivo da falha; quem registrou). Uma saída em andamento por pedido (índice único parcial). No pedido: `delivery_code_encrypted`, `delivery_proof_kind` e os campos do "Não recebi";
- **saída para entrega:** só pelo quadro "Entrega" do pedido (o botão genérico de estado recusa), com pedido pago ou em separação. Gera o código de 4 dígitos uma vez por pedido (nas saídas seguintes é o mesmo), guardado **cifrado** com a chave de dados e entregue só ao comprador (Meus pedidos, consulta de visitante e aviso/e-mail). O painel nunca recebe o código;
- **link do entregador:** token aleatório, só o hash no banco, válido por 24 horas; "Gerar novo link" troca o token; vira inválido quando a entrega fecha, a saída falha ou é cancelada. A página mostra primeiro nome do cliente, endereço sem CEP, referência e telefone, com "Abrir no mapa" e "Ligar". Resposta igual para link inexistente ou vencido;
- **código:** comparação em tempo constante; 5 erros por saída bloqueiam o código (depois só a diretoria confirma por foto ou marcação); limite de requisições nas rotas públicas;
- **provas:** código e "Recebi" (fortes) e foto com "quem recebeu" (média) comprovam a entrega na hora; "Entregue" só pela diretoria fica como prova fraca (`STAFF_ONLY`), abre o "Não recebi" por 3 dias e, sem aviso, a entrega fica confirmada sozinha (tarefa de hora em hora, com a data de entrega + 3 dias). A prova mais forte nunca é rebaixada;
- **"Não recebi":** pelo comprador (conta ou visitante); bolinha em Pedidos e aviso à diretoria; desfechos: entregar de novo (volta para separação), estornar o pedido (estorna antes de registrar o desfecho) ou manter como entregue (com resposta ao comprador);
- **sem sucesso:** "Não deu certo" exige motivo e volta para separação; depois de uma falha, "Trocar para retirada". **A taxa de entrega é paga uma vez por pedido e não é devolvida na troca para retirada** (decisão do responsável em 2026-10-28, que substituiu a escolha caso a caso); nova saída também não cobra de novo. A desistência de todo o pedido em 7 dias continua devolvendo a entrega (CDC art. 49);
- **LGPD:** telefone e nome completo do entregador só no painel; o comprador vê primeiro nome, veículo e placa; fotos como os comprovantes (arquivo confidencial).

2. Comprovante de entrega: cadastro de entregadores, saída para entrega, código, link do entregador, provas, "Não recebi" com ocorrência e avisos.

## DT-076 — Forma de pagamento no checkout e cancelamento pelo comprador

- **Estado:** Aceita
- **Data:** 2026-10-28
- **Aprovador:** responsável do projeto ("ele deveria escolher a forma de pagamento, se for cartão então tem que falar com os membros da diretoria para finalizar a compra, aí fica 72h, se for PIX 15 minutos"; prazo do PIX ajustado para "30 minutos", o mínimo do Mercado Pago; cartão "maquininha ou link da diretoria"; comprador cancela "sim, enquanto não pagou")

### Decisão

- no checkout o comprador escolhe **PIX** ou **Cartão ou dinheiro** (ajuste do responsável: "é cartão ou dinheiro, já que os dois envolvem falar com a diretoria"); fica em `orders.payment_choice` (`CARD` = cartão ou dinheiro);
- **PIX:** o pedido fica reservado por **30 minutos** (`STORE_PIX_RESERVATION_MINUTES`). O QR do intermediário exige pelo menos 30 minutos a partir da geração: se a reserva acaba antes, ela é estendida até a validade do QR, e os dois terminam juntos. Comprovante enviado no prazo segura o pedido até a conferência (como antes);
- **Cartão ou dinheiro:** reserva de **72 horas** (`STORE_RESERVATION_HOURS`); sem PIX nem comprovante na tela, com o botão **"Falar com a diretoria no WhatsApp"** (telefone do time em Configurações, mensagem pronta com o número e o valor do pedido); a diretoria recebe o aviso com nome e telefone, cobra na maquininha, por link ou em dinheiro e registra o pagamento no pedido (métodos "Cartão de débito/crédito" e "Dinheiro" já existem);
- sem pagamento no prazo o pedido é cancelado sozinho e o estoque volta; a conferência passou de 10 para 2 minutos;
- **"Cancelar pedido"** para o comprador (conta ou visitante com número e código), só enquanto aguarda pagamento e sem pagamento em análise; depois de pago vale a desistência em 7 dias (DT-070).

### Consequências

- testes de integração: prazos de PIX e cartão, aviso do cartão, QR que estende a reserva e cancelamento (dono, outra pessoa, visitante e com pagamento em análise); E2E com cartão e cancelamento.

## DT-077 — Carteirinha gratuita da diretoria e benefícios por público

- **Estado:** Aceita
- **Data:** 2026-10-28
- **Aprovador:** responsável do projeto ("seria bom adicionar os membros da diretoria também a essa carteirinha gratuita"; benefícios "os mesmos dos atletas, mas a diretoria decide, podendo editar os benefícios da diretoria, atletas e afiliados")

### Decisão

- tipo novo de carteirinha **Diretoria**, gratuita e automática: uma por pessoa com o papel Diretoria (vigente) e conta ativa, criada na primeira vez que a lista, a visão geral ou "Minhas carteirinhas" é aberta. Vale enquanto a pessoa tiver o papel; sem ele, aparece como "Não faz mais parte da diretoria" (a mesma carteirinha volta a valer se o papel voltar). Suspender, reemitir e cancelar funcionam como nas outras;
- o benefício deixa de ter "atletas / afiliados / ambos" e passa a marcar **Diretoria, Atletas e Afiliados** em qualquer combinação (ao menos um). Os benefícios que já existiam passaram a valer para a diretoria quando valiam para atletas;
- a visão geral da Afiliação mostra os três tipos, com os benefícios de cada um e atalho para configurá-los.

### Consequências

- `member_cards.type` aceita `BOARD` (uma por pessoa, índice único parcial); `partner_benefits` troca `audience` por `for_board`, `for_athletes` e `for_affiliates` (`CHECK` de ao menos um), com migração dos dados;
- testes: regras (estado da diretoria e público do benefício) e integração (emissão, benefício só da diretoria, saída do papel e volta).

## DT-078 — Papéis criados pela administração (CRUD)

- **Estado:** Aceita
- **Data:** 2026-10-28
- **Aprovador:** responsável do projeto ("seria bom o adm criar os papéis (com CRUD) para gerenciar as permissões e os trabalhos de cada um deles, podendo dar acesso a finanças, resposta no WhatsApp, atendimento, cadastro etc.")

### Decisão

- quem tem `permissions.manage` (administrador) cria papéis com nome, descrição e permissões, podendo começar copiando as de outro papel; edita nome, descrição e permissões (com motivo na auditoria); exclui papel sem pessoas (exclusão lógica). O código do papel é gerado do nome e não muda;
- papéis do sistema (Administrador, Diretoria, Atleta, Usuário) continuam fixos: não são renomeados nem excluídos; o Administrador mantém todas as permissões;
- a tela agrupa as permissões por área (Pessoas e acesso; Atletas, equipes e seletivas; Mensalidades e pagamentos; Caixa e finanças; Loja e entregas; Parceiros e carteirinhas; Comunicação; Configurações e arquivos; Painel, relatórios e privacidade), com "marcar a área inteira";
- o papel é dado às pessoas em Usuários, como antes. O sistema continua conferindo a permissão de cada ação, nunca o nome do papel.

### Consequências

- rotas `POST /roles`, `PATCH /roles/:code`, `DELETE /roles/:code`; `GET /permissions` traz a área;
- "resposta no WhatsApp": o sistema não tem caixa de entrada de WhatsApp (DT-048: contato direto pelo aplicativo de quem clica); um papel de atendimento recebe as permissões das telas onde estão os botões de WhatsApp (pedidos, interessados, inscrições, atletas);
- testes: áreas de todas as permissões (unidade) e criar, copiar, renomear, atribuir, impedir exclusão em uso e excluir (integração).

## DT-079 — Cartão de crédito e débito pelo Mercado Pago

- **Estado:** Aceita; implementada em 2026-10-28 (modo de teste verificado; conector real aguarda credenciais)
- **Data:** 2026-10-28
- **Aprovador:** responsável do projeto ("12 (deixar uma configuração para colocar sem juros em algumas parcelas e produtos específicos, depois fica com juros)"; juros "cliente"; recebimento "na hora", podendo mudar)

### Decisão

- pagamento com cartão dentro do site pelo Mercado Pago (formulário do próprio intermediário; os dados do cartão não passam pelo servidor do clube), ao lado do PIX e de "cartão ou dinheiro com a diretoria";
- crédito em até **12 parcelas**; os juros do parcelamento são **pagos pelo cliente** (padrão do intermediário);
- configuração para **"sem juros" até N parcelas em produtos específicos**; acima de N, com juros pagos pelo cliente;
- recebimento **na hora** (taxa maior); a opção de prazo fica nas Configurações para mudar no futuro sem mexer no sistema;
- estorno integrado ao Caixa e aos estornos do pedido, como no PIX automático (DT-071).

### Restrição conhecida

O "sem juros" do Mercado Pago é configurado para a conta inteira no painel dele; por produto, só com "preço diferenciado" (`differential_pricing`), cujos códigos são criados pela equipe comercial do Mercado Pago para a conta. Ver `PEN-067`.

### Como ficou (2026-10-28)

- módulo `card`, com conector trocável (`CARD_PROVIDER`: `off`, `sandbox` ou `mercadopago`; modo de teste proibido em produção). O real usa o **Card Payment Brick** do Mercado Pago no navegador (o cartão vira token lá) e `POST /v1/payments` na API, com chave de idempotência; a CSP libera só os domínios do Mercado Pago (iframes dos campos do cartão, chamadas e imagens das bandeiras);
- nova forma de pagamento **"Cartão pelo site"** no checkout (aparece só com o cartão ligado), com reserva de 30 minutos como o PIX; o PIX fica como alternativa na tela;
- **aprovado:** baixa na hora, no Caixa, como "Cartão de crédito" ou "Cartão de débito" (mesma conta do PIX automático), pela rotina de baixa automática do pedido. **Em análise:** a tela confere a cada 5 s e a API a cada 2 min (e pelo aviso do Mercado Pago, com assinatura conferida). **Recusado:** motivo em português; dá para tentar outro cartão. Débito só à vista. Pago fora do esperado vai para revisão da diretoria (como no PIX);
- **sem juros:** campo "Cartão: sem juros até N" no produto; o pedido usa a **menor regra entre os itens** (produto sem regra deixa o pedido só com juros) — recomendação adotada até a confirmação em `PEN-067`; o código do Mercado Pago para o N é colado em Painel → PIX e cartão (usa o maior código que não passa do limite). No modo de teste, o limite vale sem código;
- **estorno:** todo reembolso do Caixa ligado a um pagamento com cartão vai ao Mercado Pago por uma fila (a cada 2 minutos, fora da transação do Caixa, idempotente pelo id do reembolso). Falha avisa a diretoria e aparece em "Estornos de cartão não enviados", com "Estornei no Mercado Pago";
- guardamos só bandeira, os 4 últimos dígitos, parcelas e situação; nunca o número do cartão;
- **recebimento na hora** é configurado na conta do Mercado Pago (não no sistema); mudar para 14 ou 30 dias é só lá.

## DT-080 — Acabamento visual com a identidade do Fênix

- **Estado:** Aceita; implementada em 2026-10-29 (fonte dos títulos a confirmar em `PEN-068`)
- **Data:** 2026-10-29
- **Aprovador:** responsável do projeto ("deixe o sistema a cara da Fênix… gostei das cores e do design, mas o sistema ainda tem partes que gritam ser um sistema produzido por IA")

### Decisão

Manter paleta, layout e componentes, e trocar os sinais de interface genérica por elementos próprios do clube:

- **tipografia:** Inter no texto (já era a recomendação de `docs/12`, mas não era carregada; o site usava a fonte do sistema) e Barlow Condensed nos títulos, ambas servidas pelo próprio site com `next/font` (sem requisição ao Google no navegador; a CSP `font-src 'self'` continua valendo);
- **grafismo:** faixa diagonal de camisa no lugar dos brilhos radiais vermelhos; sem borda colorida grossa em cartões e avisos;
- **movimento** com tokens próprios (curvas e durações), resposta ao toque em botões, hover só com mouse, entrada de janelas, avisos e menus, e "reduzir movimento" que mantém esmaecimentos;
- **celular:** `viewport-fit=cover` com margens da área segura, `100dvh` no painel, menu lateral do painel com fundo escurecido que fecha ao tocar, sem destaque azul de toque e sem atraso de duplo toque;
- **textos:** cabeçalhos de página dizem para que a tela serve, sem explicar o funcionamento interno; plurais escritos por extenso no lugar de "(s)" e "(a)"; setas e travessões de enfeite trocados por ícones e pontuação comum.

### Consequências

- nenhuma regra de negócio, permissão ou rota mudou; regras que o usuário precisa saber antes de agir continuam nos diálogos de confirmação e nas dicas dos campos;
- o build do site baixa as fontes uma vez (precisa de acesso à internet na hora do `next build`).

## DT-081 — Decisões do plano de experiência e conversão

- **Estado:** Aceita em 2026-10-29; implementação por ondas (`docs/31-PLANO-DE-EXPERIENCIA.md`)
- **Data:** 2026-10-29
- **Aprovador:** responsável do projeto (respostas às decisões D1 a D9 do plano)

### Decisão

- **Animação:** só CSS; sem GSAP e sem rolagem suave (substitui a sugestão da skill de vitrine).
- **Fotos reais** do clube fornecidas pelo responsável, com autorização de imagem (menores com autorização do responsável legal), originais em `referencias/fotos/`; o site usa versões otimizadas cadastradas pelo painel.
- **Paleta mantida** (vermelho, preto e branco). O verde do uniforme não entra na interface.
- **Grafismo:** listras verticais da camisa substituem a faixa diagonal de `DT-080`. **Revisto em 2026-10-30:** a pedido do responsável, o herói da página inicial e os convites "Afiliações abertas" e "Quer jogar com a gente?" voltam ao fundo original, com brilho vermelho suave (anterior à faixa diagonal de `DT-080`), e o mesmo brilho passa a valer em todas as superfícies escuras (`--brand-glow`), no lugar da risca fina vertical. O herói continua com a logo; as fotos do clube (tabela `club_photos`, até 20, enviadas em Configurações › Fotos do clube com `logos.manage`) passam sozinhas na página Sobre.
- **Eventos externos:** novo tipo de evento de outros clubes e federações, com organizador, link oficial, times e placar, preço ou entrada gratuita e cidade livre. Notícias e eventos não ficam limitados ao Acre.
- **Compartilhar** em notícias e eventos e **adicionar à agenda** (arquivo de calendário) nos eventos, sem coleta de dados.
- **Medição própria:** contagem agregada de visitas e leituras, sem dado pessoal, sem cookies de terceiros; regra registrada em `docs/13`.
- **Conta de teste local** com segunda etapa, só para capturas automatizadas; bloqueada fora do ambiente local.
- **Fórum:** selo "Diretoria" nas mensagens de quem tem papel da diretoria.
- **Notícias:** assuntos em lista controlada pela diretoria, galeria de fotos e "mais lidas" (a partir da medição própria).
- **Loja:** "avise-me quando chegar" só para quem tem conta, pela notificação existente; avaliações com estrelas de 1 a 5 e comentário, só de quem comprou e recebeu, uma por produto por pessoa, publicadas depois de aprovação da diretoria e exibidas com o primeiro nome.

### Consequências

- funcionalidades novas entram na Fase 9 (`docs/16-ROADMAP.md`); cada uma tem modelo, API, permissões, auditoria e testes próprios, com `DT` de implementação quando houver escolha técnica;
- a avaliação de produto é diferente das "avaliações de profissionais", que continuam fora de fase;
- abrangência dos eventos externos decidida em 2026-10-29 (`PEN-069`): qualquer lugar, com Rio Branco e o Acre em destaque e filtro "Acre" e "Outros lugares".

### Implementação: avise-me quando chegar (2026-10-30)

- tabela `stock_alerts` (pedido por pessoa e variação, único); rotas `me/stock-alerts`;
- o aviso nasce dentro de `InventoryService.record`, na mesma transação do movimento, só quando o disponível passa de 0 para mais de 0 (`stockCameBack`); o pedido é apagado em seguida, então ninguém é avisado duas vezes e não fica histórico de interesse;
- notificação do tipo `store.stock_back`, na finalidade "Pedidos da loja" (e-mail ligado por padrão);
- apagado na anonimização e incluído na exportação de dados do titular.

### Implementação: eventos externos e agenda (2026-10-30)

- "evento externo" virou a marca `isExternal` no próprio `Event`, e não um valor novo de `EventType`: um jogo da federação continua sendo "Partida oficial" ou "Amistoso", e o tipo segue servindo ao filtro; organizador é obrigatório quando a marca está ligada (também por `CHECK` no banco);
- campos novos em `Event`, valendo para qualquer evento: `organizerName`, `officialUrl` (só `https`), `city` (livre, qualquer lugar), `state` (UF da lista `BRAZIL_STATES` de `@fenix/validation`, vazia fora do Brasil), `isFree` e `ticketPrice` `DECIMAL(10,2)` com `ticketCurrency` (gratuita e preço não convivem; os dois vazios = não informado);
- jogo entre dois times de fora em `ExternalMatch` (1:1, mandante, visitante, competição e sets); o jogo do Fênix continua em `Match`, e os dois não convivem no mesmo evento;
- filtros públicos em `GET /public/events`: `type`, `origin=fenix|external` e `region=acre|outros`; "Acre" é `state = 'AC'`; "outros lugares" é tudo com cidade ou UF fora do Acre; evento sem cidade nem UF aparece só em "todos os lugares";
- eventos externos públicos avisam quem assina "Eventos e jogos", como os do Fênix (`DT-067`);
- "Adicionar à agenda" é um arquivo `.ics` gerado pelo site (`/eventos/[slug]/agenda.ics`, RFC 5545, UTC, 2 horas quando não há término) e "Compartilhar" usa o link do WhatsApp e a área de transferência; nada é registrado sobre quem baixa ou compartilha;
- notícias e eventos publicam dados estruturados (`NewsArticle`, `SportsEvent`) com o `<` escapado para o texto da diretoria não fechar a tag.

### Implementação: assuntos de notícias (2026-10-30)

- tabelas `news_tags` (lista da diretoria, exclusão lógica) e `news_tag_links` (UUID próprio, único por notícia e assunto, apagada junto com a notícia ou o assunto);
- até 5 assuntos por notícia, só ativos; nome único sem diferenciar maiúsculas; renomear mantém o endereço (`slug`) para não quebrar links;
- assunto em uso não é excluído (como as categorias, `COR-022`): a diretoria inativa, e o assunto inativo some das notícias e do filtro público sem apagar a ligação;
- rotas `news-tags` (permissão `news.manage`), `public/news-tags` e filtro `tag` em `public/news`; no site, `/noticias?assunto=slug`.

### Implementação: galeria da notícia (2026-10-30)

- tabela `news_images` com as mesmas regras das fotos do produto (`DT-051`): imagem pública otimizada, ordem, descrição de até 180 caracteres (mostrada como legenda e usada como texto alternativo) e remoção lógica; até 30 fotos por notícia;
- rotas `news/:id/gallery` (envio), `gallery/order`, `gallery/:imageId` (descrever e remover), com `news.manage`; a ordem trava a linha da notícia e recusa lista desatualizada (`IMAGES_CHANGED`);
- no painel, o gerenciador de fotos do produto virou o componente genérico `ImageGalleryManager`, usado pelas duas telas; no site, a galeria abre na mesma janela escura das fotos do produto.

### Implementação: recorte de fotos no painel (2026-10-30)

- dependência nova no site: `react-easy-crop` 5.5.0 (MIT, versão estável e madura), só para a janela de recorte; arrastar, pinça no celular, setas do teclado e formatos (original, 3:2, 16:9, 4:3, 1:1);
- o recorte é feito no próprio navegador (canvas) e enviado como JPEG pelas mesmas rotas de envio; o servidor continua validando tipo, tamanho e otimizando; nada sai do aparelho antes de a pessoa confirmar;
- vale para os três gerenciadores de fotos (produto, galeria da notícia, fotos do clube): enviar uma foto por vez abre o recorte; "Recortar" numa foto já enviada envia a versão cortada, põe no mesmo lugar e remove a anterior (remoção lógica, auditada).

### Implementação: foto do time (2026-10-30)

- coluna `photo_media_file_id` em `teams` (mesmas regras da logo, `DT-064`: imagem pública, validada e otimizada; `SET NULL` se o arquivo sumir); rotas `PUT/DELETE teams/:id/photo` com `teams.manage`, auditadas como `team.photo.updated/removed`;
- o painel abre o recorte já em 3:2, o formato em que a foto aparece no Início e em Times.

### Implementação: mais lidas (2026-10-30)

- `news_daily_views` (notícia, dia civil no fuso do clube, total), somada com `INSERT … ON CONFLICT DO UPDATE` para não perder leitura simultânea; a regra de privacidade está em `docs/13` (medição de leituras);
- `POST /public/news/:slug/view` responde 204 sempre, mesmo para notícia inexistente ou oculta (não revela nada e não conta); limite de 30 por minuto por IP;
- `GET /public/news-most-read` soma os últimos 7 dias, só entre notícias ainda públicas, desempata pela mais recente; a capa mostra o bloco só com 3 ou mais notícias lidas.

### Implementação: selo "Diretoria" no fórum (2026-10-30)

- o selo sai para quem tem o papel de sistema `board` ("Diretoria") ativo e não vencido, consultado na hora de montar a resposta; não é gravado na mensagem, então tirar o papel tira o selo das mensagens antigas também;
- "Administrador" não ganha selo: é papel técnico, não cargo do clube; "Atleta" continua sem selo (D7);
- a lista de tópicos passa a trazer quem respondeu por último e a categoria, o tópico com a mensagem mais recente; respostas = mensagens publicadas menos a que abriu o tópico.


## DT-082 — Imagens no tamanho da tela e auditoria automática de acessibilidade

- **Estado:** Aceita; implementada em 2026-10-30 (Onda 7 do plano `docs/31`)
- **Data:** 2026-10-30
- **Aprovador:** responsável do projeto (início da Onda 7: "desempenho no celular" e "teclado, leitor de tela, zoom de 200% e movimento reduzido")

### Contexto

A medição da Onda 7 no celular (build de produção, rede 4G lenta e CPU 4x mais lenta) mostrou o maior conteúdo da tela (LCP) em 6,9 s no Sobre, 6,1 s em Times e 3,5 s no Início e no produto. Causa: o celular baixava as fotos de 1920 px e as logos dos times (até 241 KB) para mostrá-las com 40 a 360 px, e o carrossel do Sobre baixava todas as fotos de uma vez.

### Decisão

- **imagens públicas pelo otimizador do Next** (`/_next/image`), por meio de `lib/image-url.ts` (`srcSet` com `sizes` nas fotos, 1x/2x nas logos e fotos de perfil); só passam por ele `/api/v1/media/**` e `/brand/**` (`images.localPatterns`); qualquer outro endereço segue intacto;
- **mídia privada não passa:** o otimizador busca sem o token de acesso, e a API responde 404 para arquivo não público; fotos privadas continuam carregadas pelo cliente com login (`Avatar authenticated`);
- **cache de 5 minutos** (`minimumCacheTTL: 300`, igual ao `Cache-Control` da API): uma foto removida ou com autorização de imagem retirada sai do ar no mesmo prazo de antes, sem ficar 4 horas (padrão do Next) numa versão reduzida;
- carrossel do Sobre monta só a foto atual e as vizinhas; a primeira foto de Times e a imagem principal do produto carregam sem esperar a rolagem;
- **dependência de desenvolvimento** `@axe-core/playwright` 4.14.0 (MPL-2.0, mantida pela Deque), usada só nos testes ponta a ponta (`e2e/tests/accessibility.spec.ts`): regras WCAG 2.2 A e AA nas páginas de vitrine, venda e conteúdo, reflow em 320 px, nada rodando sozinho com "reduzir movimento" e foco visível em cada parada do teclado.

### Consequências

- LCP no celular depois: até 2,4 s em todas as páginas medidas (Início 2,2 s, Sobre 1,6 s, Times 2,4 s, produto 1,4 s); peso da página inicial de 1,5 MB para 0,8 MB; estabilidade do layout (CLS) até 0,004;
- o servidor do site passa a redimensionar imagens (usa o `sharp`, já dependência do site); a primeira visita a cada tamanho custa um pouco de CPU, as seguintes saem do cache;
- a imagem Docker do site (`output: standalone`) leva o `sharp` pelo rastreamento do Next; a build da imagem não foi executada nesta etapa.

## DT-083 — Ajustes pedidos depois da Onda 7: agenda e bolinha do sino

- **Estado:** Aceita; implementada em 2026-10-30
- **Data:** 2026-10-30
- **Aprovador:** responsável do projeto ("adicionar à agenda baixa um arquivo, não gostei… google agenda ok, baixar documento na apple ou outlook remova"; "entregue, cancelado e reembolsado são os únicos que não devem ser contados, o restante deveria ser contado")

### Decisão

- **"Adicionar à agenda" (revisa D4 e `DT-081`):** o botão abre o Google Agenda com o evento já preenchido (título, início e fim em UTC, 2 horas sem término informado, local, descrição curta e link do evento), em nova aba; o arquivo `.ics` e a rota `/eventos/[slug]/agenda.ics` foram removidos, sem opção para Apple ou Outlook. Nada é registrado sobre quem toca no botão; a página do Google recebe só os dados públicos do evento;
- **bolinha do sino:** os avisos de pedido entregue, cancelado e reembolsado entram já como lidos (`countsAsUnread: false` em `NotifyInput`, regra `orderStatusCountsAsUnread`): aparecem na lista de notificações e seguem por e-mail e WhatsApp conforme as preferências, mas não acendem a bolinha. Todos os outros avisos de pedido (criado, pago, em separação, pronto para retirada, saiu para entrega, encomenda chegou, respostas a "Não recebi", decisões de devolução) continuam contando.

### Consequências

- quem usa iPhone ou Outlook adiciona pelo Google Agenda no navegador ou à mão;
- notificações antigas não mudam; a regra vale para os avisos criados daqui em diante.

## DT-084 — Celular único e elenco com todos os atletas

- **Estado:** Aceita; implementada em 2026-10-30
- **Data:** 2026-10-30
- **Aprovador:** responsável do projeto ("celular é único"; repetidos: "manter na conta mais antiga"; "se ela não for pública, tem como mostrar ao menos nome, posição e logo da fênix no lugar da foto? se ele deixar público a foto aparece")

### Decisão

- **celular único entre as contas**, como o e-mail: guardado só com dígitos (`normalizeAccountPhone`), recusado no cadastro ("Este celular já possui cadastro. Entre ou recupere a senha."), na edição do perfil e na criação de conta pela diretoria ("Este celular já está em outra conta. Use outro número."), código `PHONE_IN_USE`; índice único `users_phone_key` segura cadastros simultâneos (409). Telefones de atletas, responsáveis e contatos de emergência não mudam;
- **repetidos existentes** (migração `20261030090000_celular_unico`): o número fica com a conta criada primeiro; nas outras o celular é apagado, com registro `user.phone_cleared_duplicate` na auditoria (sem o número; guarda só a conta que ficou com ele). A pessoa pode cadastrar outro número em Minha conta;
- **elenco (revisa DT-044):** todo atleta ativo com vínculo aberto em equipe ativa aparece com nome de exibição e posição, mesmo sem conta ou com perfil privado; a foto só aparece com perfil público escolhido pela própria pessoa, e sem ela o site mostra a logo do Fênix. Menor de 18 (ou sem nascimento) continua só com a autorização do responsável. `visibleOnSite` passa a significar "está no elenco"; os textos de Minha conta e da ficha do atleta explicam a foto à parte.

### Consequências

- quem divide o celular com outra pessoa da família precisa de número próprio para a segunda conta (ou deixar o campo vazio, que segue opcional);
- atletas adultos passam a ter nome e posição públicos sem escolha própria: a Política de Privacidade (`docs/33`, em revisão por outra pessoa) precisa informar isso; registrar na revisão jurídica.

## DT-085 — Mais de uma posição desejada na inscrição

- **Estado:** Aceita; implementada em 2026-10-30
- **Data:** 2026-10-30
- **Aprovador:** responsável do projeto ("a posição desejada pelo atleta pode ser mais de uma (levantador, ponteiro, oposto, etc)")

### Decisão

- "Quero jogar no Fênix" e a inscrição em seletiva aceitam várias posições desejadas, marcadas em caixas (até 6, sem repetir, na ordem marcada); "Ainda não sei" não combina com as outras;
- `interested_people.desired_positions` e `tryout_registrations.desired_positions` viram listas (`VARCHAR(80)[]`); a migração `20261030100000_varias_posicoes` copia a posição que já existia como primeiro item; a API recebe `desiredPositions` (lista) no lugar de `desiredPosition`;
- o painel mostra as posições separadas por vírgula; ao criar o atleta a partir da inscrição, a ficha vem com a primeira posição marcada, porque a ficha do atleta e o elenco guardam uma posição principal (a do vínculo com o time).

### Ampliação: posições na ficha do atleta (2026-10-30)

Aprovada pelo responsável ("posição na ficha do atleta: sim"):

- a ficha do atleta também aceita várias posições (`athletes.positions`, `VARCHAR(80)[]`; migração `20261030110000_posicoes_do_atleta`, que mantém a posição antiga como primeiro item); a API recebe `positions` (lista) no lugar de `position`; ao criar o atleta a partir da inscrição, vêm todas as posições desejadas;
- o mesmo grupo de caixas (`PositionChoices`) serve à inscrição e à ficha; posição já gravada fora da lista padrão (texto antigo) continua aparecendo marcada, para não se perder ao salvar;
- o histórico da ficha compara a lista pelo conteúdo: salvar as mesmas posições não gera registro;
- a posição do vínculo com o time (`team_athletes.position`) continua única: é a função naquele time e, quando preenchida, é a que aparece no elenco; sem ela, o elenco mostra as posições da ficha separadas por vírgula.

### Consequências

- clientes da API que enviavam `desiredPosition` (texto) passam a ter o campo ignorado; o único cliente é o próprio site, já atualizado.


## DT-086 — Testes de ponta a ponta e observabilidade da API

- **Estado:** Aceita; implementada em 2026-10-28 (E2E) e 2026-11-01 (testes e documentação de logs e métricas)
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto (Etapa 9, `docs/30` R-07 e R-10; "quero resolver todas as pendências ao meu alcance")

### Decisão

- **E2E (R-10):** Playwright com o Edge instalado (`E2E_CHANNEL`, padrão `msedge`), sem baixar navegador; dois projetos, celular (390 px) e computador (1280 px); `npm run e2e` compila a API, recria o banco `<banco>_e2e`, aplica migrações e o preparo, e sobe API e site em portas próprias (3433 e 3100), com PIX e cartão em modo de teste, CEP sem internet e limites de requisição desligados. Cada teste falha com erro de JavaScript ou resposta 5xx (`watch`). O log da API, em JSON com registro de acesso, fica em `var/e2e-logs/api.log` (fora do git), para investigar falhas intermitentes;
- **logs (R-07):** `JsonLogger` próprio (implementa o `LoggerService` do Nest), uma linha JSON por evento, em vez de `nestjs-pino` sugerido em `docs/30`: evita duas dependências e mantém o mesmo `Logger` usado no código. `LOG_FORMAT=json|text` (JSON por padrão em produção). Mensagens nunca levam dado pessoal, token ou corpo; pilha de erro só fora de produção;
- **registro de acesso:** middleware com método, modelo da rota, situação, duração e `requestId`; nunca o endereço completo. `ACCESS_LOG=on|off`, ligado por padrão junto com o JSON;
- **métricas:** formato Prometheus em memória por processo, em `GET /api/v1/metrics`, protegido por `METRICS_TOKEN` comparado em tempo constante; sem token configurado, a rota responde 404 (não revela que existe). Erros 500 contados por rota e tipo pelo filtro de erros;
- coletor de erros externo (Sentry ou similar) fica para a escolha de provedor (`PEN-042`, `PEN-045`).

### Consequências

- métricas zeram a cada reinício e, com mais de uma instância, cada uma expõe as suas: o coletor precisa raspar todas;
- testes: unidade de `Metrics`, `JsonLogger` e registro de acesso; rota de métricas com e sem token.

## DT-087 — Classes utilitárias no lugar de estilos inline

- **Estado:** Aceita; implementada em 2026-11-01
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto (Etapa 9, `docs/30` R-09; "quero resolver todas as pendências ao meu alcance")

### Decisão

- os padrões repetidos de `style={{…}}` viram classes pequenas em `apps/web/app/globals.scss` (`m-0`, `p-0`, `gap-2xs|xs|sm|md`, `pt-lg|xl`, `pb-sm|md`, `ml-2xs|xs`, `self-start`, `justify-center`, `items-start`, `flex-12|14|16`, `text-xs|sm`, `fw-normal|semibold`, `pre-wrap`, `pre-line`, `list-none`, `cursor-pointer`, `border-b`). 165 dos 247 estilos inline foram trocados, em 72 telas, só quando **todas** as declarações tinham classe equivalente;
- as classes usam `!important` porque substituem estilo inline, que vence qualquer regra de componente (ex.: `.card h2`); assim a aparência fica idêntica. Fora desse papel, não se cria utilitário com `!important`;
- ficam inline (82) os estilos calculados (`width: size`, `objectFit: fit`, cores de gráfico) e os que aparecem uma única vez; esses saem aos poucos, na tela que for corrigida (`docs/29`).

### Consequências

- tela nova usa as classes em vez de `style={{…}}` com esses valores.

## DT-088 — Conta própria só para maiores de 18 anos

- **Estado:** Aceita; implementada em 2026-11-01 (revê `DT-026`)
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("opção A (conta própria só para maiores de 18)")

### Contexto

O ECA Digital (Lei 15.211/2025, em vigor desde 17/03/2026; Decreto 12.880/2026) alcança serviços com acesso provável de crianças e adolescentes e não aceita autodeclaração como verificação de idade. O cadastro criava conta a partir de 12 anos só com declaração, e o site tem fórum (interação entre usuários). Análise em `docs/35-ANALISE-JURIDICA.md`.

### Decisão

- o cadastro exige declarar 18 anos ou mais ("Declaro ter 18 anos ou mais. Menores de idade participam pelo responsável, junto à diretoria do time."); a auditoria do cadastro registra `minimumAgeDeclared: 18`;
- conta não é vinculada a atleta menor de 18 (`ATHLETE_MINOR`) nem a atleta sem data de nascimento (`ATHLETE_BIRTH_DATE_REQUIRED`), porque o vínculo dá acesso próprio à área do atleta;
- o atleta menor continua cadastrado pela diretoria, com os dados do responsável (`DT-026`); a inscrição em seletiva continua com as regras de menor de 12 anos (feita pelo responsável junto à diretoria);
- sem conta, menor não participa do fórum.

### Consequências

- vínculos de conta com atletas menores feitos antes desta decisão não são desfeitos automaticamente: a diretoria deve revisá-los antes de dados reais (`PEN-010`);
- a declaração continua sendo autodeclaração; a assessoria jurídica deve confirmar se basta para um serviço só de adultos ou se é preciso aferição de idade proporcional.

## DT-089 — Versões dos termos e da política e aceite por versão

- **Estado:** Aceita; implementada em 2026-11-01
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("posso implementar já o registro de qual versão dos termos cada pessoa aceitou? sim")

### Decisão

- tabelas `legal_document_versions` (tipo, versão sequencial, conteúdo, SHA-256, publicação e autor) e `legal_acceptances` (conta, versão, contexto `SIGNUP`, instante; única por conta e versão), com chave UUID; aceite com `onDelete: Restrict` (prova de aceite não some com a conta);
- salvar um texto diferente da última versão em Configurações cria a próxima versão, na mesma transação, com auditoria `legal.version.published`; texto igual (mesmo hash) não cria versão; texto apagado deixa o documento sem versão em vigor. A migração `20261101090000_versoes_dos_termos` transforma os textos existentes na versão 1;
- `GET /public/team` informa `legalVersions` (id, versão e publicação). O cadastro envia `termsVersionId` e `privacyVersionId`; a API recusa com 409 `LEGAL_VERSION_CHANGED` quando não é a versão em vigor, e o site busca a versão nova e pede o aceite de novo;
- `/termos` e `/privacidade` mostram "Versão N, em vigor desde dd/mm/aaaa"; as configurações avisam que salvar cria nova versão;
- versões e aceites não têm rota de alteração nem de exclusão.

### Consequências

- contas criadas antes não têm aceite por versão (só o evento de auditoria);
- falta decidir se uma nova versão exige novo aceite de quem já tem conta (`PEN-071`).

## DT-090 — Pré-vendas em carrossel

- **Estado:** Aceita; implementada em 2026-11-01
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("o card fica alternado com animação de transição [...] a fênix passa de um lado para o outro revelando o outro produto"; "uma remessa por slide, nada muda, mantém a mesma coisa, só muda o texto"; sem pré-venda o cartão "some"; "pausa discreta")

### Decisão

- o destaque da loja mostra **todas** as remessas abertas, uma por vez (a que termina primeiro na frente), no mesmo cartão; com uma só, nada muda; sem nenhuma, o cartão não aparece;
- com mais de uma: troca automática a cada 4 s (era 6 s; reduzida a pedido); setas de voltar e avançar aparecem desfocadas com o mouse sobre o cartão ou com o foco do teclado (no toque, sempre visíveis e discretas); uma bolinha por remessa;
- transição: depois de várias versões com a fênix e com esmaecimento, o responsável pediu o **padrão normal** ("remova esse efeito de transição e coloque um padrão normal"): deslize horizontal de carrossel em 0,5 s (`--ease-in-out`); avançando, a remessa atual sai pela esquerda e a próxima entra pela direita; voltando, o contrário. A fênix e a imagem dela foram removidas. O botão "Ver produtos da pré-venda" fica parado; só o conteúdo da remessa troca. Anima só `transform`;
- **pausa discreta (WCAG 2.2.2):** sem botão visível (revisto em `DT-105`: botão de pausar do tamanho das bolinhas); a troca automática para com o mouse em cima, com o foco do teclado dentro e por 5 s depois de um toque; com "reduzir movimento", não troca sozinha, não mostra a fênix e a remessa só aparece (esmaecimento de 180 ms);
- demonstração ganha uma segunda pré-venda (`agasalhos-2027-demo`) para o carrossel aparecer.

### Consequências

- teste ponta a ponta do carrossel em celular e computador guarda quadros da travessia na pasta do teste em `test-results`.

## DT-091 — Convite "Quer jogar com a gente?" pode ser desligado

- **Estado:** Aceita; implementada em 2026-11-01
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("deveria ser possível desativar, às vezes não queremos ninguém, mas toda vez que uma seletiva estiver aberta ela aparece (mesmo que esteja desativada)")

### Decisão

- `team_settings.join_invite_enabled` (padrão ligado; migração `20261101100000_convite_jogar`), alterado em Configurações → "Convite para jogar", com efeito imediato e auditoria das configurações públicas;
- a página Times mostra o convite quando ele está ligado **ou** quando há seletiva aceitando inscrição (`showJoinInvite`); desligado e sem seletiva, não aparece.

## DT-092 — Conta de atleta menor criada pela diretoria com declaração do responsável

- **Estado:** Aceita; implementada em 2026-11-01 (amplia `DT-088`)
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("permita cadastro de pessoas maiores de idade apenas, mas a diretoria pode cadastrar menores na aplicação (anexando uma declaração dos pais)"; escolheu "só atletas do time")

### Decisão

- o cadastro pelo site continua só para maiores de 18 (`DT-088`); a diretoria cria a conta do atleta menor em **Atletas → ficha → Conta de acesso**, só para atleta Ativo com vínculo aberto em equipe ativa, com a **declaração assinada por um dos responsáveis** (imagem ou PDF até 10 MB, validação de tipo real) — `POST /athletes/:id/minor-account`;
- a declaração vira `AthleteDocument` do tipo `GUARDIAN_ACCOUNT_DECLARATION`, com o arquivo confidencial; a leitura (`GET /athletes/:id/guardian-declaration`) exige `athletes.read` e `files.read.restricted` e fica na auditoria (`athlete.guardian_declaration.read`); a criação registra `athlete.minor_account.created`;
- a conta nasce com os papéis `user` e `athlete`, perfil privado e senha aleatória descartada; o link para definir a senha vai ao e-mail informado;
- **conta de menor** (atleta vinculado menor de 18 ou sem nascimento): não publica, responde nem reage no fórum (`canPost`/`canReply` falsos e recusa 403 na API; denunciar continua possível) e não torna o perfil público; as restrições acabam sozinhas aos 18 anos. `GET /me` informa `minorAccount`;
- modelo de declaração para imprimir em `/imprimir/declaracao-responsavel/:id`, já com nome e nascimento do atleta e linhas para o responsável preencher; **texto provisório, para revisão jurídica** (`PEN-010`).

### Consequências

- vincular conta existente a atleta menor continua recusado (`DT-088`); menores de fora do time não têm conta (pode ser reaberto depois);
- a ficha mostra quando a declaração foi enviada e o botão "Ver declaração".

## DT-093 — Desistência de 7 dias também para itens personalizados

- **Estado:** Substituída por `DT-095` em 2026-11-01 (a diretoria voltou a poder recusar personalizados)
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("aceitar o arrependimento em 7 dias para tudo? sim, mas sob aprovação da diretoria")

### Contexto

O art. 49 do CDC não traz exceção para produto personalizado; decisões estaduais encontradas (TJMS, TJRS) aplicam a desistência também a personalizados comprados pela internet (`docs/35`).

### Decisão

- a desistência em até 7 dias depois de receber vale para todos os itens, inclusive personalizados; o pedido de desistência vai para a diretoria, que confere o prazo e recebe o item de volta antes do estorno integral (fluxo de `DT-070`);
- "sob aprovação da diretoria" é essa conferência: dentro do prazo, a desistência **não pode ser negada** (`WITHDRAWAL_CANNOT_BE_DENIED`, CDC art. 49);
- a ciência no checkout passa a dizer que o item é feito sob medida com os dados informados e que tem desistência e garantia; textos da página do produto, do carrinho, dos direitos do comprador, do pedido e do painel atualizados.

### Consequências

- o clube assume o custo de item personalizado devolvido no prazo.

## DT-094 — Novo aceite quando os termos ou a política mudam

- **Estado:** Aceita; implementada em 2026-11-01 (completa `DT-089`)
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("Quando os termos mudarem, quem já tem conta precisa aceitar a versão nova? sim")

### Decisão

- `GET /me` informa `pendingLegal`: as versões em vigor que a conta ainda não aceitou; conta antiga, sem aceite registrado, também entra;
- ao entrar com versão pendente, o site abre um diálogo que não fecha com Esc, com os links dos documentos (em nova aba), "Li e aceito a versão nova" e as opções "Aceitar e continuar" ou "Sair da conta";
- `POST /me/legal-acceptances` registra o aceite (contexto `UPDATE`, sem duplicar versão já aceita) e a auditoria `user.legal.accepted`; recusa com 409 `LEGAL_VERSION_CHANGED` se a versão enviada não for a que está em vigor;
- as configurações avisam que salvar um texto novo exige o aceite de quem já tem conta.

### Consequências

- o bloqueio é da interface: a API registra e confere a versão aceita, mas não recusa as demais rotas para quem ainda não aceitou;
- publicar o primeiro texto faz todas as contas existentes aceitarem no próximo acesso.

## DT-095 — Diretoria pode recusar a desistência de item personalizado

- **Estado:** Aceita; implementada em 2026-11-01 (substitui `DT-093`)
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("itens personalizados [...] dificulta a revenda, logo o pedido de devolução pode e, se a Fênix quiser, ser negado"; depois da pesquisa, escolheu "Diretoria pode negar")

### Contexto

Pesquisa de 01/11/2026 (`docs/35` §1.3): jurisprudência dividida. Decisões do TJSP e do TJDF negam a desistência de personalizado; outras dos mesmos tribunais, do TJMS e do TJRS a garantem; sem precedente do STJ. O responsável assumiu o risco.

### Decisão

- o cliente pode pedir desistência de item personalizado; a diretoria **aceita ou recusa**, e a recusa exige o motivo, que fica registrado e é enviado ao cliente; sem estorno na recusa;
- a recusa só é possível quando **todos** os itens do pedido de devolução são personalizados (`personalizedOnly`); com item comum, a desistência no prazo continua sem poder ser negada (`WITHDRAWAL_CANNOT_BE_DENIED`, CDC art. 49);
- antes da compra, a página do produto e o carrinho avisam com destaque que a desistência de personalizado pode ser recusada, e o cliente marca que está ciente (obrigatório);
- defeito continua sempre coberto (garantia de 90 dias), inclusive em personalizado.

### Consequências

- risco jurídico de reclamação ou processo, aceito pelo responsável; recomenda-se revisão do advogado antes de dados reais (`PEN-071`).

## DT-096 — Acompanhamento de pedidos de quem compra sem conta

- **Estado:** Aceita; implementada em 2026-11-01
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("Link direto: gostei, mas tem que ser fixo para não mudar"; "enviar informações por WhatsApp também"; "Lembrar no aparelho: ok"; "Código mais fácil: ok"; "Reenviar o código: ok"; "Mais avisos por e-mail e WhatsApp: ok, lembrar o usuário de verificar a caixa de spam"; "Trazer os pedidos para a conta: ok")

### Decisão

- **código fácil:** 8 caracteres de um alfabeto sem os que se confundem (`23456789ABCDEFGHJKMNPQRSTUVWXYZ`, 31 símbolos, cerca de 40 bits), mostrado em dois grupos (`K7QH-3MXP`); a conferência aceita minúsculas, espaços e traço; códigos antigos continuam valendo como foram enviados. A consulta exige também o número do pedido e mantém o limite de tentativas;
- **link fixo:** `/loja/pedido#pedido=<número>&codigo=<código>`; número e código vão depois do `#`, que o navegador não envia ao servidor nem a outros sites. O link é sempre o mesmo para o mesmo pedido: o código fica guardado cifrado (`orders.guest_access_code_encrypted`, AES-256-GCM, migração `20261101110000_codigo_pedido_visitante`) além do hash usado na conferência;
- **lembrar no aparelho:** depois da compra e de cada consulta (com a caixa marcada), o pedido fica guardado neste navegador por 90 dias desde a última consulta, até 10 pedidos; a página lista os pedidos lembrados com "Abrir" e "Esquecer" e avisa para não lembrar em computador compartilhado;
- a tela de "pedido realizado" mostra número, código, "Abrir meu pedido" e "Copiar link", e lembra de olhar a caixa de spam.
- **avisos por e-mail e WhatsApp (etapa 2):** fila própria `guest_order_messages` (migração `20261101120000_avisos_pedido_visitante`), no mesmo modelo da fila de avisos da conta (`DT-048`): a mensagem entra na mesma transação da mudança do pedido e sai em segundo plano, com novas tentativas (1 min, 5 min, 30 min, 2 h), sem repetir o mesmo motivo; cada mensagem leva o link fixo. Motivos: pedido recebido (com número e código), pagamento confirmado, mudança de situação (pronto para retirada, saiu para entrega, entregue, cancelado…), encomenda chegou, saiu para entrega (com o código de entrega), entregue, "Não recebi" respondido, troca ou devolução respondida e remessa pronta para retirada. Quem tem conta continua recebendo pelos avisos da conta; pedido trazido para uma conta depois cancela os avisos da fila;
- **consentimento do WhatsApp:** caixa opcional no checkout de quem não tem conta ("Quero receber os avisos deste pedido também pelo WhatsApp"), registrada no pedido (`guest_whatsapp_opt_in_at`) e na auditoria da criação; a página do pedido liga e desliga (`POST /public/orders/whatsapp`, auditado); desligar cancela os avisos de WhatsApp ainda na fila. O WhatsApp respeita o horário de 8h às 21h e usa o modelo aprovado da Meta;
- a página do pedido mostra para qual e-mail vão os avisos e lembra de olhar a caixa de spam.
- **"Esqueci o código" (etapa 3):** na página de consulta, a pessoa informa o e-mail da compra e `POST /public/orders/resend-access` reenvia, pela fila (e-mail e, com consentimento, WhatsApp), o número, o código e o link fixo dos pedidos sem conta desse e-mail nos últimos 12 meses (até 10). A resposta é sempre a mesma, exista ou não pedido (não revela quem comprou); no máximo um reenvio por pedido por dia; limite de 3 pedidos por minuto; auditoria `order.guest_access.resent`. Pedido antigo, sem o código guardado, recebe um código novo.
- **trazer pedidos para a conta (etapa 4):** o sistema passou a confirmar o e-mail das contas (antes o campo `email_verified_at` existia, mas nada o preenchia): o cadastro envia um link de confirmação (vale 7 dias; `POST /auth/verify-email`), Minha conta mostra o aviso com "Reenviar o link" (`POST /me/email-verification`), e definir a senha pelo link do e-mail também confirma. Ao confirmar, os pedidos sem conta com o mesmo e-mail passam para a conta (`order.linked_to_account` na auditoria); sem confirmação, nada passa, para ninguém criar conta com o e-mail de outra pessoa e ver os pedidos dela. A página de confirmação pede um clique, porque verificadores de link dos provedores abrem a página sozinhos. Também, logado, quem abre um pedido sem conta pelo número e código pode trazê-lo para a conta (`POST /me/orders/claim`); pedido de outra conta não muda. Pedido trazido para a conta deixa de receber os avisos da fila sem conta e passa a usar os da conta.

## DT-097 — Auditoria em português

- **Estado:** Aceita; implementada em 2026-11-01
- **Data:** 2026-11-01
- **Aprovador:** responsável do projeto ("em auditoria, na coluna de ação, traduza para o português essas ações para facilitar o entendimento dos usuários")

### Decisão

- o banco continua gravando o código técnico da ação (`order.created`); a tela mostra o texto em português (`apps/web/lib/audit-labels.ts`, 267 ações), com o código no texto de ajuda (ao passar o mouse), para o suporte;
- a coluna "Entidade" também passou a português (`Order` → Pedido, `User` → Conta…), na lista, no detalhe e no filtro;
- o filtro "Ação começa com", que exigia digitar o código, virou uma lista com as ações em português, em ordem alfabética;
- o histórico da ficha do atleta usa os mesmos textos;
- ação nova sem tradução mostra um texto montado a partir do código ("Pedido: criado") e, se nem isso der, o próprio código; um teste lê o código da API e falha se alguma ação gravada não tiver tradução.

## DT-098 — Fênix animada no início e no login

- **Estado:** Aceita; implementada em 2026-11-02
- **Data:** 2026-11-02
- **Aprovador:** responsável do projeto ("troque a fênix da tela inicial pela animada"; "se a conexão estiver lenta ou o sistema estiver pesado demais para certos dispositivos, troque para a logo sem fundo")

### Decisão

- os vídeos ficam em `apps/web/public/brand/animacoes/` (WebM com transparência, gerados por IA pelo responsável): `tela-inicial/fenix-loop.webm` (loop de 12 s) e `login/fenix-sucesso.webm` (4,5 s, explosão de brasas); as prévias em MP4 com fundo escuro ficam guardadas e não são usadas;
- na tela inicial, o vídeo em loop substitui a logo do destaque; na tela de login, ele fica à direita do formulário, com a mesma altura dele (no celular, pequeno acima do formulário), e brilha mais com o cursor ou o foco no botão Entrar;
- a explosão de brasas depois do login foi implementada e **retirada no mesmo dia a pedido do responsável** ("retire a animação de login com sucesso"): o login leva direto para o sistema, como antes; o responsável apagou depois o vídeo `login/fenix-sucesso.webm`;
- a tela de login passou a usar outro vídeo, enviado pelo responsável: o brasão completo animado (`login/fenix-login-loop.webm`, loop de 12 s, 550×1080), sem margem em volta e por isso sem a ampliação usada no vídeo da tela inicial;
- o vídeo não mostra o botão de vídeo flutuante (picture-in-picture) nem o de transmitir para TV que o navegador põe por cima: no vídeo flutuante dava para pular o loop e ele travava;
- o loop tem um interruptor para pausar no canto superior direito da fênix (`DT-105`);
- a logo parada (sem fundo) fica no lugar quando: o sistema pede movimento reduzido; economia de dados ligada; conexão 3G ou mais lenta; aparelho com até 2 GB de memória ou até 2 núcleos; Safari e qualquer navegador de iPhone/iPad (mostram o WebM com fundo preto); o loop não começa em 4 s; ou o vídeo dá erro (`apps/web/lib/phoenix-motion.ts`);
- a logo parada continua na página, invisível sob o vídeo, e é ela que dá o texto alternativo; os vídeos são decorativos (`aria-hidden`), sem som;
- o service worker não guarda `/brand/animacoes/` (arquivos grandes, servidos em pedaços); fica com o cache do navegador.

## DT-099 — Seletivas abertas em destaque na página Eventos

- **Estado:** Aceita; implementada em 2026-11-09
- **Data:** 2026-11-09
- **Aprovador:** responsável do projeto, a pedido do comprador do site ("seletivas deixa de aparecer e vai para eventos para aparecer assim como os card de Afiliações abertas, e se tiver mais de uma aparecer como o card de pré-venda da loja"; "a seletiva só aparece se tiver ativa e dentro do período estipulado, se o período se encerrar o card deve desaparecer"); escolheu "Só em Eventos"

### Decisão

- "Seletivas" sai do menu do site e o cartão "Seletivas" sai de "Nossos times" no Início; a lista `/seletivas` passa a redirecionar (permanente) para `/eventos#seletivas`. A página de cada seletiva (`/seletivas/<slug>`), com o formulário de inscrição, continua igual, e os links de eventos e de "Minhas inscrições" para ela também;
- o topo da página Eventos mostra as seletivas **aceitando inscrição agora** num cartão escuro, no tom de "Afiliações abertas": etiqueta "Seletiva aberta", nome, equipe, data e local, prazo ("Faltam N dias: inscrições até…" / "Último dia…"), vagas restantes quando há limite e o botão "Inscrever-se";
- com mais de uma, o mesmo carrossel da pré-venda (`DT-090`): a que fecha primeiro na frente, troca a cada 4 s, setas, uma bolinha por seletiva, pausa com mouse, foco ou toque, sem troca automática com "reduzir movimento". O carrossel virou o componente comum `HighlightCarousel`, usado pela pré-venda e pelas seletivas;
- **"ativa e dentro do período"** é a mesma regra das inscrições (RN-ATL-002, `registrationBlock`): situação Aberta, depois do início e antes do fim das inscrições e com vaga. A API decide (`GET /public/tryouts?scope=open`, regra pura `openTryoutsFirst`); lotada também sai, porque não aceita inscrição;
- quando o prazo acaba com a página aberta, o cartão some sozinho (conferência a cada 30 s), e a página recarrega os dados quando as vagas mudam (`LiveRefresh`, tópico `tryouts`);
- o botão "Quero jogar no Fênix" do Início passa a levar para Eventos (revisto em `DT-104`: só com seletiva aberta); o convite "Quer jogar com a gente?" da página Times (`DT-091`) e "Minhas inscrições" levam a `/eventos#seletivas`;
- o mapa do site deixa de listar `/seletivas` e lista só as seletivas abertas.

### Consequências

- testes: regra de ordenação e filtro (`sports-rules.spec.ts`), integração de `scope=open` (aberta aparece; lotada e encerrada não; valor inválido recusado), componente (uma, várias, nenhuma e prazo vencendo com a página aberta) e o carrossel da pré-venda inalterado.

## DT-100 — Cartão pelo site só com conta de e-mail confirmado

- **Estado:** Aceita; implementada em 2026-11-09 (altera `DT-079` para quem compra sem conta)
- **Data:** 2026-11-09
- **Aprovador:** responsável do projeto, sobre a dúvida levantada pelo comprador do site ("e se um usuário não logado comprar no site com um cartão que não é dele? saberemos seu nome […]? questão de identificar quem comprou pelo nome"); escolheu "Cartão só com conta confirmada"

### Contexto

Sem conta, o nome do pedido é o que a pessoa digita. O titular do cartão (nome e CPF) ia só ao Mercado Pago; o clube guardava bandeira e 4 últimos dígitos. Numa compra com cartão de outra pessoa, o dono do cartão contesta e o valor volta para ele (o prejuízo fica com o clube, que já entregou o produto).

### Decisão

- **cartão pelo site exige conta com e-mail confirmado** (`DT-096`): regra pura `cardBuyerBlock`, conferida no checkout (`paymentChoice: ONLINE_CARD`, 422 `CARD_ACCOUNT_REQUIRED` ou `CARD_EMAIL_NOT_VERIFIED`) e no formulário e no pagamento do cartão (403 com os mesmos códigos), inclusive em pedido sem conta feito antes da regra. Conferir a situação de uma cobrança já feita continua livre;
- quem não tem conta paga por **PIX** (o banco de quem paga informa o nome do pagador) ou **com a diretoria** ("Cartão ou dinheiro"). No carrinho, a opção aparece trancada com o caminho: "Entre ou crie uma conta" (visitante) ou "Confirmar meu e-mail" (conta sem confirmação). O pedido antigo sem conta com cartão escolhido mostra o aviso e o PIX;
- **titular do cartão:** guardamos o nome impresso no cartão e o CPF/CNPJ **mascarado** (`***.456.789-**`) que o Mercado Pago devolve (`card_charges.holder_name`, `holder_document_masked`; migração `20261109100000_titular_cartao`). Número do cartão e CPF inteiro continuam fora do sistema;
- só a diretoria vê o titular, na ficha do pedido (`GET /store/orders/:id` → `cardHolder`); quando o nome do cartão é diferente do de quem comprou, o aviso fica amarelo: "confira o documento na retirada ou na entrega". O comprador não recebe esse campo.

### Consequências

- o risco não zera: alguém com conta ainda pode usar cartão de outra pessoa, mas a compra fica ligada a uma conta e a um e-mail confirmados, e a entrega pode ser conferida. O antifraude do Mercado Pago continua valendo;
- testes: regra e máscara (`card-payment.spec.ts`), integração (visitante recusado no checkout e no pedido antigo, conta sem confirmação recusada, titular mascarado só na visão da diretoria) e ponta a ponta (visitante vê o caminho; conta confirmada paga).

## DT-101 — Carteirinha de atleta suspensa por mensalidade atrasada

- **Estado:** Aceita; implementada em 2026-11-09 (altera a regra B de `DT-068`, "atraso de mensalidade não afeta")
- **Data:** 2026-11-09
- **Aprovador:** responsável do projeto, a pedido do comprador do site ("atleta que está com a mensalidade atrasada, cancelar a carteirinha de afiliação automaticamente"); escolheu "Suspende e volta ao pagar" e "Configurável, padrão 10 dias"

### Decisão

- a carteirinha **de atleta** fica com a situação **"Suspensa: mensalidade atrasada"** (`FEE_OVERDUE`) quando a mensalidade mais antiga em aberto (aberta, vencida ou paga em parte) venceu há mais dias que a tolerância; quitada, **volta a valer sozinha**. "Cancelar" do pedido virou suspensão reversível, como escolhido: cancelar exigiria reemitir a cada atraso;
- a situação é **calculada na hora** (regra pura `feeOverdueBeyondTolerance` dentro de `cardState`), não gravada: o pagamento libera no mesmo instante, e a suspensão manual da diretoria (`SUSPENDED`) continua separada e não é desfeita pelo pagamento;
- **tolerância** configurável de 0 a 90 dias, padrão **10** (`team_settings.card_fee_tolerance_days`, com `CHECK`; migração `20261109110000_carteirinha_mensalidade`), em Painel → Afiliação → Carteirinhas → "Mensalidade atrasada" (`GET`/`PUT /cards/fee-rule`; ler com `cards.read`, mudar com `cards.manage`, auditado `cards.fee_rule.updated`). Com 10 dias e vencimento em 10/11, vale até 20/11 e fica suspensa em 21/11;
- **auditoria e aviso:** a rotina `cards.fee.sync` (a cada hora, e logo depois de mudar o prazo) marca a passagem em `member_cards.fee_blocked_at`, registra `cards.fee_blocked` / `cards.fee_released` (sem autor, com o motivo) e avisa o atleta uma vez por mudança ("Carteirinha suspensa por mensalidade atrasada" / "Carteirinha valendo de novo", finalidade Financeiro);
- quem confere sem login vê só "Inválida" (sem o motivo, como em `DT-068` C); a diretoria logada vê "Suspensa: mensalidade atrasada"; o atleta vê o aviso com o atalho "Ver minhas mensalidades". Sem QR e sem impressão enquanto suspensa;
- **não muda:** carteirinha de diretoria (`DT-077`), mesmo de quem também é atleta, e de afiliado comprada na loja; mensalidade cancelada não conta. A visão geral conta as de atleta válidas sem as marcadas pela rotina.

### Consequências

- testes: regra e limites de dia (`cards.spec.ts`), integração (`card-fee-overdue.int-spec.ts`: dentro da tolerância vale, depois suspende sem QR, aviso e auditoria uma vez, pagamento libera na hora com aviso, pagamento parcial não libera, prazo só com `cards.manage` e de 0 a 90).

## DT-102 — Atleta na diretoria e cargo na diretoria

- **Estado:** Aceita; implementada em 2026-11-09
- **Data:** 2026-11-09
- **Aprovador:** responsável do projeto, a pedido do comprador do site ("um atleta também pode ser da diretoria? ter algum cargo? se ele for da diretoria e atleta, então deve pagar mensalidade também"); escolheu "Sim, campo 'cargo'"

### Decisão

- **atleta e diretoria ao mesmo tempo já era possível** (papéis independentes, `DT-022`) e continua: a mensalidade segue o plano do atleta (RF-012) e **nunca depende de papel ou cargo**; não existe isenção por ser da diretoria. Fica garantido por teste de integração (`board-athlete.int-spec.ts`). Isenção, se um dia houver, é desconto manual e motivado (`DT-027`);
- campo **"Cargo na diretoria"** na conta (`users.board_position`, até 80 caracteres; migração `20261109120000_cargo_diretoria`): texto livre com sugestões (Presidente, Vice-presidente, Tesoureiro(a), Secretário(a), Diretor(a) técnico(a), de marketing, de eventos, Conselheiro(a) fiscal);
- só para quem tem o papel Diretoria (422 `NOT_BOARD`); definido por quem atribui papéis (`roles.assign`, o administrador) em Painel → Usuários → "Cargo", com motivo na auditoria (`user.board_position.changed`) — `PUT /users/:id/board-position`; vazio remove; quem perde o papel Diretoria perde o cargo na mesma alteração (auditado junto com os papéis);
- o cargo aparece na **carteirinha da diretoria** (`DT-077`) e nas assinaturas da prestação de contas (`DT-103`); entra na exportação de dados do titular e é apagado na anonimização.

## DT-103 — Prestação de contas em PDF, congelada e conferível

- **Estado:** Aceita; implementada em 2026-11-09
- **Data:** 2026-11-09
- **Aprovador:** responsável do projeto, a pedido do comprador do site ("a fênix é um time sem fins lucrativos, tudo que é arrecadado deve ser usado para o benefício do time […] é necessária uma prestação de contas, um documento que possa ser gerado, guardado, enviado e impresso para que outras pessoas da diretoria e ou externos possam ver (não no site), compartilhado entre a diretoria e seus atletas nos grupos de WhatsApp"); escolheu "Qualquer período, atalhos mês/ano", "Totais + saídas detalhadas" e "Versão congelada em PDF"

### Decisão

- tela **Financeiro → Prestação de contas** (`/admin/caixa/prestacao-de-contas`), fora do site público. Permissões novas: `accountability.read` (ver, baixar, conferir) e `accountability.issue` (prévia e emissão), da área "Caixa e finanças"; a diretoria recebe as duas (papel com tudo menos governança);
- **período livre** (até 2 anos), com atalhos: mês passado, este mês, trimestre passado, ano passado, este ano; regime de caixa (data do lançamento confirmado, fuso do time), como o painel financeiro;
- **conteúdo** (regra pura `buildAccountability`): saldo no início; saldo inicial de conta nova lançado no período (à parte); **entradas só somadas por categoria, sem nome de quem pagou**; **cada saída lançada pela diretoria** (manual, ajuste, repasse a parceiro) numa linha com data, categoria e valor, e a descrição do Caixa (com quem recebeu, inclusive o nome da conta a pagar quitada) **só nas saídas que a diretoria marcar**; estornos e devoluções a compradores e atletas somados por categoria, sem nomes; transferências entre contas fora de entradas e saídas; saldo no fim e saldo por conta (inclusive contas excluídas com histórico). A emissão confere que os números fecham (`consistencyProblems`) e recusa se não fecharem;
- **assinaturas**: as pessoas da diretoria marcadas (padrão: todas), com o cargo (`DT-102`), linhas para assinar; observações da diretoria opcionais; aviso quando há conta sem fechamento de caixa até o fim do período;
- **emitida = congelada**: o retrato (JSON) fica em `accountability_reports` com número `PC-AAAA-NNN` (sequência por ano, sob trava), versão, quem emitiu, e **SHA-256** do JSON canônico; os 12 primeiros caracteres são o **código de conferência** impresso no rodapé. Gatilhos no banco recusam alterar conteúdo, hash, número, período ou apagar (migração `20261109130000_prestacao_de_contas`). Lançamentos feitos depois não mudam o documento emitido;
- **correção** vira nova versão com o mesmo número (`versão 2`), motivo obrigatório (aparece no documento) e a anterior fica guardada como "Substituída" (auditoria `accountability.issued` / `accountability.replaced`); só a versão em vigor pode ser corrigida;
- **PDF** (A4, gerado sempre do retrato, com `pdfkit` 0.20.2 na API): cabeçalho com o nome oficial, período, quem emitiu, resumo, entradas, saídas, contas, observações e assinaturas; rodapé com número, código de conferência e página. "Baixar PDF" e, no celular, **"Compartilhar"** (envia o arquivo direto ao WhatsApp pelo compartilhamento do aparelho). Cada download fica na auditoria (`accountability.downloaded`). O conteúdo guardado é conferido contra o hash antes de gerar o PDF;
- **conferir um documento**: quem tem `accountability.read` digita o código do rodapé e vê se é o original e se é a versão em vigor (`GET /accountability-reports/verify/:code`). Não há conferência pública, porque o documento não vai para o site.

### Consequências

- o nome de quem emitiu, dos que assinam e, quando marcado, de quem recebeu ficam no documento permanente, mesmo se a pessoa pedir anonimização da conta depois: obrigação de prestar contas da associação. Base legal e prazo de guarda a validar (`PEN-073`);
- testes: regra (`accountability.spec.ts`: sem nomes nas entradas, detalhe só marcado, transferência fora, saldo inicial à parte, números que não fecham, hash e código, numeração e período), integração (`accountability.int-spec.ts`: prévia, permissão, idempotência, congelamento depois de novo lançamento, PDF, conferência, banco recusando alterar e apagar, correção com motivo e versão antiga substituída), atalhos de período na tela e ponta a ponta (emitir, baixar e conferir no celular e no computador).

## DT-104 — Pontos a confirmar da prestação de contas, das seletivas e da carteirinha

- **Estado:** Aceita; implementada em 2026-11-09 (resolve `PEN-073` e `PEN-074`; revisa `DT-099`)
- **Data:** 2026-11-09
- **Aprovador:** responsável do projeto, ao responder as pendências; escolheu "Só quando marcado", "A diretoria escolhe", "Botão vai para Times" e "Só quando quitada"

### Decisão

- **prestação de contas** (`DT-103`) fica como está: o nome de quem recebeu aparece só nas saídas que a diretoria marcar, e entradas nunca têm nomes; quem assina é escolhido pela diretoria na emissão, com o cargo. Base legal e prazo de guarda seguem para a assessoria jurídica conferir no estatuto; se o estatuto exigir assinatura de cargos específicos ou aprovação em assembleia, entra como mudança nova;
- **botão "Quero jogar no Fênix" do Início** (regra `joinTeamHref`): com seletiva aceitando inscrição, leva a `/eventos#seletivas`; sem nenhuma, ao convite "Quer jogar com a gente?" da página Times (`/times#quero-jogar`, `DT-091`), que oferece "Deixar meu contato"; com o convite desligado pela diretoria, direto ao formulário `/interesse`. O Início consulta `GET /public/tryouts?scope=open` (cache de 30 s);
- **carteirinha de atleta** (`DT-101`) só volta a valer com a mensalidade quitada e o pagamento confirmado pela diretoria: pagamento parcial e comprovante em análise não liberam;
- seletiva lotada continua saindo do destaque em Eventos, porque não aceita inscrição (`DT-099`).

### Consequências

- testes: regra do destino (`join-team-cta.spec.tsx`) e ponta a ponta do botão do Início (`public.spec.ts`).

## DT-105 — Correções da revisão de interface (seletivas a prestação de contas)

- **Estado:** Aceita; implementada em 2026-11-10 (revisa `DT-090` e `DT-098`)
- **Data:** 2026-11-10
- **Aprovador:** responsável do projeto, depois da revisão de interface de `4f30da0..5212359` ("ok, corrija para mim"); para a fênix animada, escolheu "Botão de pausar"

### Decisão

- **movimento que roda sozinho tem botão de pausar (WCAG 2.2.2):** o carrossel de destaque (pré-vendas e seletivas, `HighlightCarousel`) ganha um botão de pausar junto das bolinhas, do mesmo tamanho delas, como o `PhotoCarousel`; a fênix animada do Início e do Entrar ganha um **interruptor** no canto superior direito, nas cores da fênix (pedido do responsável em 2026-11-10): trilho vermelho com a bolinha à direita = animando; trilho escuro com a bolinha à esquerda = parada, congelada no quadro em que estava. Com o mouse em cima ou o foco do teclado, uma dica diz o que ele faz ("Pausar a animação" / "Continuar a animação"), que some com Esc (WCAG 1.4.13); para o leitor de tela é um `switch` "Animação da fênix", ligado ou desligado. Com "reduzir movimento", nenhum dos dois aparece, porque nada se mexe sozinho;
- **prestação de contas:** "Corrigir" não rola mais a página com animação (a rolagem do JavaScript ignorava "reduzir movimento"); o foco vai para o título "Corrigir…", e, depois de emitir, para o aviso de "emitida";
- **foco depois da ação:** quando o botão que fez a ação some ("Trazer para minha conta", "Reenviar o link"), o foco vai para a mensagem que entra no lugar;
- **botão ativo, conferência ao enviar:** "Emitir" (motivo da correção), "Aceitar e continuar" (termos novos), "Reenviar acesso" e "Criar conta do atleta" deixam de ficar desligados até o formulário estar completo; o navegador aponta o campo que falta ao enviar (`required`, `minLength`). "Emitir" continua bloqueado quando os números não fecham, com o motivo no aviso acima;
- detalhes: "Abrir" e "Esquecer" dos pedidos lembrados dizem de qual pedido são para o leitor de tela; "Copiar link" avisa quando não consegue copiar; valores das entradas por categoria com algarismos de largura igual; token `--color-surface-muted` (`#f3f3f6`, 5,71:1 com o texto secundário) passa a existir; setas do carrossel encolhem ao toque como os outros botões (0,97); o brilho da fênix no login com o cursor só vale em aparelho com mouse.

### Consequências

- testes: botão de pausar do carrossel e da fênix, sem pausar com "reduzir movimento", e os formulários da conta de menor e do aceite dos termos conferindo `required` em vez de botão desligado.

## DT-106 — Avisos lidos pelo leitor de tela e botões de enviar sempre ativos

- **Estado:** Aceita; implementada em 2026-11-10 (completa `DT-105`)
- **Data:** 2026-11-10
- **Aprovador:** responsável do projeto ("resolva os problemas que você indicou"), sobre os dois pontos anteriores às mudanças apontados na revisão de interface

### Decisão

- **anunciador fixo** (`LiveAnnouncer`, no layout raiz): duas regiões escondidas, uma educada (`status`) e uma que interrompe (`alert`), que existem desde o início da página e só trocam o texto. O `Alert` deixa de ter `role` próprio e passa o texto para elas quando aparece ou muda **depois de uma ação da pessoa nesta página** (clicar ou digitar). Erro interrompe; sucesso, informação e atenção esperam. Avisos que já estão na página ao abrir não são lidos sozinhos, como antes, para o leitor de tela não ler a página duas vezes. A mesma mensagem repetida é lida de novo (a região é esvaziada antes);
- **botão de enviar sempre ativo:** os botões que ficavam desligados até o formulário estar completo passam a ficar ativos, e o navegador aponta o campo que falta ao enviar (`required`, `minLength`): código de entrega de 4 números e foto (entregador e painel), comprovantes (pedido e mensalidade), imagens e logos, e-mail para vincular a conta do atleta, conta do fechamento, categoria nova da loja, produto da remessa, plano do atleta, cupom, horário do parceiro e opção do produto. "Ativar WhatsApp" (fora de formulário) explica ao lado da caixa que falta marcá-la. Continuam desligados só os botões de estado, não de preenchimento: enviando, tentativas do código esgotadas, notícia já publicada, limite de etiquetas.

### Consequências

- testes: anunciador (lê a mensagem depois de uma ação, não o aviso que já estava na página; erro na região que interrompe).

## DT-107 — Elenco lotado: fechar os contatos de "Quero jogar no Fênix"

- **Estado:** Aceita; implementada em 2026-11-10 (completa `DT-091`)
- **Data:** 2026-11-10
- **Aprovador:** responsável do projeto ("quer jogar com a gente? às vezes não queremos inscrições por já estarmos lotados, como podemos desativar isso como parte da administração e diretoria"); escolheu "Só o Quero jogar"

### Contexto

O convite de Times só podia ser desligado pelo administrador (`settings.public.manage`, fora do papel Diretoria), e mesmo desligado o formulário `/interesse` continuava recebendo contatos.

### Decisão

- configuração `team_settings.interest_intake_open` (padrão aberto; migração `20261110100000_contatos_quero_jogar`) e permissão nova `registrations.intake.manage`, que a diretoria e o administrador recebem; a caixa "Receber novos contatos em Quero jogar no Fênix" fica em Painel → Interessados (`GET`/`PUT /interested-people/intake`), com auditoria (`interested.intake.closed` / `interested.intake.opened`);
- **fechado:** some o convite "Quer jogar com a gente?" de Times, o botão "Quero jogar no Fênix" do Início e o link do rodapé; `/interesse` avisa que o elenco está completo, com link para Eventos; o servidor recusa contato novo (409 `INTEREST_CLOSED`);
- **seletiva aberta continua aceitando inscrição** (cada uma tem a própria situação e vagas): com uma aberta, o convite de Times e o botão do Início levam às inscrições, sem "Deixar meu contato";
- o liga/desliga do convite em Configurações (`DT-091`, só administrador) continua: ele só esconde o convite de Times; fechar os contatos vale para o site inteiro.

### Consequências

- testes: regra do convite e do botão (`join-team-cta.spec.tsx`) e integração (`interest-intake.int-spec.ts`: só quem tem a permissão fecha, o site público mostra fechado, contato novo recusado, reabrir volta a aceitar).

## DT-108 — Advertência, suspensão e regras do fórum

- **Estado:** Aceita; implementada em 2026-11-10
- **Data:** 2026-11-10
- **Aprovador:** responsável do projeto ("seria bom banir usuário do fórum e enviar aviso de quebra das regras do fórum"); escolheu "Prazo ou até liberar" e "Site + e-mail, com regras"

### Contexto

A moderação só ocultava, fechava ou removia conteúdo (`DT-035`). Não havia como avisar quem quebrou uma regra nem impedir que voltasse a publicar, e as regras de convivência não estavam escritas no site (o fórum apontava para os termos de uso).

### Decisão

- **advertência:** a diretoria (`forum.moderate`) escolhe a regra quebrada e escreve o motivo (10 a 1.000 caracteres); a pessoa continua participando;
- **suspensão:** 7 dias, 30 dias ou até a diretoria liberar. Suspensa, a pessoa **lê o fórum, mas não publica, responde, edita nem reage**; denunciar continua possível. Com prazo, termina sozinha (a conferência é na hora, sem rotina). "Liberar" pede motivo e avisa a pessoa. Com várias em vigor, vale a mais longa. Ninguém adverte a própria conta;
- **aviso:** no site e **sempre por e-mail**, mesmo com o e-mail do fórum desligado (`forum.sanction.*` em `mandatoryEmail`, `channel-rules.ts`): a pessoa precisa saber o que aconteceu com a conta. WhatsApp continua seguindo a escolha dela. O aviso traz a regra, o motivo e o link para as regras;
- **onde agir:** botão "Advertir ou suspender" na denúncia (a denúncia agora mostra quem escreveu) e em cada mensagem do tópico, para quem modera; Painel → Fórum lista as suspensões em vigor e o histórico, com "Liberar";
- **regras do fórum:** página pública `/forum/regras`; texto inicial do sistema até a diretoria escrever o seu em Painel → Fórum (`team_settings.forum_rules`; vazio volta ao inicial). As linhas numeradas ("1. Respeito: …") viram as sugestões de "regra quebrada". O responsável tinha escolhido editar em Configurações; ficou em Painel → Fórum porque Configurações é só do administrador e quem modera é a diretoria;
- **registro:** tabela `forum_sanctions` (migração `20261110110000_forum_advertencias`) com regra, motivo, mensagem de origem, prazo, quem aplicou, quem liberou e por quê; o banco recusa apagar e exige motivo na liberação; auditoria `forum.sanction.warned`, `forum.sanction.suspended`, `forum.sanction.lifted` e `forum.rules.updated`. A pessoa vê as próprias advertências e suspensões na cópia dos dados (sem o nome de quem aplicou); ao anonimizar a conta, o registro continua ligado à conta anonimizada.

### Consequências

- testes: regras puras (`forum-sanctions.spec.ts`: prazo, em vigor, a mais longa, sugestões das regras), e-mail obrigatório (`channel-rules.spec.ts`) e integração (`forum-sanctions.int-spec.ts`: só quem modera aplica; advertência avisa no site e por e-mail sem bloquear; suspensão bloqueia publicar, responder, editar e reagir e deixa ler; liberar com motivo e só uma vez; sem prazo vale até liberar; prazo vencido libera sozinho; banco recusa apagar; regras editáveis e de volta ao inicial);
- o texto inicial das regras precisa da revisão da diretoria (`PEN-075`).

## DT-109 — Freio de tentativas de login por conta

- **Estado:** Aceita; implementada em 2026-11-11
- **Data:** 2026-11-11
- **Aprovador:** responsável do projeto ("implemente todas as correções possíveis", sobre a análise do sistema), com a recomendação da `PEN-053`

### Contexto

O limite de requisições do login é por IP (10 por minuto, `DT-022`, `DT-047`). Um ataque que troca de endereço a cada tentativa conseguia testar senhas de uma mesma conta sem freio. O MFA (`DT-037`) protege administrador e diretoria, mas não as contas comuns.

### Decisão

- **regra** (`auth/domain/login-guard-rules.ts`): até a 4ª falha seguida no mesmo e-mail nada muda; na 5ª, novas tentativas ficam bloqueadas por 1 minuto, e cada falha depois de um bloqueio dobra o tempo (2, 4, 8 minutos) até 15 minutos. A sequência recomeça depois de 24 horas sem falha, no login certo e na redefinição de senha;
- **bloqueado, a senha nem é conferida**: a resposta é 429 `LOGIN_TEMPORARILY_LOCKED`, com quanto esperar e a sugestão de redefinir a senha. Os bloqueios são curtos de propósito, para quem ataca não conseguir deixar a pessoa sem acesso por muito tempo; a redefinição continua disponível e libera na hora;
- **sem revelar quem tem conta**: a contagem é por hash do e-mail normalizado (tabela `login_failure_counters`, migração `20261111100000_freio_login_por_conta`), sem ligação com a conta, e vale igual para e-mail sem cadastro: o bloqueio e a mensagem são os mesmos;
- **aviso ao titular**: na primeira vez que a sequência chega a 5, se a conta existir e estiver ativa, ela recebe um e-mail com o que aconteceu, o link para redefinir a senha e a sugestão de ativar a verificação em duas etapas; auditoria `auth.login.locked`. O e-mail sai fora da resposta do login: esperar pelo envio deixaria só o login de quem tem conta mais lento, e o tempo de resposta revelaria o cadastro. Falha no envio não derruba o login (fica só no log, sem dado pessoal);
- **concorrência e servidores**: cada tentativa é **reservada antes de conferir a senha**, numa transação que trava a linha do e-mail no PostgreSQL (compartilhada entre servidores, como o limite de requisições, `DT-047`). A tentativa reservada já conta como falha, e o login certo zera a sequência logo depois; assim, tentativas feitas ao mesmo tempo esperam umas pelas outras e a 5ª reservada já bloqueia as seguintes. A conta da sequência e do bloqueio fica toda na regra pura (`reserveAttempt`), sem cópia em SQL;
- **minimização (LGPD)**: sem IP nem navegador; a linha é apagada no login certo, na redefinição e pela tarefa `login-guard.cleanup` (de hora em hora), 24 horas depois da última falha sem bloqueio em vigor.

### Consequências

- testes: regra pura (`login-guard-rules.spec.ts`: tempos, janela de 24 horas, reserva da tentativa, mensagem no singular e no plural) e integração (`login-guard.int-spec.ts`: bloqueio na 5ª falha mesmo com a senha certa, dez tentativas ao mesmo tempo com só cinco conferidas, mesma resposta sem cadastro, um aviso por e-mail com auditoria, bloqueio maior na falha seguinte, liberação ao vencer, redefinição de senha libera, e-mail não fica em claro e limpeza das sequências antigas);
- revisão de 2026-11-12 (revisão de código antes do envio): a primeira versão conferia o bloqueio e só contava a falha depois de conferir a senha, em duas instruções separadas; tentativas simultâneas passavam todas pelo limite, e um login certo no meio podia derrubar a contagem com erro. Também esperava o envio do aviso. As três coisas foram corrigidas como descrito acima;
- continua aberta a outra metade da `PEN-053`: o cadastro ainda informa "e-mail já cadastrado", e a resposta neutra depende do envio real de e-mail (`PEN-042`, `PEN-064`).

## DT-110 — Arquivo restrito pela rota genérica exige a permissão do domínio

- **Estado:** Aceita; implementada em 2026-11-11
- **Data:** 2026-11-11
- **Aprovador:** responsável do projeto ("implemente todas as correções possíveis"), com a recomendação da `PEN-054`

### Contexto

`GET /media/:id` abria qualquer arquivo não público para quem tivesse `files.read.restricted`. As rotas dedicadas exigem a permissão do domínio (por exemplo, `partner.documents.read` para documento de parceiro). Como só administrador e diretoria tinham as duas permissões, não havia exposição real, mas um papel personalizado com `files.read.restricted` passaria a abrir documentos confidenciais de parceiros, de atletas e comprovantes.

### Decisão

- regra pura em `media/domain/media-access.ts`: na rota genérica, o arquivo não público abre para quem enviou ou para quem tem `files.read.restricted` **e** a permissão de cada domínio em que ele está em uso: documento de parceiro (`partner.documents.read`), documento de atleta (`athletes.read`), anexo de lançamento do Caixa (`finance.read`), comprovante de pagamento de pedido e prova de entrega (`orders.read`) e comprovante de mensalidade (`fees.read`). Usado em mais de um domínio, exige todas;
- a ligação apagada também conta: documento ou anexo removido (`deletedAt`) continua exigindo a permissão do domínio, porque o arquivo continua sendo o mesmo documento confidencial (revisão de 2026-11-12; a primeira versão deixava de exigir);
- documento de parceiro ou de atleta aberto pela rota genérica fica na auditoria (`media.document.read`, com os documentos ligados ao arquivo), como nas rotas dedicadas (`DT-092`) (revisão de 2026-11-12);
- arquivo sem domínio com rota própria (como a foto de perfil privada) segue a regra anterior;
- sem permissão, a resposta continua 404, para não revelar que o arquivo existe;
- as rotas dedicadas (`allowOwner`) não mudam: continuam fazendo a própria checagem e auditoria.

### Consequências

- a consulta das ligações (uma só, com as relações do arquivo) só acontece quando a rota genérica serve um arquivo não público a quem o enviou ou tem `files.read.restricted`;
- testes: regra pura (`media-access.spec.ts`: cada domínio e sua permissão, mais de um domínio, nunca sem `files.read.restricted`) e integração (`media-access.int-spec.ts`: papel só com `files.read.restricted` ou só com `partner.documents.read` recebe 404; com as duas abre, e cada leitura liberada vai para a auditoria; diretoria continua abrindo; documento apagado continua exigindo a permissão do domínio).

## DT-111 — Desconto de venda de parceiro estornada depois do repasse

- **Estado:** Aceita; implementada em 2026-11-11
- **Data:** 2026-11-11
- **Aprovador:** responsável do projeto ("implemente todas as correções possíveis"), com a recomendação da `PEN-052`

### Contexto

Pedido com item já repassado (repasse pago) pode ser estornado ou cancelado depois; a trava `IN_PARTNER_SETTLEMENT` só vale para repasse em aberto. O valor pago ao parceiro precisava ser recuperado com um ajuste negativo digitado à mão no próximo repasse, sem ligação com a venda: nada impedia esquecer a venda ou descontá-la duas vezes.

### Decisão

- **sugestão:** `GET /partners/:id/settlements/recoverable` lista os itens de repasse **pago** cujo pedido está `CANCELLED` ou `REFUNDED` e que ainda não foram descontados num repasse que não foi cancelado. No formulário "Novo repasse" (Painel → Repasses), elas aparecem marcadas; a diretoria pode desmarcar a que vai combinar de outro jeito, e a desmarcada continua sugerida no próximo;
- **desconto:** `recoverItemIds` no `POST /partners/:id/settlements`. Sob a trava do parceiro, o servidor confere de novo cada item (do mesmo parceiro, repasse pago, pedido estornado, ainda não descontado) e recusa com 409 `RECOVERY_UNAVAILABLE` se algum não servir mais. O valor descontado é o líquido pago ao parceiro pela venda (`netAmount` do item);
- **valores:** o ajuste do repasse passa a ser o ajuste manual menos o total recuperado, e o motivo junta o da diretoria com o escrito pelo sistema ("Desconto de N vendas estornadas depois do repasse (R$ …)"). Se o desconto deixar o repasse negativo, ele é recusado (`NEGATIVE_SETTLEMENT`) com a orientação de desmarcar alguma venda, que fica para o próximo;
- **registro:** tabela `partner_settlement_recoveries` (migração `20261111110000_recuperacao_repasse_estornado`), ligando o repasse que desconta ao item do repasse anterior; gatilho no banco recusa alterar ou apagar. Repasse cancelado não apaga o registro: a venda só volta a ser sugerida. A auditoria `settlement.created` traz a quantidade e o total recuperado; o detalhe do repasse lista as vendas descontadas;
- **fora desta decisão:** devolução parcial (a `ReturnRequest` é por pedido e não diz qual item voltou) continua como ajuste manual; o prazo e a forma de devolução quando o parceiro não tem novo repasse continuam combinados com ele (`PEN-052`).

### Consequências

- testes: regra pura (`partner-rules.spec.ts`: pedido recuperável, ajuste combinado e motivo), tela (`settlement-recoveries.spec.tsx`: lista marcada, desmarcar e marcar) e integração (`settlement-recovery.int-spec.ts`: venda estornada vira sugestão, é descontada uma vez, volta ao cancelar o repasse, ajuste manual somado, desconto repetido recusado, banco recusa apagar, desconto maior que o repasse recusado e mantido para o próximo, venda de outro parceiro recusada, só `settlements.manage` vê).

## DT-112 — Índices para chaves estrangeiras usadas em consultas

- **Estado:** Aceita; implementada em 2026-11-11
- **Data:** 2026-11-11
- **Aprovador:** responsável do projeto ("implemente todas as correções possíveis"), sobre a análise do sistema

### Contexto

A análise de 2026-11-11 encontrou 66 chaves estrangeiras sem índice próprio (nem como primeiro campo de um índice composto). A maioria é de autoria (`createdById`, `approvedById`…), lida só junto com o registro, e de usuários que nunca são apagados fisicamente: índice ali só custaria espaço e escrita.

### Decisão

Indexar só as que aparecem como filtro de consulta no código:

- `order_items(product_id)`: vendas por produto e avaliação de compra;
- `news(category_id)`: filtro público de notícias por assunto;
- `financial_transactions(cash_closing_id)`: lançamentos de um fechamento de caixa;
- `product_reviews(user_id)` e `forum_reactions(user_id)`: cópia dos dados e anonimização por pessoa (os índices únicos existentes começam por produto e por mensagem).

As demais continuam sem índice; novas entram quando uma consulta passar a filtrar por elas (`docs/27`, revisão de índices).

### Consequências

- migração `20261111120000_indices_chaves_estrangeiras`, só com `CREATE INDEX` (reversível sem perda de dado); no volume de um clube, o efeito é pequeno e cresce com o histórico.

## DT-113 — Nomes dos módulos de cartão e de carteirinha

- **Estado:** Aceita; implementada em 2026-11-11
- **Data:** 2026-11-11
- **Aprovador:** responsável do projeto ("implemente todas as correções possíveis"), sobre a análise do sistema

### Contexto

A API tinha dois módulos com nomes quase iguais e assuntos diferentes: `modules/card` (pagamento com cartão de crédito e débito, `DT-079`) e `modules/cards` (carteirinha digital de atleta e afiliado, `DT-068`). A diferença de uma letra levava a erro de leitura e de import.

### Decisão

- `modules/card` → `modules/card-payment`, com a classe `CardPaymentModule`;
- `modules/cards` → `modules/member-cards`, com a classe `MemberCardsModule`;
- só a pasta e a classe do módulo mudam; arquivos internos, serviços, rotas HTTP (como `/api/v1/cards`, `/api/v1/me/cards` e as de pagamento com cartão), permissões e tabelas continuam como estão. As decisões antigas citam os nomes da época.

### Consequências

- renomeação feita com `git mv` (o histórico dos arquivos é preservado); sem mudança de comportamento, coberta pelos testes existentes (`card.int-spec.ts`, `member-cards.int-spec.ts`, `card-fee-overdue.int-spec.ts`).

## DT-114 — Divisão dos serviços grandes da API

- **Estado:** Aceita; implementada em 2026-11-12
- **Data:** 2026-11-11
- **Aprovador:** responsável do projeto ("PEN-077, dividir os serviços grandes - faça isso pfv")

### Contexto

Quatro serviços tinham mais de 1.300 linhas e juntavam assuntos diferentes (`PEN-077`). O maior, `store/application/orders.service.ts` (2.309), reunia checkout, pagamento, mudança de situação, pedido sem conta e a montagem da visão do pedido.

### Decisão

- cada serviço grande vira serviços por assunto, mais um **leitor** com o que todos usam (visão, carregar o registro) e as declarações de tipo;
- a classe original fica como **fachada**, com os mesmos métodos públicos e os mesmos tipos (`Parameters<…>`/`ReturnType<…>` do serviço do assunto). Controllers e outros módulos não mudam, e os tipos continuam exportados pelo arquivo original;
- **só reorganização**: os métodos foram movidos inteiros, sem mudança de regra. Um script confere que o corpo de cada método original aparece idêntico em algum dos arquivos novos, tirando a troca de `this.x(` por `this.<serviço>.x(` e o `private` que sai dos métodos chamados entre serviços;
- não há dependência circular entre os serviços novos.

Pedidos (`store/application`):

| Arquivo | Assunto |
|---|---|
| `order-view.ts` (`OrderReader`) | tipos, visão do pedido, carregar, listas, total vendido |
| `order-checkout.service.ts` | checkout, limites por comprador, capacidade da remessa, endereço |
| `order-payments.service.ts` | PIX automático, pagamento da diretoria, comprovante, confirmação |
| `order-status.service.ts` | mudança de situação, cancelamentos, pronto e retirado, reserva vencida (tarefa automática) |
| `guest-order-access.service.ts` | pedido sem conta: consulta, trazer para a conta, reenvio, WhatsApp |
| `orders.service.ts` | fachada `OrdersService` |

Mensalidades (`finance/application`):

| Arquivo | Assunto |
|---|---|
| `fee-view.ts` (`FeeReader`) | tipos, visão da cobrança, listas, cobranças do atleta, resumo em aberto, recálculo da situação |
| `fee-plans.service.ts` | planos, vínculo do atleta (um e em lote), fim do plano |
| `fee-charges.service.ts` | geração do mês, desconto ou isenção, vencimento, cancelamento |
| `fee-payments.service.ts` | PIX automático, pagamento da diretoria, comprovante, confirmação, estorno |
| `fees.service.ts` | fachada `FeesService` |

Catálogo (`store/application`):

| Arquivo | Assunto |
|---|---|
| `catalog-view.ts` (`CatalogReader`) | tipos, ficha do produto, vitrine, lista e ficha da diretoria, categorias, endereço (slug) único |
| `catalog-categories.service.ts` | criar, editar e apagar categoria |
| `product-fields.service.ts` | campos de personalização |
| `products.service.ts` | produto, afiliação como produto, situação, variações, comissão por produto |
| `product-images.service.ts` | fotos: envio, ordem, texto alternativo, remoção |
| `catalog.service.ts` | fachada `CatalogService` |

Carteirinhas (`member-cards/application`):

| Arquivo | Assunto |
|---|---|
| `member-card-view.ts` (`MemberCardReader`) | tipos, visual, regra da mensalidade, situação, foto, visão, "Minhas carteirinhas", criação das de atleta e diretoria |
| `member-card-validation.service.ts` | QR ao vivo e impresso, validação pública e da diretoria, registro e limpeza das conferências |
| `affiliation-cards.service.ts` | afiliação: ativa no pagamento, cancela no estorno, avisos de validade e divulgação |
| `member-card-admin.service.ts` | painel: visual, regra da mensalidade atrasada, suspensão automática, visão geral, lista, ficha, mudança de situação e tarefas automáticas |
| `cards.service.ts` | fachada `CardsService` |

A chave do QR e o endereço do site, calculados da configuração no construtor original, ficam só no serviço de validação, o único que os usa.

**Testes de integração:** com mais arquivos, as 50+ suítes rodando num único processo (`--runInBand`) passaram a estourar o limite de memória do Node perto do fim (a memória se acumulava de uma suíte para outra). O `test:integration` passa a usar um único processo auxiliar (`--maxWorkers=1`, ainda uma suíte por vez) que o Jest troca ao passar de 1,5 GB (`workerIdleMemoryLimit` em `jest.integration.config.cjs`). A execução ficou mais rápida (cerca de 340 s, antes cerca de 400 s).

### Consequências

- o maior arquivo de pedidos passa de 2.309 para 710 linhas, o de mensalidades, de 1.486 para 551, o de catálogo, de 1.394 para 526, e o de carteirinhas, de 1.492 para 480; nenhum arquivo dos quatro módulos passa de 710 linhas; o comportamento é coberto pelos testes existentes (`npm run check`, `npm run test:integration` e `npm run e2e` verdes a cada divisão).

## DT-115 — Node.js 24 no CI e no campo `engines`

- **Estado:** Aceita; implementada em 2026-11-12
- **Data:** 2026-11-12
- **Aprovador:** responsável do projeto (enviou o log do CI com falha para correção)

### Contexto

Desde o NestJS 12 (`DT-055`), os pacotes do Nest são só ESM e a API em CommonJS os carrega com `require`, o que o Jest só consegue a partir do Node 24.9. A imagem Docker já usava o Node 24.22.0, mas o CI continuou instalando o 22.13.0 e o `engines` aceitava `>=22.13.0`. No CI, 12 suítes de testes unitários da API falhavam ao carregar o `@nestjs/common` ("Jest's require(ESM) requires Node v24.9+"), em todo push e pull request desde a `DT-055`; o push na `dev`, ligado em 2026-11-11, só deixou isso visível.

### Decisão

- o CI instala o Node 24.22.0, a mesma versão da imagem Docker;
- `engines.node` passa a `>=24.9.0`, o mínimo com que os testes da API rodam;
- `docs/COMO-EXECUTAR.md` pede o Node 24 (24.9 ou mais novo), em vez de "22 ou 24".

### Consequências

- quem ainda usa Node 22 localmente vê o aviso do `npm` sobre `engines` e precisa atualizar para rodar os testes da API;
- nenhuma mudança de código; o ambiente local (Node 24.22.0) já era o verificado.

## DT-116 — Tempo real por assunto, avisado pelo banco

- **Estado:** Aceita; implementada em 2026-11-12 (5 ondas)
- **Data:** 2026-11-12
- **Aprovador:** responsável do projeto ("Aprovado, seguindo as quatro recomendações apresentadas e a sequência de execução das ondas 1 a 5", 2026-11-12)
- **Substitui em parte:** `DT-049` (o aviso `changed` genérico, só para a diretoria) e `DT-051` (o fluxo público por assunto)

### Contexto

O responsável pediu o sistema inteiro em tempo real, para todos os perfis, como em lojas e carteiras digitais: ação, pagamento, pedido e mudança de situação aparecem sozinhos para quem precisa ver, sem recarregar a página. Também pediu:

- pagamentos confirmados pelo backend (webhook ou consulta oficial do intermediário), com a atualização chegando a todas as telas e perfis pertinentes;
- uma alteração refletida em todas as áreas ligadas a ela: o pagamento confirmado atualiza o pedido ou a mensalidade, o Caixa, os indicadores e a área da pessoa, respeitando as permissões;
- ressincronização depois de perder a conexão, sem depender só dos eventos recebidos;
- só os componentes afetados se atualizam, preservando filtros, página, navegação e formulários em andamento;
- processamento idempotente, sem pagamento, notificação ou mudança de situação em dobro.

Antes, só quem tinha `dashboard.read` recebia o aviso `changed`, e qualquer escrita HTTP recarregava todas as telas abertas dessa pessoa. Mudanças feitas por webhook ou por tarefa automática não avisavam ninguém. Papéis personalizados, atletas, usuários e visitantes não viam nada ao vivo, fora as notificações e as páginas da loja e das seletivas.

### Decisão

- **o aviso sai do banco:** um gatilho (`AFTER INSERT OR UPDATE OR DELETE … FOR EACH ROW`) em 88 tabelas chama `pg_notify('fenix_changes', '<assunto>')` (migração `20261112100000_tempo_real_por_assunto`). Assim avisa toda mudança, venha de uma tela, de um webhook de pagamento, de uma tarefa automática ou de um script. O `NOTIFY` só é entregue no commit, e avisos iguais na mesma transação viram um só. Ficam de fora as tabelas de sessão, carrinho, contadores, filas e visualizações. Na tabela `users`, mudanças só de último acesso e passo do MFA não avisam;
- **o aviso diz o assunto, nunca dados:** 26 assuntos (`orders`, `payments`, `fees`, `finance`, `store`, `forum`…), definidos em `@fenix/validation` (`realtime-topics.ts`) e usados pela API e pelo site;
- **quem recebe é decidido na API** (`modules/realtime/domain/topic-access.ts`):
  - assunto do painel vai para quem tem uma permissão de ler ou de agir naquela área;
  - assunto público (loja, notícias, agenda, fórum, parceiros, times, configurações públicas) vai para todos, inclusive visitantes sem login.

  Cada conexão guarda os assuntos que a pessoa pode receber. O teste de integração percorre todas as rotas `GET` do painel e confere que a permissão de cada uma recebe pelo menos um assunto da tela;
- **um aviso por pessoa a cada 150 ms:** cada servidor junta as mudanças que chegam em sequência e manda a cada conexão um único `changed` com os assuntos que ela pode ver;
- **cada tela recarrega só o que mostra:** `topicsOfPath` liga o caminho consultado na API aos assuntos que a tela mostra. Um pagamento (`payments`) atualiza pedido, mensalidade, Caixa, painel e área da pessoa, porque todos dependem desse assunto. A recarga usa o cache de consultas (`DT-052`): troca só os dados, mantendo filtros, página e rolagem, e espera a pessoa sair do campo que está editando;
- **uma conexão por navegador:** a aba que segura a trava `navigator.locks` (`fenix-tempo-real:<pessoa>` ou `:publico`) abre o fluxo e repassa os eventos às outras por `BroadcastChannel`. Quando ela fecha, outra assume e pede ressincronização. Sem esses recursos no navegador, cada aba abre a sua, como antes. Com sessão, o fluxo da pessoa (lido com `fetch`, token no cabeçalho) já traz os assuntos públicos; sem sessão, o fluxo público usa o `EventSource` do navegador, ligado só enquanto uma página ao vivo estiver aberta;
- **ressincronização:** depois de qualquer queda ou renovação da conexão, ao assumir a conexão de outra aba e ao voltar a uma aba escondida por mais de 30 s, as telas abertas buscam tudo de novo. Também reconecta na hora ao voltar a internet, e derruba a conexão que fica 60 s sem sinal de vida (o servidor manda um a cada 25 s);
- **aviso na tela:** "Sem atualização automática. Reconectando…" só depois de 4 s sem conexão;
- **sai o aviso por aba de origem** (`X-Client-Id`): o banco não sabe de que aba veio a mudança, e a aba que mudou recebe o aviso como as outras;
- **páginas públicas em cache** continuam com `catalog`, enviado depois de o cache do site ser descartado (`DT-051`), agora dizendo o assunto. `GET /public/live` aceita o antigo `?topics=` e o ignora.

### Ondas

1. **fundação** (esta): gatilhos, assuntos, quem recebe, recarga só do que mudou, conexão dividida entre as abas, ressincronização e aviso de reconexão;
2. **painel para toda a equipe** (implementada): papéis personalizados recebem as áreas das próprias permissões, inclusive as de agir (o teste das rotas achou `cash.reconcile` e `fees.plans.manage` sem aviso); tarefa automática avisa (teste com o fechamento de remessa pelo prazo); formulários de edição preenchidos com dados ao vivo (`useEditableCopy`) acompanham a versão nova só sem edição pendente; com edição pendente, mantêm o que foi digitado e avisam "Estes dados foram alterados em outro lugar…", com a opção de descartar. O entregador usa o link da entrega, sem login, e fica com a onda 3;
3. **área da pessoa e pagamentos** (implementada; migração `20261112110000_tempo_real_para_o_dono`):
   - **aviso ao dono:** gatilhos em 22 tabelas avisam também `<assunto>:<id>`, em que o id é a pessoa dona do registro (pedido, pagamento, mensalidade, carteirinha do titular e de quem comprou, inscrição em seletiva, agendamento, solicitação LGPD, perfil e papéis) e, nos pedidos, o próprio pedido. A pessoa recebe os assuntos dos próprios registros mesmo sem permissão do painel, e só eles. A função `fenix_owners_of` acha o dono pelo atleta, pela mensalidade ou pelo pedido;
   - **pedido sem conta e entregador:** a consulta do pedido (número e código) e o link da entrega devolvem `liveKey` = `<id do pedido>.<HMAC-SHA256 de 16 bytes>`, com chave derivada da chave de dados (HKDF, rótulo `realtime-watch-v1`). `GET /public/live?watch=<chaves>` (até 5) acompanha esses pedidos. Chave inválida é ignorada sem erro, e o aviso continua sem dados. A tela abre uma conexão própria só enquanto está aberta, e o link do entregador deixa de trazer a chave depois da entrega;
   - **pagamento confirmado pelo backend:** PIX e cartão já eram confirmados só pelo intermediário (webhook com assinatura conferida, consulta oficial e tarefa a cada 2 min), nunca pelo navegador. Agora a baixa avisa, no mesmo commit, o pedido ou a mensalidade, o Caixa, o painel e a área da pessoa. A tela de PIX e a de cartão conferem na hora em que o aviso chega, e mantêm a conferência a cada 5 s;
   - **idempotência conferida:** aviso repetido do intermediário é descartado pela chave única do evento; a baixa trava a cobrança e só acontece se ela ainda estiver pendente; as notificações têm chave de deduplicação; avisos de tempo real repetidos na mesma transação viram um só. Teste novo: três conferências simultâneas da mesma cobrança geram uma baixa, um lançamento no Caixa e nenhuma notificação a mais;
4. **site público e comunidade** (implementada):
   - **cache do site:** a mudança pública avisada pelo banco, venha de onde vier (tela, tarefa automática, webhook), descarta o cache do site e só então manda `catalog` com o assunto. Antes, só as escritas pela API descartavam o cache. As páginas em cache são as dos assuntos públicos, menos o fórum: as telas do fórum buscam direto na API, e cada reação descartaria o cache inteiro. Com vários servidores, cada um descarta o cache uma vez por mudança (o pedido ao site é idempotente);
   - **páginas ao vivo:** início, notícias (lista e leitura), agenda e evento, times, parceiros, benefícios e afiliação, além das que já eram ao vivo (loja, produto, carrinho, seletivas). A página busca os dados de novo mantendo a rolagem e os campos;
   - **"Há novidades":** nas páginas de leitura (notícia, lista de notícias, tópicos e conversa do fórum), o conteúdo novo não entra sozinho. Aparece "Há novidades nesta página. Atualizar", e a pessoa decide. Para não avisar a própria resposta, a tela confere em segundo plano e só avisa se o conteúdo for de fato diferente. Depois de uma queda da conexão, a tela busca de novo mesmo assim (`useResource(…, { live: 'notify' })`);
   - **visitantes:** até 30 conexões públicas por IP em cada servidor (antes, 6), porque redes de celular põem muitos visitantes atrás do mesmo IP. O aviso "Reconectando…" aparece só com sessão: para o visitante, a página continua funcionando, só sem se atualizar sozinha;
5. **prova final** (implementada):
   - **E2E** (`e2e/tests/realtime.spec.ts`, celular e computador): a mudança é gravada direto no banco, como numa tarefa ou num webhook, e a tela aberta mostra o novo sem recarregar (uma marca na janela prova que a página não foi recarregada). Cenários: visitante vendo o produto mudar; equipe vendo o cadastro novo no Caixa em duas abas, com a segunda aba sem conexão própria e assumindo quando a primeira fecha; fórum mostrando "Há novidades" sem trocar a lista até a pessoa pedir;
   - **carga:** 300 conexões reais de 12 endereços recebem a mesma mudança em cerca de 200 ms (p95 203 ms), ver `docs/14-TESTES.md`;
   - **depois da revisão de interface:** o "Há novidades" fica abaixo do cabeçalho também em celular com entalhe (a área segura soma com a altura do cabeçalho); o "Reconectando…" fica acima da barra de salvar fixa dos formulários; descartar as próprias edições no aviso de edição pode ser desfeito; a tela de repasses diz que está carregando as vendas a descontar enquanto o botão espera;
   - **várias instâncias do site e medidas (PEN-078):** `SITE_REVALIDATE_URLS` lista o endereço interno de cada instância, e a API descarta o cache de todas ao mesmo tempo. Medido localmente: de 10 a 13 KiB do heap da API por conexão, e cerca de 0,5 ms a mais por gravação com os gatilhos (ver `docs/14-TESTES.md`);
   - **partidas e resultados:** ficam nos eventos (`matches` e `external_matches` avisam `events` e `teams`), e início, agenda e evento já se atualizam com eles;
   - **ajustes achados na prova:** sem sessão, as telas que buscam direto na API (fórum, horários de parceiros) não ligavam o fluxo público; agora a consulta de assunto público o liga enquanto a tela está aberta (`showsPublicTopic`). O fluxo público só abre depois de a conferência do login terminar sem sessão, para não abrir e trocar logo pelo da pessoa;

### Consequências

- toda transação que escreve numa das tabelas faz `NOTIFY`, e o PostgreSQL ordena os commits que avisam. Para o volume do clube isso não pesa; se pesar, o gatilho pode passar a ser por comando (`FOR EACH STATEMENT`);
- tabela nova que aparece em tela precisa de gatilho na migração dela, ou a tela não se atualiza sozinha;
- a aba que fez a mudança também busca de novo (antes não buscava): uma consulta a mais, em troca de atualizar as outras partes da tela ligadas à mudança;
- sem a conexão de escuta (`REALTIME=off` ou banco indisponível), os avisos do banco não chegam até ela voltar; a ressincronização na reconexão cobre o intervalo.
- conexões longas deixaram visível uma corrida antiga: a API fechava em 5 s (padrão do Node) a conexão ociosa que o proxy reaproveita por mais tempo (Nginx, 60 s), e o pedido que saía nela voltava 500/502. A API passa a esperar 65 s (`keepAliveTimeout`, com `headersTimeout` 1 s maior).
- **junção com o trabalho de Ao vivo e imagem (2026-12-07):** ao juntar a `dev` local (DT-117 a DT-121) com esta decisão, entram dois assuntos (28 no total): `live` (transmissão ao vivo), público e na lista `PUBLIC_TOPICS` da API, que descarta o cache da página "Ao vivo"; e `drive` (Google Drive do clube), só para quem tem `drive.save` ou `drive.connect`. A migração `20261207100000_tempo_real_ao_vivo_e_imagem` põe gatilhos em `live_streams` (`live`) e em `image_authorizations` (`athletes`, também para o dono); a `20261207110000_tempo_real_google_drive`, em `google_drive_connections` e `google_drive_uploads` (`drive`). O teste de integração que confere que toda tela do painel recebe um assunto cobre as telas novas.

## DT-117 — Transmissão ao vivo de jogos pelo YouTube

- **Estado:** Aceita; implementada em 2026-12-03
- **Data:** 2026-12-03
- **Numeração:** registrada no início como DT-109; renumerada em 2026-12-07, ao juntar este trabalho com a `origin/dev`, que já usava DT-109 a DT-116 para outras decisões. As pendências deste grupo também mudaram: PEN-076 a PEN-080 passaram a PEN-079 a PEN-083. Os comentários das migrations `20261203100000_ao_vivo_e_google_drive` e `20261204100000_autorizacao_de_imagem_e_documentos_no_drive` ficaram com os números antigos, porque alterar uma migration já aplicada muda o checksum conferido pelo Prisma.
- **Aprovador:** responsável do projeto ("adicionar um lugar para fazermos vídeos ao vivo"); escolheu "Transmitir jogos no site" (página "Ao vivo", transmissão pelo YouTube, sem servidor de vídeo próprio, com aviso quando começar)

### Contexto

Não havia vídeo no sistema. Um servidor de vídeo próprio (ingestão RTMP, conversão e entrega) custa caro e exige infraestrutura que o clube não tem. O YouTube transmite de graça pelo celular, guarda a gravação e entrega o vídeo em qualquer conexão.

### Decisão

- **o vídeo fica no YouTube do clube;** o sistema guarda só o código do vídeo (`live_streams.youtube_video_id`, 11 caracteres, conferido no banco). A diretoria cola o link de "Compartilhar"; a regra pura `parseYoutubeVideoId` aceita `youtube.com/watch?v=`, `youtu.be/`, `/live/`, `/embed/`, `/shorts/` e o código puro, e recusa qualquer outro site;
- **situações:** agendada → no ar → encerrada (`LIVE_TRANSITIONS`). Agendada que não vai acontecer é excluída (lógica, com motivo); a que está no ar precisa ser encerrada antes. **Uma no ar por vez** (índice único parcial `live_streams_one_live`); a mudança de situação é condicional, para dois cliques não a repetirem; o banco confere as datas de cada situação;
- **site:** página pública `/ao-vivo` com o player, as próximas transmissões e as 12 últimas gravações (`?assistir=<id>`). O item "Ao vivo", com ponto vermelho, aparece no menu só enquanto há transmissão no ar; a agenda ganhou um link fixo para a página. A página recarrega sozinha (assunto `live` do fluxo público, `DT-051`) quando a diretoria coloca no ar, encerra ou edita. Evento vinculado só aparece no site quando ele mesmo é público;
- **player:** iframe de `www.youtube-nocookie.com` (sem cookies até o play), com `sandbox` e `referrerPolicy` próprios; nenhum script do YouTube roda na nossa página. A CSP libera só esse endereço em `frame-src` e as miniaturas de `i.ytimg.com` em `img-src`;
- **aviso:** ao entrar no ar, quem ligou avisos de "Eventos e jogos" recebe "Ao vivo agora" (tipo `content.live`, finalidade `EVENTS`), uma vez por transmissão (`announced_at`), pela mesma fila dos avisos de conteúdo (`DT-067`). Falha ao avisar não tira a transmissão do ar;
- **painel:** Comunicação → Ao vivo (`/admin/ao-vivo`), com o passo a passo de como transmitir pelo app do YouTube e o lembrete de conferir a autorização de uso de imagem. Permissão nova `live.manage`, da área Comunicação, liberada a administrador e diretoria ao subir a API (`DT-073`). Auditoria `live.created`, `live.updated`, `live.started`, `live.ended`, `live.deleted`;
- **dados:** tabela `live_streams` (migração `20261203100000_ao_vivo_e_google_drive`).

### Consequências

- transmissão agendada sem horário aparece em "Próximas" como "Horário a confirmar", depois das que têm data (corrigido em 2026-12-04, revisão de código);
- não há encerramento automático: se a diretoria esquecer, o site continua mostrando "Ao vivo" até alguém encerrar; o painel mostra o aviso "No ar agora";
- a transmissão mostra a imagem de atletas, inclusive menores; a autorização de uso de imagem não é coletada pelo sistema (`PEN-079`);
- testes: regra (`live-rules.spec.ts`: links aceitos e recusados, transições), assunto do fluxo (`site-revalidate.interceptor.spec.ts`), finalidade do aviso (`channel-rules.spec.ts`), CSP (`csp.spec.ts`) e integração (`live-streams.int-spec.ts`: permissão, link recusado, agendada em "Próximas", aviso só a quem pediu e uma vez, uma no ar por vez, não exclui no ar, não volta ao ar, gravação em "Anteriores", evento privado escondido, banco recusando código inválido e duas no ar).

## DT-118 — Google Drive do clube com o botão "Salvar no Drive"

- **Estado:** Aceita; implementada em 2026-12-03
- **Data:** 2026-12-03
- **Numeração:** registrada no início como DT-110; renumerada em 2026-12-07 (ver `DT-117`).
- **Aprovador:** responsável do projeto ("conectar ao google para guardar documentos gerados pelo sistema"); escolheu os documentos "Prestação de contas (PDF)", "Relatórios (CSV)" e "Comprovantes do Caixa"; escolheu primeiro o envio automático e mudou, durante a implementação, para "o botão salvar no drive"

### Contexto

Os documentos gerados pelo sistema (prestação de contas, `DT-103`; relatórios, `RF-021`; comprovantes do Caixa, `RF-028`) só podiam ser baixados um por um. O clube quer uma cópia organizada no Google Drive, onde a diretoria já guarda e compartilha arquivos.

### Decisão

- **conexão:** a administração (`drive.connect`, só governança) conecta **uma** conta Google do clube em Configurações → Google Drive. OAuth 2.0 com código de autorização, **PKCE (S256)** e acesso offline. O Google devolve a pessoa a uma página do painel (`/admin/configuracoes/google-drive`), que repassa código e "state" à API com o login normal: não há rota pública de retorno, e a permissão é conferida pelo guard de sempre;
- **"state" sem armazenamento:** `userId.validade.nonce.assinatura` (HMAC-SHA256 com chave derivada de `DATA_ENCRYPTION_KEY`), válido por 10 minutos e só para quem iniciou; o verificador PKCE é derivado do mesmo nonce. Nada é guardado entre a ida e a volta;
- **acesso mínimo:** só o escopo `drive.file` (o sistema cria e vê apenas os próprios arquivos e pastas; o resto do Drive do clube fica invisível). Se a pessoa desmarcar a permissão na tela do Google, a conexão é recusada e o acesso devolvido;
- **token:** o token de atualização fica cifrado (AES-256-GCM, `data-cipher.ts`) em `google_drive_connections`; nunca sai da API, não vai para auditoria nem para logs. Trocar de conta ou desconectar apaga o token e o revoga no Google. Se o Google recusar o token (senha trocada, acesso retirado), a conexão passa a "precisa conectar de novo" (`NEEDS_RECONNECT`, auditoria `drive.access_lost`). Uma conta em uso por vez (índice único parcial); o banco exige token apagado na desconectada;
- **salvar:** botão "Salvar no Drive" (`drive.save`, diretoria) em Prestação de contas, Relatórios e em cada comprovante do Caixa. **Nada vai sozinho:** cada envio é um clique. Cada rota exige também a permissão do próprio documento (`accountability.read`; `reports.read` + `reports.export`; `finance.read` + `files.read.restricted`). O arquivo é o mesmo do download (PDF conferido contra o hash, mesmo CSV, mesmo comprovante);
- **pastas:** "Fênix Vôlei - documentos do sistema" com "Prestação de contas", "Relatórios" e "Comprovantes do Caixa", criadas no primeiro envio; pasta apagada ou na lixeira é criada de novo. Envio retomável (comprovantes de até 12 MB);
- **sem duplicar:** o mesmo conteúdo (SHA-256) da mesma origem, para a mesma conta, não sobe de novo; a resposta traz o link do envio anterior;
- **registro:** `google_drive_uploads` guarda só metadados (tipo, origem, nome, tamanho, hash, id e link no Drive, quem salvou); o banco recusa apagar. Auditoria `drive.connected`, `drive.disconnected`, `drive.saved`; o relatório salvo no Drive conta como exportação (`report.exported` com `destination: drive`) só depois que o arquivo chegou; salvar a prestação de contas no Drive não conta como download;
- **adaptador trocável:** `DRIVE_DRIVER` = `off` (padrão em produção), `outbox` (padrão fora de produção: simula a tela do Google e grava os arquivos em `DRIVE_OUTBOX_DIR`; proibido em produção sem `ALLOW_LOCAL_ADAPTERS_IN_PRODUCTION`) ou `google` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_DRIVE_REDIRECT_URI`). Chamadas ao Google por `fetch`, sem biblioteca nova, com 30 s de limite e erros traduzidos sem copiar a resposta do Google;
- **dados:** tabelas `google_drive_connections` e `google_drive_uploads` (migração `20261203100000_ao_vivo_e_google_drive`).

### Consequências

- o Google passa a ser operador de dados pessoais (relatórios e comprovantes podem ter nomes, CPF de quem pagou etc.) com armazenamento fora do Brasil; apagar ou anonimizar algo no sistema **não** apaga a cópia no Drive (`PEN-080`);
- quem tem acesso à pasta no Drive passa a ver os documentos fora do controle de permissões do sistema;
- reconectar a **mesma** conta Google não revoga o acesso anterior: o Google revoga a autorização inteira daquela conta, o que derrubaria também o acesso recém-salvo. Só a troca de conta revoga a anterior. Se gravar a conexão falhar depois de o Google conceder o acesso, o acesso novo é revogado (salvo se for a mesma conta em uso), para não ficar acesso solto sem registro (corrigido em 2026-12-04, revisão de código);
- comprovantes anexados a pagamentos de mensalidade (enviados por atletas) ficaram de fora: só os anexos de lançamentos do Caixa (`PEN-080`);
- o clube precisa criar o cliente OAuth no Google Cloud e, para uso por mais de 100 contas de teste, publicar o app (`drive.file` não exige verificação de escopo restrito) (`PEN-081`, `docs/15`);
- testes: regras (`drive-rules.spec.ts`: "state" válido, vencido, de outra pessoa e adulterado; PKCE com o exemplo da RFC 7636; nome de arquivo; configuração), botão (`save-to-drive.spec.tsx`) e integração (`google-drive.int-spec.ts`: permissões, "state" de outra pessoa e adulterado, token cifrado, relatório, comprovante sem duplicar, prestação de contas em PDF sem contar download, pasta apagada recriada, acesso retirado pelo Google, desconectar apagando o token e mantendo o histórico, banco recusando apagar o registro).

## DT-119 — Termo de autorização de uso de imagem e voz

- **Estado:** Aceita; implementada em 2026-12-04 (texto-modelo pendente de revisão jurídica, `PEN-082`)
- **Data:** 2026-12-04
- **Numeração:** registrada no início como DT-111; renumerada em 2026-12-07 (ver `DT-117`).
- **Aprovador:** responsável do projeto ("crie o termo de consentimento de imagem e vídeo, conforme a legislação brasileira, para menores e/ou maiores"); resolve a parte de sistema da `PEN-079`

### Contexto

A transmissão ao vivo (`DT-117`), as fotos do clube e as notícias mostram atletas, inclusive crianças e adolescentes. O direito à imagem é da pessoa (Constituição, art. 5º, X e XXVIII, "a"; Código Civil, art. 20) e, para menores, depende do responsável e do melhor interesse (ECA, arts. 17 e 18; LGPD, art. 14). A imagem é dado pessoal; o consentimento precisa ser destacado, para finalidades determinadas e revogável a qualquer momento (LGPD, arts. 8º e 18). O sistema não coletava nenhuma autorização (`PEN-079`).

### Decisão

- **termo versionado:** o texto fica em `legal_document_versions` com o tipo novo `IMAGE_AUTHORIZATION` (conteúdo imutável e SHA-256, como os termos de uso, `DT-089`), **fora** do aceite obrigatório do cadastro. Na primeira leitura, o sistema publica o texto-modelo (`DEFAULT_IMAGE_TERM`) como versão 1; a administração (`settings.public.manage`) publica versões novas em Configurações → Termo de uso de imagem. Texto igual não cria versão;
- **usos marcados um a um** (autorização genérica é nula, LGPD art. 8º, § 4º): fotos e vídeos no site e nas redes sociais do clube; transmissões ao vivo e gravações no YouTube; nome junto da imagem. O banco recusa autorização sem nenhum uso;
- **texto-modelo:** gratuidade, finalidade só institucional e esportiva (sem venda, licenciamento ou propaganda de terceiros), cuidados com o atleta (nada vexatório, nada em vestiário, nenhum dado que permita localizar), transmissões no YouTube com servidores fora do Brasil (art. 33), prazo indeterminado até a retirada, retirada gratuita a qualquer momento com retirada dos conteúdos sob controle do clube em até 30 dias se pedido, validade depois dos 18 anos com direito do próprio atleta de mudar, direitos do titular e base legal. Não autorizar não impede treinar ou jogar;
- **quem assina:** menor de 18 anos ou sem data de nascimento só com pai, mãe ou responsável legal (LGPD, art. 14, § 1º); maior de idade assina por si. Regra pura `grantProblem`;
- **papel assinado:** a diretoria (`athletes.update` + `files.upload`) imprime o termo pela ficha do atleta (`/imprimir/autorizacao-de-imagem?atleta=`, com nome, usos SIM/NÃO, assinatura e ciência do adolescente) e registra a via assinada (foto ou PDF, documento do atleta confidencial `IMAGE_AUTHORIZATION`), o nome de quem assinou, a data e os usos. A versão impressa precisa ser a versão em vigor (`TERM_VERSION_CHANGED`);
- **pela conta:** o atleta maior de idade autoriza, muda os usos ou retira em Minha conta → Atleta, depois de ler a versão em vigor (`ONLINE`, sem cópia). O atleta menor com conta não autoriza, mas pode retirar: retirar só reduz o uso da imagem;
- **histórico imutável:** `image_authorizations` guarda versão, usos, quem assinou, como, a cópia e quem registrou. Uma em vigor por atleta (índice único parcial); autorização nova encerra a anterior ("Substituída por nova autorização."); retirar preenche só a revogação (motivo obrigatório da diretoria; do atleta, opcional). Gatilho no banco recusa apagar e reescrever. Auditoria `image_consent.granted`, `image_consent.revoked`, `image_consent.document_read` e `image_term.published`;
- **antes de transmitir:** a tela Ao vivo do painel mostra quantos atletas ativos não autorizaram transmissões, com a lista e o link para a ficha (`GET /image-authorizations/missing`);
- **site:** página pública `/autorizacao-de-imagem` com o texto, os usos e como autorizar; link no rodapé e no mapa do site;
- **dados:** migração `20261204100000_autorizacao_de_imagem_e_documentos_no_drive`.

### Consequências

- o texto foi escrito pelo sistema e **precisa de revisão de advogado** antes de valer para atletas reais; o painel avisa isso na tela do termo (`PEN-082`);
- a autorização do elenco público (`publicProfileConsentAt`, `DT-044`) e a da foto do time (`DT-081`) continuam como estão; não foram fundidas ao termo novo (`PEN-082`);
- a idade que decide quem assina é a do **dia da assinatura**: termo do responsável assinado antes dos 18 anos pode ser registrado depois do aniversário (cláusula 7). Para atleta já maior, a ficha pergunta quem assinou (corrigido em 2026-12-04, revisão de código);
- o sistema não esconde sozinho quem não autorizou: a diretoria decide o enquadramento da câmera e o que publicar com base na ficha e no aviso do Ao vivo;
- testes: regra (`image-consent-rules.spec.ts`), resumo dos usos no site (`image-consent-types.spec.ts`) e integração (`image-consent.int-spec.ts`: texto-modelo público; menor só com responsável, com arquivo, com uso e na versão em vigor; leitura da cópia auditada; substituição no histórico; banco recusando reescrever e apagar; retirada; maior de idade pela conta; menor com conta só retira; idade no dia da assinatura; só a administração publica versão nova).

## DT-120 — Mais documentos no Drive e cópias sob pedido de titular

- **Estado:** Aceita; implementada em 2026-12-04
- **Data:** 2026-12-04
- **Numeração:** registrada no início como DT-112; renumerada em 2026-12-07 (ver `DT-117`).
- **Aprovador:** responsável do projeto ("crie a PEN-080 também"; "seria bom salvar outros documentos inseridos no sistema, tipo autorização para menores na Fênix, comprovantes, etc.")

### Contexto

O botão "Salvar no Drive" (`DT-118`) só cobria documentos gerados pelo sistema e os comprovantes do Caixa. A `PEN-080` pedia regras para as cópias com dados pessoais: quem acessa, como atender pedido de titular, operadores na política de privacidade e se os comprovantes de mensalidade entram.

### Decisão

- **documentos novos**, cada um com a permissão do próprio documento mais `drive.save`:
  - **Documentos de atletas:** declaração do responsável da conta do menor (`DT-092`) e termo de imagem assinado (`DT-119`); exige `athletes.read` + `files.read.restricted`;
  - **Comprovantes de pagamento:** comprovantes de mensalidade (`fees.read` + `files.read.restricted`) e de pedidos da loja (`orders.read` + `files.read.restricted`);
  - **Documentos de parceiros:** `partner.documents.read`;
- **titular de cada cópia:** o envio guarda de quem são os dados (`subject_kind` `ATHLETE`, `USER` ou `PARTNER` e `subject_id`): o atleta da mensalidade ou do documento, a conta de quem comprou, o parceiro. A ficha do atleta tem o link "Documentos deste atleta salvos no Google Drive"; a lista do Drive filtra por pessoa, tipo e nome do arquivo;
- **lista e remoção das cópias:** exigem `drive.save` **e** `files.read.restricted`, porque a lista mostra termos assinados, comprovantes e documentos de parceiros (revisão de código em 2026-12-04; antes bastava `drive.save`);
- **apagar a cópia (pedido de titular, arquivo errado):** "Apagar do Drive" com motivo apaga o arquivo de vez no Drive (sem lixeira; com `drive.file` o sistema só alcança o que ele mesmo criou) e grava data, pessoa, motivo e forma. Cópia numa conta Google anterior o sistema não alcança: a pessoa apaga direto no Drive e registra (`manual`). O registro do envio continua; o banco só deixa preencher a remoção, uma vez (gatilho). Depois de apagada, a mesma origem pode ser salva de novo. Auditoria `drive.removed`;
- **orientações da PEN-080 adotadas:** conta Google do clube (não pessoal), com verificação em duas etapas; pastas compartilhadas só com a diretoria (aviso na tela do Drive); Google e YouTube como operadores na política de privacidade, com transferência internacional (`docs/33`); comprovantes de mensalidade passam a entrar, porque o responsável pediu.

### Consequências

- o prazo de guarda das cópias segue o dos originais, ainda em definição (`PEN-011`, `PEN-073`); não há exclusão automática no Drive;
- comprovante de um pagamento que cobre mensalidades de mais de um atleta (irmãos) fica ligado a um só deles; comprovante do Caixa não tem titular. Pedido de titular nesses casos se resolve pela busca por nome do arquivo (`PEN-083`);
- pedido de titular sobre a conta (sem atleta) acha as cópias pelo nome do arquivo ou pelo filtro de pessoa via `subjectId`; não há tela que junte, num só lugar, todos os dados de uma pessoa;
- testes: integração (`drive-documents.int-spec.ts`: termo de imagem em "Documentos de atletas" ligado ao atleta, comprovante de mensalidade em "Comprovantes de pagamento" sem o atleta poder salvar, apagar com motivo, segunda remoção recusada, banco recusando reescrever, salvar de novo depois de apagar, cópia de outra conta só com registro manual).

## DT-121 — Pacote jurídico para revisão e textos jurídicos formatados

- **Estado:** Aceita; implementada em 2026-12-04
- **Data:** 2026-12-04
- **Numeração:** registrada no início como DT-113; renumerada em 2026-12-07 (ver `DT-117`).
- **Aprovador:** responsável do projeto ("crie os termos de uso, política de privacidade, autorização de uso de imagem e qualquer outro documento faltante [...] deixe tudo preparado para que eu apenas apresente para um advogado revisar"; "se já existir revise e melhore [...] /imprimir/autorizacao-de-imagem, está feia visualmente")

### Contexto

Os termos de uso e a política de privacidade eram rascunhos 0.1 (`docs/32`, `docs/33`) que misturavam o texto ao usuário com notas internas. O termo de imagem (`DT-119`), a declaração do responsável (`DT-092`), as regras do fórum (`DT-108`) e os avisos das telas estavam só no código. Faltavam o registro das operações de tratamento (LGPD, art. 37; `PEN-011`) e o procedimento de incidente (art. 48; `PEN-014`). O site mostrava os textos jurídicos como texto corrido (`white-space: pre-line`), sem títulos, e o formulário do termo de imagem para imprimir não tinha cabeçalho, caixas de marcar nem espaço de assinatura.

### Decisão

- **pacote em `docs/juridico/`:** índice para o advogado (`README.md`) e oito documentos: termos de uso 0.2, política de privacidade 0.2, termo de imagem (proposta da versão 2), declaração do responsável, regras do fórum, avisos curtos das telas, registro das operações de tratamento e procedimento de incidente. Cada um separa o **texto para publicar** das **notas e perguntas para o advogado** e cita as fontes oficiais. `docs/32` e `docs/33` passam a apontar para a pasta; o texto 0.1 fica no histórico do git;
- **sem inventar regra:** bases legais e prazos não decididos aparecem como `[PROPOSTA]` (sugestão para o advogado) ou `[PREENCHER]`; documentos que dependem de regra de negócio ainda não decidida (contrato de parceria, regras de agendamento, regulamento da afiliação) não foram escritos e estão listados no índice;
- **arquivo para entregar:** `docs/juridico/Fenix-Volei-documentos-para-revisao-juridica.docx`, gerado dos Markdown, para o advogado comentar e usar o controle de alterações no Word. O gerador ficou fora do repositório para não acrescentar a dependência `docx` ao projeto; os Markdown são a fonte;
- **formato dos textos jurídicos:** `components/legal-text.tsx` (`lib/legal-text.ts`) mostra "1. Título" sem ponto final como título, "- item" como lista e linha em branco como parágrafo; texto sem essas marcas continua como antes. Usado em `/termos`, `/privacidade`, `/autorizacao-de-imagem`, no termo da área do atleta e no formulário impresso. Os textos do pacote já vêm nesse formato, para colar direto em Configurações;
- **formulário do termo de imagem:** folha A4 na tela e no papel, com cabeçalho do clube (logo, nome oficial, endereço e e-mail de Configurações), versão e código do termo, campos com rótulo, caixas de SIM/NÃO numa tabela, termo em duas colunas na impressão e assinaturas com linha. Entrou a linha "Assinatura do atleta de 16 ou 17 anos, junto com o responsável" (Código Civil, arts. 4º, I, e 1.634, VII), e a "ciência" ficou para 12 a 15 anos; ambas aguardam confirmação do advogado (`PEN-082`).

### Consequências

- nada muda nos textos publicados no sistema até a diretoria colar as versões aprovadas; o termo de imagem em vigor continua a versão 1 (`DEFAULT_IMAGE_TERM`);
- a declaração do responsável e os avisos curtos continuam fixos no código: depois da revisão, a mudança é feita no código;
- se um Markdown do pacote mudar, o .docx precisa ser gerado de novo antes de entregar;
- testes: `legal-text.spec.tsx` (títulos, subtítulos, listas, parágrafos, item numerado que é frase, texto sem marcas e nível dos títulos).

## DT-122 — Link "Voltar" em todas as páginas

- **Estado:** Aceita; implementada em 2026-12-07
- **Data:** 2026-12-07
- **Aprovador:** responsável do projeto ("muitas páginas não possuem o botão de voltar, sendo necessário usar o do navegador para isso. corrija isso")

### Contexto

Das 108 páginas, só 17 tinham um jeito de voltar, e cada uma de um jeito: no painel, "Voltar" entre as ações do cabeçalho, à direita; no site, links com seta à esquerda, ora com chevron, ora com seta, com textos como "Eventos" ou "Meus pedidos". Nas outras, inclusive nas subpáginas do Caixa, das configurações e da afiliação, só o botão do navegador voltava; no celular o menu lateral do painel fica escondido, e quem chegava por um link direto, um QR ou uma nova aba não tinha histórico para voltar.

### Decisão

- **um lugar só:** o link fica no topo do conteúdo, à esquerda, acima do título, em todas as páginas menos o Painel (`/admin`) e as que o cabeçalho já leva (último item). É posto pelos layouts (`(site)/layout.tsx` e `AdminShell`), não por cada página; no site fica na largura do conteúdo, como faixa da página, mesmo quando a coluna do texto é mais estreita;
- **destino pela hierarquia dos endereços** (`lib/back-navigation.ts`): sobe pelos segmentos até a primeira página conhecida (`/admin/atletas/1` → `/admin/atletas`; `/validar/x` → `/`), e o texto diz o destino ("Voltar aos atletas", "Voltar ao Caixa Fênix"), porque leitores de tela navegam pela lista de links. "Recuperar senha" e "Redefinir senha" voltam para Entrar;
- **histórico só quando é seguro** (`components/back-link.tsx`): o link é um link de verdade (abre em nova aba com Ctrl/Cmd); no clique simples, se a página anterior da aba é o próprio destino, usa o histórico do navegador, que devolve a lista com os filtros e a rolagem de antes (`docs/29`); senão navega pelo link;
- **páginas com destino próprio:** o tópico do fórum volta para a categoria dele, o serviço de parceiro para o parceiro e as folhas para imprimir voltam para quem as abriu (ficha do atleta, carteirinhas ou termo no site), na barra que não sai no papel. O produto da loja mantém o caminho "Loja / categoria / produto";
- os links "Voltar" que já existiam nas páginas foram retirados, para não haver dois;
- **sem "Voltar" onde o cabeçalho já leva** (pedido do responsável em 2026-12-07, logo após a primeira versão: "tire o voltar ao início das telas públicas tipo Sobre, Times, Notícias, Eventos, Loja, Parceiros, Fórum, Contato, carrinho" e "Entrar"): as páginas do menu principal (`PUBLIC_NAV`, que passou para `lib/site-nav.ts` e serve ao cabeçalho e a esta regra), o carrinho e Entrar não mostram o link. As subpáginas delas continuam com ele (notícia → "Voltar às notícias"). O carrinho voltou a ter só o "Continuar comprando" que já existia no cabeçalho da página.

### Consequências

- página nova ganha o link sozinha; se ela for destino de outras, o texto entra em `BACK_LABELS`. O teste `back-navigation.spec.ts` lê todas as páginas de `app/` e falha se alguma ficar sem jeito de voltar, se o destino não existir ou se uma página "com destino próprio" não mostrar o link;
- seletores de teste ponta a ponta que procuram links por parte do nome podem achar também o "Voltar …"; use o nome exato;
- a área de toque do link cresce por pseudo-elemento, sem mudar o espaçamento; o link some na impressão.

## DT-123 — Next.js 16.4.6

- **Estado:** Aceita; implementada em 2026-12-07
- **Data:** 2026-12-07
- **Aprovador:** responsável do projeto ("não, só atualiza", sobre atualizar o Next.js na própria `dev`)

### Contexto

A 16.4.2 estava nas faixas de sete avisos de segurança moderados do Next.js (GHSA-mfr8-8qww-v76h, GHSA-vc7v-qv4w-wrv8, GHSA-7qx7-33qx-rqx2, GHSA-f3mh-rxg3-f5g2, GHSA-pc58-hwjq-p385, GHSA-rhh4-g77r-r9qj, GHSA-vvgp-ww4w-46vf), todos corrigidos depois da 16.4.4, e o `next build` passou a parar com `SecurityFatalError`, o que bloqueava o E2E (`PEN-084`).

### Decisão

- **16.4.6, a correção na mesma linha 16.4;** o `npm audit` sugeria a 16.5.1, mas trocar de versão menor não era preciso para as correções;
- só o pacote `next` muda (com os binários `@next/swc-*` e o `postcss` interno dele); nenhuma outra dependência.

### Consequências

- quem já tem o projeto roda `npm ci` depois do `git pull`, com o servidor de desenvolvimento parado (no Windows, o binário do Next em uso não pode ser trocado);
- validado numa instalação limpa: `npm run check` e a suíte E2E (as duas falhas restantes são da `PEN-085`, anteriores a esta mudança);
- o `npm audit` ainda aponta 33 avisos em outras dependências (1 crítico, 4 altos), fora do escopo desta decisão; foram tratados na `DT-124`.


## DT-124 — Avisos do `npm audit` nas ferramentas de desenvolvimento

- **Estado:** Aceita; implementada em 2026-12-07
- **Data:** 2026-12-07
- **Aprovador:** responsável do projeto ("resolva essas vulnerabilidades")

### Contexto

Depois da `DT-123`, o `npm audit` apontava 33 avisos (1 crítico, 4 altos, 28 moderados). Todos vinham de cinco pacotes, quase sempre como dependência de ferramentas de desenvolvimento, teste e linha de comando, e não do código que roda em produção:

| Pacote | Versão vulnerável | Aviso | Quem trazia |
| --- | --- | --- | --- |
| `cross-spawn` | 7.0.6 | GHSA-ghv9-86vm-4v8m (crítico), GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f (altos): injeção de comando e de argumentos no Windows | `dotenv-cli`, `eslint`, `jest` (`execa`), `prisma` |
| `ws` | 8.21.1 | GHSA-37g9-w4hg-h9qr (alto) | `jsdom`, do ambiente de testes do web |
| `effect` | ≤ 3.22.0 | GHSA-7589-6fvf-x4pw (alto) | `@prisma/config`, da CLI do Prisma 7.10.1 |
| `minimatch` | ≤ 11.0.7 | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 (moderados) | `eslint`, `typescript-eslint`, `@nestjs/cli`, `glob` |
| `glob` | ≤ 14.0.5 | GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g (moderados) | `jest`, `test-exclude` |

Os outros 28 avisos eram os pacotes que dependem desses cinco (`jest`, `eslint`, `typescript-eslint`, `@nestjs/cli`, `prisma`, `ts-jest`).

O `npm audit fix --force` propunha rebaixar o Prisma para a 6.12 e o `ts-jest`, o que a `DT-019` proíbe: seria trocar de linha principal e perder recursos usados pelo projeto.

### Decisão

- **atualizar as ferramentas na mesma linha principal:** `eslint` 10.7.0 → 10.15.0, `jest` 30.4.2 → 30.5.2, `typescript-eslint` 8.65.0 → 8.74.0 e `@nestjs/cli` 12.0.8 → 12.0.15;
- **`overrides` na raiz para o que as versões novas ainda não trazem:** `cross-spawn` 7.1.2, `effect` 3.22.5, `glob` 14.0.6 e `minimatch` 11.0.10. O Prisma 7.10.1, a última 7, fixa `effect` 3.20.0, e o Prisma 8 só existe como versão candidata;
- **`ws` sem override:** o `jsdom` pede `^8.18.0`, e a resolução normal já leva à 8.23.1, corrigida;
- **`cross-spawn` 7.1.2, não 7.1.1:** a 7.1.1, primeira versão corrigida, faz o `npm` chamado pelo `dotenv-cli` falhar no Windows (`Cannot find module ...\node_modules\npm\bin\npm-cli.js`), o que quebra `test:integration`, `db:*` e `e2e`. A 7.1.2, publicada quatro horas depois, corrige isso;
- **exceções ao prazo de 14 dias para versões novas:** `cross-spawn` 7.1.2 (de 2026-11-29) e `minimatch` 11.0.10 (de 2026-11-30) são as primeiras versões corrigidas. Esperar significaria manter um aviso crítico em aberto. A `minimatch` 11.0.11, de hoje, ficou de fora;
- `glob` 14 e `minimatch` 11 mantêm a mesma API usada pelos pacotes que as recebem pelo override. O `test-exclude`, que pede `minimatch` `^10`, só é carregado na cobertura de testes, que o projeto não usa.

### Consequências

- `npm audit`: 0 avisos;
- quem já tem o projeto roda `npm ci` depois do `git pull`, com o servidor de desenvolvimento parado (como na `DT-123`);
- validado numa instalação limpa (`npm ci`): `npm run check` (lint, tipos, 749 testes e build), `prisma validate`, `prisma migrate status`, `npm run test:integration` (312 testes) e a suíte E2E (126 passaram; falharam o tempo real do Caixa, da `PEN-085`, e uma conferência de aviso da prestação de contas, corrigida no próprio teste: o anunciador do leitor de tela fica com 1 px e o Playwright o conta como visível, então os testes passam a usar `shownText`, que exclui a classe `visually-hidden`);
- os overrides de `cross-spawn`, `effect`, `glob` e `minimatch` saem quando `dotenv-cli`, `prisma`, `jest` e `test-exclude` passarem a trazer versões corrigidas e uma instalação limpa confirmar isso.
