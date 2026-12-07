# Pendências

Este arquivo registra decisões que não podem ser inventadas durante a implementação. As decisões que ainda dependem do responsável estão explicadas em linguagem direta em `docs/28-DECISOES-PENDENTES-DO-RESPONSAVEL.md`. Todas estão abertas até aprovação explícita, salvo quando indicadas de outra forma.

Prioridades:

- **P0:** bloqueia uso com dados reais ou segurança básica;
- **P1:** bloqueia a fase funcional indicada;
- **P2:** pode ser refinada antes do módulo correspondente.

## 1. Governança e fontes

### PEN-001 — Aprovar a especificação consolidada

- **Prioridade:** P0
- **Bloqueia:** encerramento formal da Fase 0
- **Questão:** o PDF versão 1.1 é a fonte principal original, enquanto o briefing acrescenta e, em alguns pontos, substitui decisões técnicas.
- **Recomendação:** aprovar os documentos em `docs/` como baseline v1.2, mantendo o PDF como origem rastreável e registrando mudanças futuras por decisão e changelog.

### PEN-002 — Responsáveis por produto, tecnologia, financeiro, privacidade e segurança

- **Prioridade:** P0
- **Bloqueia:** aceite, produção e resposta a incidentes
- **Questão:** não há responsáveis nominais nem alçadas de decisão.
- **Recomendação:** designar pelo menos Product Owner, responsável financeiro, responsável técnico, encarregado/canal de privacidade e contato de segurança.
- **Andamento (01/11/2026):** a presidente em exercício responde pelo time e pelo canal de privacidade até haver CNPJ e encarregado (`docs/35` §3).

### PEN-003 — Dados existentes e migração

- **Prioridade:** P1
- **Bloqueia:** Fases 2 e 3
- **Questão:** não foi informado se atletas, mensalidades, produtos e caixa já existem em planilhas ou outro sistema.
- **Recomendação:** inventariar fontes, qualidade, base legal, duplicidades e critérios de reconciliação antes de criar importadores.

## 2. Identidade visual e conteúdo institucional

### PEN-004 — Confirmar a paleta oficial

- **Prioridade:** P1
- **Bloqueia:** aceite visual da Fase 1
- **Questão:** o PDF usa `#B80012`/`#7A000A`; o briefing usa `#C8102E`/`#8F001A`.
- **Recomendação:** validar com a diretoria. Até lá, usar os tokens do briefing por serem a instrução mais recente e manter a troca centralizada.

### PEN-005 — Disponibilizar e autorizar os logotipos por contexto

- **Prioridade:** P1
- **Bloqueia:** configurações de marca
- **Questão:** o repositório possui somente `logo_fenix.png`; o documento mostra versões masculina, feminina e diretoria, mas os arquivos não estão disponíveis.
- **Recomendação:** obter arquivos oficiais, preferencialmente SVG/PNG com transparência, regras de uso e autorização. Não extrair nem redesenhar as imagens do PDF.

### PEN-006 — Dados institucionais e textos legais

- **Prioridade:** P1
- **Bloqueia:** páginas públicas e cadastro
- **Questão:** faltam nome oficial, CNPJ/representação quando aplicável, endereço, contatos, redes, história aprovada, versão final de termos e política de privacidade, instruções de retirada e dados bancários/PIX autorizados. Há rascunhos em `docs/32-TERMOS-DE-USO.md` e `docs/33-POLITICA-DE-PRIVACIDADE.md`; eles não estão aprovados nem publicados.
- **Recomendação:** diretoria e assessoria jurídica preencherem e aprovarem os documentos, definirem canais de atendimento e configurarem o texto aprovado nas páginas públicas. Separar claramente dado público de configuração financeira restrita. Registrar a versão efetivamente aceita pelo usuário.
- **Andamento (01/11/2026):** ainda sem CNPJ (em andamento); responde pelo time a presidente em exercício, como pessoa física, o que pode mudar com a eleição. Recomendação registrada em `docs/35` §3: abrir a loja ao público só depois do CNPJ, porque o Decreto 7.962/2013 exigiria o CPF e o endereço da presidente em destaque; confirmar com o contador as vendas sem CNPJ. E-mails: duas contas gratuitas do time (contato e privacidade/segurança), aguardando os endereços criados.
- **Andamento (04/12/2026):** propostas 0.2 dos termos e da política, com os campos que faltam marcados `[PREENCHER]`, prontas para o advogado em `docs/juridico/` (`DT-121`). Falta o advogado revisar e a diretoria preencher os dados do clube e publicar.

## 3. Pessoas, acesso e LGPD

### PEN-007 — Matriz final de papéis e permissões

- **Prioridade:** P1
- **Bloqueia:** Fase 1
- **Questão:** “administrador”, “diretoria”, “atleta”, “responsável”, moderador, financeiro e parceiro não possuem alçadas detalhadas.
- **Recomendação:** aprovar permissões por ação e domínio; separar administrador técnico, gestor, financeiro e moderador; negar por padrão.

### PEN-008 — Cadastro, aprovação e vínculo de contas

- **Prioridade:** P1
- **Bloqueia:** Fases 1 e 2
- **Questão:** conta é criada livremente, por convite ou após aprovação? Um responsável pode gerir vários atletas? Um atleta menor pode ter conta?
- **Recomendação:** conta com e-mail verificado; interessado e inscrição não criam acesso automaticamente; conversão e vínculo são ações auditadas; modelar responsável dependente da decisão jurídica.

### PEN-009 — Campos obrigatórios de atleta, interessado e seletiva

- **Prioridade:** P1
- **Bloqueia:** Fase 2
- **Questão:** documento, gênero, posição, emergência e data de nascimento aparecem nas fontes, mas obrigatoriedade e finalidade não foram aprovadas.
- **Recomendação:** coletar o mínimo por fluxo; separar pré-inscrição pública do cadastro administrativo completo; documentar finalidade de cada campo.

### PEN-010 — Menores de idade

- **Prioridade:** P0
- **Bloqueia:** qualquer piloto com menores
- **Questão:** base legal, consentimento/ciência do responsável, verificação do vínculo, visibilidade, retenção e exercício de direitos não estão definidos. Além da LGPD, a aplicabilidade da Lei nº 15.211/2025 (ECA Digital), vigente desde março de 2026, e do Decreto nº 12.880/2026 precisa ser avaliada porque o serviço pode ter acesso provável por crianças e adolescentes.
- **Recomendação:** obter orientação jurídica atualizada; avaliar deveres de proteção por design, aferição de idade e supervisão parental sem ampliar a coleta; implementar responsável legal e consentimentos versionados somente após aprovação.

### PEN-011 — Bases legais, retenção e direitos dos titulares

- **Prioridade:** P0
- **Bloqueia:** produção com dados pessoais
- **Questão:** faltam inventário de tratamento, base legal por finalidade, prazos, descarte, anonimização, exportação, correção e canal do titular.
- **Recomendação:** produzir registro de operações de tratamento e matriz de retenção antes do piloto.
- **Andamento (04/12/2026):** rascunho do registro das operações de tratamento, com bases legais e prazos propostos para o advogado confirmar, em `docs/juridico/07-registro-das-operacoes-de-tratamento.md` (`DT-121`).

### PEN-012 — Dados sensíveis e saúde

- **Prioridade:** P0
- **Bloqueia:** qualquer campo ou integração de saúde
- **Questão:** profissionais incluem saúde, mas prontuário está fora do escopo.
- **Recomendação:** não coletar sintomas, diagnóstico, laudo ou prontuário. Reabrir somente com parecer jurídico, segregação, controles e necessidade demonstrada.

### PEN-013 — Política de autenticação e sessão

- **Prioridade:** P1
- **Bloqueia:** Fase 1
- **Questão:** duração de tokens, número de sessões, MFA administrativo, bloqueio, recuperação, verificação de e-mail e topologia de cookies não foram definidos.
- **Recomendação:** access token curto, refresh rotativo em cookie seguro, armazenamento de hash, revogação e detecção de reutilização; exigir MFA para perfis privilegiados antes da produção.

### PEN-014 — Canal de segurança e resposta a incidente

- **Prioridade:** P0
- **Bloqueia:** produção
- **Questão:** não existe endereço privado, chave de criptografia, escala de severidade, SLA nem equipe de resposta.
- **Recomendação:** criar canal `security@` ou equivalente, habilitar MFA, definir triagem, escalonamento e comunicação LGPD.
- **Andamento (01/11/2026):** o responsável optou por e-mail gratuito, sem domínio próprio por enquanto; recomendada uma conta só do time para privacidade e segurança, com duas etapas e acesso da presidente e de um substituto (`docs/35` §3). Aguarda o endereço criado.
- **Andamento (04/12/2026):** rascunho do procedimento de incidente, com os prazos da Resolução CD/ANPD nº 15/2024 para o advogado confirmar, em `docs/juridico/08-procedimento-de-incidente-de-seguranca.md` (`DT-121`). Ainda faltam o e-mail, quem coordena e a simulação.

## 4. Esportivo e inscrições

### PEN-015 — Taxonomia de equipe e categoria

- **Prioridade:** P1
- **Bloqueia:** Fase 2
- **Questão:** o PDF mistura equipe e categoria; o briefing lista entidades separadas.
- **Recomendação:** `Team` representa elenco/equipe; `Category` representa classificação esportiva (faixa, gênero, nível), com vínculo explícito e histórico.

### PEN-016 — Estados e conversão de inscrições

- **Prioridade:** P1
- **Bloqueia:** Fase 2
- **Questão:** há interessado, inscrição geral, inscrição de seletiva e atleta; duplicidade e conversão não têm regra completa.
- **Recomendação:** manter entidades separadas, detectar candidatos por dados mínimos autorizados e converter por ação auditada sem copiar silenciosamente dados desnecessários.

### PEN-017 — Regras de seletiva

- **Prioridade:** P2
- **Bloqueia:** Fase 2
- **Questão:** capacidade, faixa etária, cancelamento, lista de espera, presença, duplicidade e prazo de edição não estão definidos.
- **Recomendação:** aprovar máquina de estados e regras por seletiva antes de endpoints.

## 5. Mensalidades, pagamentos e Caixa Fênix

### PEN-018 — Planos e cobrança de mensalidade

- **Prioridade:** P1
- **Bloqueia:** Fase 3
- **Questão:** faltam competência, pró-rata, isenção, bolsa, desconto, multa, juros, vencimento em dia não útil, mudança de plano e múltiplos vínculos.
- **Recomendação:** oficina com o financeiro; versionar planos e preservar valor original de cada cobrança.

### PEN-019 — Pagamento parcial, excedente e conciliação

- **Prioridade:** P1
- **Bloqueia:** Fase 3
- **Questão:** o PDF admite múltiplos pagamentos, mas não define parcial, excedente, duplicidade, identificação PIX e conciliação.
- **Recomendação:** definir alocação explícita, impedir baixa duplicada por idempotência e não marcar como paga sem soma conciliada conforme tolerância aprovada.

### PEN-020 — Plano de contas, categorias e centros de custo

- **Prioridade:** P1
- **Bloqueia:** Fase 3
- **Questão:** as categorias exemplificadas não constituem plano aprovado.
- **Recomendação:** financeiro aprovar contas, categorias, centros de custo, obrigatoriedade de comprovante e permissões antes de lançar dados reais.

### PEN-021 — Moeda, escala e arredondamento

- **Prioridade:** P1
- **Bloqueia:** Fase 3
- **Questão:** o briefing exige Decimal/Numeric; escala, moeda e política de arredondamento não foram fixadas.
- **Recomendação:** BRL por padrão, `NUMERIC(19,4)` internamente quando taxas exigirem e apresentação em duas casas; arredondamento comercial explicitamente testado. Confirmar com contabilidade.

### PEN-022 — Saldo inicial e data de corte

- **Prioridade:** P1
- **Bloqueia:** adoção do Caixa
- **Questão:** não há data de início nem saldo reconciliado por conta.
- **Recomendação:** registrar lançamento controlado de abertura por conta, com documento, responsável e conciliação; nunca editar o saldo diretamente.

### PEN-023 — Fechamento, reabertura e competência

- **Prioridade:** P1
- **Bloqueia:** Fase 3
- **Questão:** periodicidade, tolerância, ajustes após fechamento e responsáveis não foram definidos.
- **Recomendação:** fechamento por conta/período, bloqueio de alteração retroativa, reabertura com permissão específica, motivo e auditoria.

### PEN-024 — Transferências, estornos e reembolsos

- **Prioridade:** P1
- **Bloqueia:** Fase 3
- **Questão:** faltam estados, limites e reflexos em competência e conciliação.
- **Recomendação:** transferência com duas pernas vinculadas; estorno e reembolso como novos movimentos referenciando a origem; proibir sobrescrita do fato confirmado.

### PEN-025 — Contas a pagar e receber

- **Prioridade:** P2
- **Bloqueia:** conclusão da Fase 3
- **Questão:** recorrência, parcelamento, aprovação, favorecido, documento fiscal e baixa não estão definidos.
- **Recomendação:** modelar obrigação separada do movimento de caixa e aprovar fluxo de autorização.

### PEN-026 — Gateway e PIX

- **Prioridade:** P2
- **Bloqueia:** automação de pagamento, não o MVP manual
- **Questão:** provedor, taxas, split, webhooks, chargeback e responsabilidade não foram escolhidos.
- **Recomendação:** iniciar com registro manual controlado; avaliar provedores e contrato antes de integrar. Nunca armazenar dados de cartão.

## 6. Loja, estoque e campanhas

### PEN-027 — Reserva e baixa de estoque

- **Prioridade:** P1
- **Bloqueia:** Fase 4
- **Questão:** o PDF sugere reduzir ao confirmar pedido; o briefing distingue pagamento, campanhas e estoque.
- **Recomendação:** reservar por período ao criar/confirmar checkout e efetivar saída no estado aprovado; expirar reserva e tratar concorrência transacionalmente.

### PEN-028 — Checkout de visitante, entrega e retirada

- **Prioridade:** P1
- **Bloqueia:** Fase 4
- **Questão:** pedido por visitante aparece no PDF; endereço, frete, retirada, identificação e LGPD não estão definidos.
- **Recomendação:** decidir se o MVP exige conta. Começar com retirada local e dados mínimos, se aprovado; frete somente após regras e custos.

### PEN-029 — Preços, promoções e variações

- **Prioridade:** P1
- **Bloqueia:** Fase 4
- **Questão:** combinação de SKU, tamanho/cor/gênero, preço por variante, promoção, custo e limite por comprador não tem regra.
- **Recomendação:** estoque e SKU na variante; pedido guarda snapshot de nome, SKU e preço; promoções têm intervalo e validação de sobreposição.

### PEN-030 — Cancelamento, devolução e reembolso da loja

- **Prioridade:** P0
- **Bloqueia:** vendas reais
- **Questão:** termos, prazo, produto personalizado, retirada não realizada e fluxo financeiro não foram definidos.
- **Recomendação:** validar política jurídica/comercial e implementar reembolso vinculado, estoque e comunicação como um caso de uso auditado.

### PEN-031 — Campanhas/remessas

- **Prioridade:** P1
- **Bloqueia:** Fase 5
- **Questão:** visibilidade “oculta”, quantidade mínima/máxima, encerramento, consolidação, alteração após pedido à malharia e atraso não possuem política completa.
- **Recomendação:** máquina de estados aprovada; snapshot de variações; fechamento imutável após envio; relatório conferível e aprovação dupla para reabrir.

### PEN-032 — Campanha abaixo do mínimo

- **Prioridade:** P0
- **Bloqueia:** cobrança em campanhas
- **Questão:** quando cobrar, prazo e método de reembolso e quem absorve taxas não foram definidos.
- **Recomendação:** preferir autorização/cobrança somente ao atingir condição quando o gateway permitir; no fluxo manual, publicar regra clara antes da venda.
- **Decisão (01/11/2026, responsável):** remessa cancelada por não atingir o mínimo devolve 100% do valor pago, sem opção de crédito na loja. A página do produto em pré-venda informa isso; em cada remessa, a diretoria informa a forma e o prazo da devolução. Continuam abertos o prazo padrão e quem absorve taxas do meio de pagamento (`docs/35`).

### PEN-033 — Produto digital

- **Prioridade:** P2
- **Bloqueia:** nenhuma fase atual
- **Questão:** citado como possibilidade futura, sem caso de uso.
- **Recomendação:** manter enum/reserva conceitual somente se não complicar o modelo; não implementar entrega digital agora.

## 7. Parceiros e profissionais

### PEN-034 — Aprovação e contrato de parceiro

- **Prioridade:** P0
- **Bloqueia:** Fase 6 e venda de parceiro
- **Questão:** documentos, vigência, responsabilidade, tributação, atendimento, entrega e proteção de dados não estão definidos.
- **Recomendação:** cadastro só fica ativo após aprovação contratual; versionar vigência e bloquear novas vendas fora dela sem apagar histórico.

### PEN-035 — Comissão, repasse e prestação de contas

- **Prioridade:** P1
- **Bloqueia:** vendas de parceiro
- **Questão:** percentual versus valor, base de cálculo, descontos, taxas, devoluções, prazo e documento fiscal não estão definidos.
- **Recomendação:** snapshot da regra no item do pedido; ledger separa receita do time e obrigação com parceiro; liquidação agrupada e auditada.

### PEN-036 — Acesso de parceiro ao sistema

- **Prioridade:** P1
- **Bloqueia:** portal de parceiro
- **Questão:** não está decidido se parceiro confirma agenda, consulta vendas ou recebe apenas comunicação externa.
- **Recomendação:** não criar papel de parceiro na Fase 1; definir escopo mínimo e segregação antes da Fase 6.

### PEN-037 — Agenda, cancelamento e avaliações

- **Prioridade:** P1
- **Bloqueia:** Fase 6
- **Questão:** duração, buffers, conflito, fuso, antecedência, falta, cancelamento, pagamento e moderação de avaliações estão abertos.
- **Recomendação:** começar por solicitação/confirmação manual; implementar disponibilidade recorrente e avaliações somente após regras aprovadas.

## 8. Conteúdo, fórum e notificações

### PEN-038 — Relação entre notícia, evento, partida e fórum

- **Prioridade:** P2
- **Bloqueia:** Fase 7
- **Questão:** uma informação pode aparecer em vários canais sem definição de fonte editorial.
- **Recomendação:** entidades relacionadas e projeções de publicação; evitar duplicação de conteúdo e preservar histórico editorial.

### PEN-039 — Moderação e participação no fórum

- **Prioridade:** P0
- **Bloqueia:** fórum público
- **Questão:** quem publica, comenta, reage, denuncia, modera e recorre; SLA e conteúdo proibido não foram definidos.
- **Recomendação:** fórum inicialmente restrito a usuários verificados; política publicada; moderação auditada; exclusão lógica e rate limiting.

### PEN-040 — Canais e preferências de notificação

- **Prioridade:** P2
- **Bloqueia:** Fase 7
- **Questão:** in-app, e-mail, WhatsApp, obrigatoriedade, consentimento, horário e provedor estão abertos.
- **Recomendação:** iniciar com in-app e e-mail transacional; preferências por finalidade; WhatsApp somente após base legal, custo e provedor aprovados.

## 9. Arquivos, infraestrutura e operação

### PEN-041 — Política de arquivos

- **Prioridade:** P0
- **Bloqueia:** uploads reais
- **Questão:** tipos, tamanhos, retenção, antivírus, visibilidade, versionamento e descarte não estão definidos.
- **Recomendação:** matriz por finalidade; bucket privado; MIME real, hash e varredura; URL assinada; comprovantes com acesso restrito.

### PEN-042 — Provedores e região

- **Prioridade:** P1
- **Bloqueia:** staging/produção
- **Questão:** hospedagem de web/API, PostgreSQL, objetos, e-mail, monitoramento e região de dados não foram escolhidos.
- **Recomendação:** comparar serviços gerenciados por custo total, suporte, backup, portabilidade e LGPD; evitar hospedagem limitada a PHP.

### PEN-043 — Domínios e CORS

- **Prioridade:** P1
- **Bloqueia:** autenticação integrada
- **Questão:** domínio, subdomínios e separação web/API não estão definidos.
- **Recomendação:** preferir mesmo domínio organizacional e topologia que permita cookies seguros; CORS por lista explícita.

### PEN-044 — Disponibilidade, RPO, RTO e backup

- **Prioridade:** P0
- **Bloqueia:** produção
- **Questão:** “24 horas” não define SLA, janela de manutenção nem recuperação.
- **Recomendação:** aprovar SLO, RPO/RTO, retenção e frequência; testar restauração antes do piloto.

### PEN-045 — Observabilidade e retenção de logs

- **Prioridade:** P1
- **Bloqueia:** produção
- **Questão:** provedor, alertas, plantão, retenção e mascaramento não estão definidos.
- **Recomendação:** logs estruturados mínimos, métricas RED, correlation ID e alertas acionáveis; matriz de campos proibidos.

### PEN-046 — Zona de horário operacional

- **Prioridade:** P1
- **Bloqueia:** agendamentos, campanhas e publicações
- **Questão:** o ambiente atual usa `America/Rio_Branco`, mas a localização e a zona oficial do time não foram confirmadas.
- **Recomendação:** tornar a zona uma configuração institucional e armazenar instantes em UTC.

### PEN-047 — Acessibilidade e navegadores suportados

- **Prioridade:** P1
- **Bloqueia:** aceite de UX
- **Questão:** as fontes pedem acessibilidade e navegadores modernos, sem versão-alvo.
- **Recomendação:** adotar WCAG 2.2 nível AA e duas versões estáveis mais recentes de Chrome, Edge, Firefox e Safari, validando a realidade do público.

### PEN-048 — Custos e orçamento

- **Prioridade:** P1
- **Bloqueia:** escolha de produção
- **Questão:** não há orçamento para domínio, infraestrutura, e-mail, armazenamento, gateway, observabilidade, backup e manutenção.
- **Recomendação:** definir faixas de usuários, arquivos, pedidos e mensagens; solicitar cotações e reservar custo operacional recorrente.

## 10. Contratos e qualidade

### PEN-049 — Paginação, concorrência e exportações

- **Prioridade:** P1
- **Bloqueia:** estabilização dos contratos de listas, alterações administrativas e relatórios das fases correspondentes
- **Questão:** não foram aprovados cursor versus offset, campos/versionamento para concorrência otimista, formatos de exportação, limites e processamento de relatórios grandes.
- **Recomendação:** decidir por perfil de consulta e volume medido; exigir proteção contra sobrescrita silenciosa em recursos críticos; definir formatos, minimização, expiração e geração síncrona/assíncrona antes de liberar exportações.

### PEN-050 — Metas de desempenho, capacidade e rate limiting

- **Prioridade:** P1
- **Bloqueia:** aceite não funcional e produção
- **Questão:** faltam volumes esperados, orçamento de página/API, metas de latência, carga concorrente e limites por rota, ator e risco.
- **Recomendação:** medir a linha de base da fase, aprovar cenários e SLOs verificáveis e então configurar limites defensivos sem presumir um único valor para todas as operações.

### PEN-051 — Cobertura e ferramentas de teste

- **Prioridade:** P1
- **Bloqueia:** definição completa do gate de qualidade das fases funcionais
- **Questão:** não foram aprovados percentuais de cobertura, ferramentas de E2E, acessibilidade, contrato, carga e segurança, política de snapshot visual ou uso de teste de mutação.
- **Recomendação:** manter cobertura orientada a risco e casos positivos/negativos obrigatórios para finanças, permissões e transições; estabelecer linha de base antes de qualquer percentual global e aprovar ferramentas por fase.

### PEN-052 — Estorno de venda de parceiro já repassada

- **Prioridade:** P2
- **Bloqueia:** nada; afeta a conciliação com parceiros
- **Questão:** quando um pedido com item já repassado (repasse pago) é estornado, o valor pago ao parceiro precisa ser recuperado. Hoje isso é feito manualmente por ajuste negativo motivado no próximo repasse.
- **Recomendação:** listar automaticamente, na criação do repasse, os itens repassados e depois estornados como sugestão de ajuste; combinar com o parceiro prazo e forma de devolução.
- **Situação:** resolvida em 2026-11-11 com a recomendação (`DT-111`) para pedido estornado ou cancelado por inteiro. Devolução parcial continua como ajuste manual, porque o pedido não registra qual item voltou; prazo e forma de devolução quando não houver novo repasse seguem combinados com o parceiro. Ver seção 12.

### PEN-053 — Proteção de login por conta e enumeração de e-mails

- **Prioridade:** P1
- **Bloqueia:** produção
- **Questão:** o limite de tentativas é por IP (10/min). Um ataque distribuído contra uma conta específica não é freado, e o cadastro informa quando o e-mail já existe, o que permite descobrir quem tem conta.
- **Recomendação:** o MFA (`DT-037`) já neutraliza a adivinhação de senha nos perfis privilegiados; para as demais contas, adicionar atraso progressivo por conta após falhas seguidas e alerta ao titular. Para o cadastro, avaliar resposta neutra com confirmação por e-mail, que depende do provedor de e-mail (`PEN-042`).
- **Situação:** parcialmente resolvida em 2026-11-11 (`DT-109`): freio por conta com bloqueio crescente de 1 a 15 minutos depois de 5 falhas seguidas e aviso por e-mail ao titular. Continua aberta a enumeração pelo cadastro (o aviso de "e-mail já cadastrado"), que depende do envio real de e-mail (`PEN-042`, `PEN-064`).

### PEN-054 — Arquivos restritos acessíveis por `files.read.restricted`

- **Prioridade:** P2
- **Bloqueia:** segregação fina de funções
- **Questão:** `GET /media/:id` libera qualquer arquivo não público a quem tem `files.read.restricted`, inclusive documentos confidenciais de parceiros, cuja rota dedicada exige `partner.documents.read`. Hoje só administrador e diretoria têm as duas permissões, então não há exposição efetiva.
- **Recomendação:** exigir a permissão de domínio do arquivo (classificação ou vínculo) também em `/media/:id` antes de distribuir permissões a papéis customizados.
- **Situação:** resolvida em 2026-11-11 com a recomendação (`DT-110`). Ver seção 12.

### PEN-055 — Dependências recém-publicadas

- **Prioridade:** P2
- **Bloqueia:** nada
- **Questão:** as correções de segurança de `multer` 2.5.0 e `body-parser` 2.4.0 foram publicadas em 2026-10-22, três dias antes da adoção.
- **Recomendação:** reexecutar `npm audit` e conferir os avisos dos mantenedores antes da homologação; automatizar o `npm audit` no CI.

## 10.1 Correção de telas (`docs/29-CORRECAO-DE-TELAS.md`)

### PEN-056 — Documento de pessoa física somente CPF

- **Prioridade:** P1
- **Bloqueia:** `COR-003`, `COR-016`
- **Questão:** o responsável decidiu em 2026-10-25 que o campo de documento passa a aceitar só CPF (`000.000.000-00`), sem RG. Falta definir: (a) se o CPF vira obrigatório para atletas; (b) o que fazer com atletas sem CPF (estrangeiros, crianças ainda sem CPF); (c) o tratamento dos documentos já gravados que não são CPF válido.
- **Recomendação:** manter o CPF opcional; quando preenchido, validar os dígitos verificadores. Não apagar nem converter os documentos atuais: listar os inválidos e marcá-los para revisão pela diretoria. A mudança vai para `CHANGELOG.md` e para uma decisão técnica, porque altera o que o sistema aceita.
- **Impacto:** formulário de atleta (cadastro, edição e conversões), validação da API, migração de dados.
- **Situação:** resolvida em 2026-10-25 com a recomendação (`DT-040`). Ver seção 12.

### PEN-057 — Telefone fixo

- **Prioridade:** P2
- **Bloqueia:** `COR-004`
- **Questão:** o padrão decidido é `(00) 00000-0000` (celular, 11 dígitos). Parceiros, profissionais e o contato do time podem ter telefone fixo (10 dígitos), que não cabe nesse padrão.
- **Recomendação:** pessoas físicas (atleta, responsável, emergência, interessado, inscrição, conta, pedido) só celular; parceiro, profissional e contato do time aceitam também fixo, `(00) 0000-0000`.
- **Impacto:** validação compartilhada de telefone e migração dos telefones gravados.
- **Situação:** resolvida em 2026-10-25 com a recomendação (`DT-040`). Ver seção 12.

### PEN-058 — Novas imagens: capa de evento, capa de parceiro e logo do parceiro nos produtos

- **Prioridade:** P2
- **Bloqueia:** `COR-011` (parte com banco), `COR-013`, `COR-014`
- **Questão:** os pedidos exigem campos novos (`Event.coverMediaFileId`, capa do parceiro) e a inclusão da logo do parceiro na resposta pública de produtos. São funcionalidades fora das fases 0 a 8 do roadmap e precisam de aprovação explícita.
- **Recomendação:** aprovar as três, reutilizando o fluxo de upload público da capa de notícia (PNG, JPG ou WebP até 5 MB, tipo real conferido no servidor). As imagens são públicas e não podem conter dados pessoais além do que o parceiro autorizar.
- **Impacto:** migração Prisma, endpoints de upload, telas do painel e do site, testes de upload.
- **Situação:** resolvida em 2026-10-25 (`DT-041`). Ver seção 12.

### PEN-059 — Testes de integração gravam no banco de desenvolvimento

- **Prioridade:** P1
- **Bloqueia:** `COR-001`; confiabilidade da avaliação visual do site
- **Questão:** os testes de integração usam o mesmo `DATABASE_URL` do desenvolvimento e não apagam o que criam. Em 2026-10-25 o banco local tinha 16 equipes, das quais 14 criadas por teste ("Feminino 1792…"), além de produtos e remessas de teste que aparecem no site como reais ("Camisa jogo 93ef3", "Remessa 50202").
- **Recomendação:** banco próprio para testes (`DATABASE_URL_TEST`), recriado a cada execução e recusado se for igual ao de desenvolvimento; script de limpeza do banco de desenvolvimento por exclusão lógica, sem tocar em registros financeiros confirmados.
- **Impacto:** configuração do Jest de integração, `README.md`, `docs/14-TESTES.md`, CI.
- **Situação:** resolvida em 2026-10-25 (`DT-038`). Ver seção 12.

### PEN-060 — Efeito de inativar ou suspender atleta sobre mensalidades, plano e vínculos

- **Prioridade:** P1
- **Bloqueia:** `COR-018`
- **Questão:** hoje Inativo e Suspenso só impedem novas mensalidades. As mensalidades em aberto, o plano vigente e os vínculos com equipes continuam como estavam. Não há regra documentada sobre o que deve acontecer.
- **Recomendação:** não automatizar sem decisão. Mostrar no diálogo de mudança de status o que está pendente e oferecer, como opções marcáveis, cancelar mensalidades futuras sem pagamento, encerrar o plano e encerrar os vínculos, com o mesmo motivo e auditoria. Mensalidades com pagamento nunca são canceladas por essa ação.
- **Impacto:** domínio esportivo e financeiro, diálogo de status, testes de transição.
- **Situação:** resolvida em 2026-10-25 com a recomendação (`DT-042`). Ver seção 12.

### PEN-061 — Faixa etária da categoria

- **Prioridade:** P3
- **Bloqueia:** `COR-019`
- **Questão:** a categoria tem idade mínima e máxima, mas o vínculo do atleta não confere a idade. Não está definido se a faixa é informativa ou obrigatória.
- **Recomendação:** aviso com confirmação, sem bloqueio, porque atletas podem jogar fora da faixa por decisão técnica.
- **Impacto:** vínculo de atleta (serviço e tela).
- **Situação:** resolvida em 2026-10-25 com a recomendação (`DT-042`). Ver seção 12.

### PEN-062 — Foto de perfil do atleta e elenco público por categoria

- **Prioridade:** P2
- **Bloqueia:** nova funcionalidade pedida pelo responsável em 2026-10-25
- **Questão:** o atleta poderá enviar foto de perfil e escolher se ela é pública. No site, a página do time mostraria as categorias e, em cada uma, os atletas com foto, nome e posição. Há atletas menores de idade: pela LGPD (art. 14), publicar a imagem de criança ou adolescente exige consentimento específico de um dos pais ou responsável. Falta decidir quem consente e quais dados aparecem.
- **Recomendação:** foto privada por padrão. Adulto escolhe publicar na Área do atleta. Para menor de 18, a publicação só vale com a ciência do responsável registrada pela diretoria (mesmo modelo de `guardianAcknowledged`), e o atleta ou o responsável pode retirar a qualquer momento. No site, mostrar só apelido ou primeiro nome e sobrenome abreviado, foto e posição; nunca idade, data de nascimento ou contato. Foto em `MediaFile` público otimizada (`DT-039`), com remoção ao retirar o consentimento.
- **Impacto:** modelo do atleta (foto, consentimento e auditoria), Área do atleta, ficha no painel, página pública do time, `docs/13-SEGURANCA-E-LGPD.md`.
- **Situação:** resolvida em 2026-10-25 (`DT-044`). Ver seção 12.

### PEN-063 — Cupom em produto de parceiro

- **Prioridade:** P3
- **Bloqueia:** nada (o cupom funciona nos produtos do Fênix)
- **Questão:** desconto em produto de parceiro muda a base da comissão e do repasse. Não está definido quem paga o desconto: o time, o parceiro ou os dois.
- **Decisão provisória:** o cupom não se aplica a produto de parceiro (`DT-045`); o carrinho mostra isso e o painel avisa na escolha de produtos.
- **Recomendação:** manter assim até haver acordo comercial. Se o time quiser oferecer desconto em produto de parceiro, registrar no contrato quem absorve o desconto e calcular o repasse sobre o valor cheio (time paga) ou sobre o valor com desconto (parceiro divide).
- **Impacto:** regras de cupom, cálculo de comissão (`splitCommission`) e repasses.

### PEN-064 — Envio real de e-mail e WhatsApp

- **Prioridade:** P1
- **Bloqueia:** envio real dos avisos (o sistema funciona em modo de teste)
- **Questão:** o clube precisa contratar o provedor de e-mail e a conta na WhatsApp Business Platform da Meta, aprovar o modelo de mensagem `fenix_aviso` (passo a passo em `docs/15`) e decidir se o número do clube continua no aplicativo WhatsApp Business (recurso de coexistência) ou passa só para a API. Também não está definido se o lembrete de mensalidade de atleta menor sem conta deve ir ao telefone do responsável, que hoje não deu consentimento no sistema.
- **Recomendação:** usar o mesmo número do clube com coexistência, para a diretoria continuar respondendo pelo aplicativo; lembrete ao responsável só depois de coletar o consentimento dele no cadastro do atleta; ativar depois o webhook de status da Meta para marcar entregas e leituras.
- **Impacto:** `DT-048`, custos por mensagem da Meta, inventário de operadores (`docs/13`) e `PEN-042`.

### PEN-065 — Registros de arquivo sem o arquivo no banco de desenvolvimento

- **Prioridade:** P3
- **Bloqueia:** nada (só o banco de desenvolvimento)
- **Questão:** a conferência de `npm run storage:migrate -- --simular` encontrou 64 registros em `media_files` sem o arquivo em disco. São anexos dos testes antigos que gravavam no banco de desenvolvimento (`recibo.png`, `pix.png`, `comprovante.png`…), antes do banco de testes isolado (DT-038). Nenhum está ligado a produto, notícia ou foto de perfil em uso. Os 10 envios reais estão íntegros.
- **Recomendação:** não migrar esses registros para o S3; se quiser limpar, rodar a limpeza de dados de teste ou apagá-los do banco de desenvolvimento. Em produção a situação não existe.
- **Impacto:** nenhum para o site; a migração para o S3 informa e pula esses registros.

### PEN-066 — Etapa 9 interrompida (E2E, logs e métricas, estilos inline)

- **Prioridade:** P1
- **Bloqueia:** conclusão da Etapa 9 (`docs/16`)
- **Questão:** a etapa foi pausada a pedido do responsável em 27/10/2026. Estado deixado:
  - **E2E (R-10):** estrutura pronta em `e2e/` (`npm run e2e` recria o banco `<dev>_e2e`, compila o site e roda no Edge em 390 px e 1280 px). **Em 2026-10-28 todos os 56 testes (28 em cada tamanho) passam**: rolagem lateral do `/admin` no celular corrigida (DT-072), seletor de "Notícias do clube" ajustado e clique em "Adicionar ao carrinho" agora espera a página carregar (o clique antes do React assumir o botão se perdia).
  - **Logs e métricas (R-07):** concluído em 2026-11-01: testes de `Metrics`, `JsonLogger`, registro de acesso e da rota `/api/v1/metrics`; variáveis no `.env.example`; `DT-086`; `docs/15` §11.1.
  - **Estilos inline (R-09):** concluído em 2026-11-01: 165 dos 247 trocados por classes utilitárias (`DT-087`); os 82 restantes são calculados ou únicos e saem aos poucos, na tela corrigida.
- **Recomendação:** R-07 e o registro de E2E e observabilidade (`DT-086`, `README`, `docs/COMO-EXECUTAR.md`) concluídos em 2026-11-01; R-09 concluído no mesmo dia (`DT-087`). **Etapa 9 concluída**; mover para Resolvidas depois da verificação.
- **Impacto:** `docs/16` (Etapa 9), `docs/17`, `CHANGELOG.md`, `.env.example`.
- **Situação:** resolvida em 2026-11-11 depois da verificação (`npm run check` verde). Ver seção 12.

### PEN-067 — Cartão: "sem juros" por produto no Mercado Pago

- **Prioridade:** P2
- **Bloqueia:** o "sem juros" por produto do pagamento com cartão (`DT-079`); o restante do cartão (até 12x com juros pagos pelo cliente) não depende disto
- **Questão:** o Mercado Pago só oferece "sem juros" para a conta inteira (painel dele) ou por "preço diferenciado" (`differential_pricing`), com códigos criados pela equipe comercial do Mercado Pago. Falta (1) o clube pedir esses códigos ao Mercado Pago, um por regra (ex.: "até 3x sem juros", "até 6x sem juros"), e (2) definir a regra do carrinho com produtos de regras diferentes.
- **Recomendação (já implementada em 2026-10-28, a confirmar):** cada produto escolhe uma regra cadastrada ("sem juros até N"); num carrinho misturado vale a **menor** regra entre os itens (o clube nunca paga juros que não ofereceu); sem código do Mercado Pago, o produto fica só "com juros". Falta confirmar com o Mercado Pago o nome do campo do código na criação do pagamento (`differential_pricing_id`) com as credenciais de teste.
- **Impacto:** `DT-079`, cadastro de produto, checkout e custos (o clube paga a taxa do parcelamento sem juros).

### PEN-068 — Confirmar a fonte dos títulos

- **Prioridade:** P2
- **Bloqueia:** aceite visual final; o sistema funciona com qualquer escolha
- **Questão:** `docs/12` recomendava Inter no texto e citava Montserrat como possibilidade nos títulos, sem aprovação. No acabamento visual de 2026-10-29 (`DT-080`), os títulos passaram a usar **Barlow Condensed** (condensada, como letreiro de camisa e placar), servida pelo próprio site, para afastar a aparência genérica.
- **Recomendação (já implementada, a confirmar):** manter Barlow Condensed nos títulos e Inter no texto. Ambas têm licença SIL Open Font License. Trocar é uma linha em `apps/web/app/layout.tsx` (token `--font-display`).
- **Impacto:** `DT-080`, `docs/12-IDENTIDADE-VISUAL.md`.

### PEN-069 — Abrangência dos eventos externos

- **Prioridade:** P2
- **Bloqueia:** nada; a implementação não limita a cidade
- **Questão:** o responsável quer noticiar o vôlei do mundo todo, mas ainda não sabe se a agenda de eventos externos fica restrita ao Acre e seus municípios.
- **Recomendação (adotada até confirmação):** cidade e estado livres no cadastro; a agenda mostra primeiro os eventos de Rio Branco e do Acre, com filtro "Acre" e "Outros lugares".
- **Impacto:** `DT-081`, agenda de eventos.

### PEN-070 — Erro 500 intermitente em `/api/v1/cart` nos testes ponta a ponta

- **Prioridade:** P2
- **Bloqueia:** nada; aconteceu 1 vez em 4 execuções de `affiliation.spec.ts` (computador) em 2026-10-30, e as 3 seguintes passaram
- **Questão:** o teste registrou "500 em /api/v1/cart". O log da API dos testes não é guardado, então a causa não foi confirmada. Hipótese: duas requisições simultâneas criando o carrinho do mesmo usuário (`cart.service.ts`, sem restrição de unicidade por usuário ativo).
- **Recomendação:** guardar o log da API nos testes ponta a ponta (`e2e/start.cjs`) e, se a hipótese se confirmar, tornar a criação do carrinho idempotente por dono.
- **Andamento (2026-11-01):** o log da API dos testes ponta a ponta passou a ser guardado em `var/e2e-logs/api.log` (JSON, com acesso e pilha dos erros). Na investigação apareceu um defeito real em `GET /api/v1/cart`: leituras simultâneas logo após entrar juntavam o carrinho de visitante várias vezes e dobravam as quantidades (reproduzido com 8 leituras: 4 itens em vez de 2). Corrigido: só a requisição que marca o carrinho de visitante como encerrado faz a junção; teste de integração em `phase4-store.int-spec.ts`. O 500 original não foi reproduzido; se voltar, o log mostrará o tipo do erro (hipótese restante: falta de conexão livre no banco sob carga, `P2024`).
- **Impacto:** loja (carrinho), testes ponta a ponta. As mensagens do carrinho e do pedido com "unidade(s)" e "disponível(is)" foram corrigidas em 2026-10-30.

### PEN-071 — Revisão jurídica de arrependimento e aceite versionado

- **Prioridade:** P0
- **Bloqueia:** publicação dos termos definitivos e ativação comercial sem informação jurídica revisada
- **Questão:** `DT-070` e a interface da loja (`apps/web/components/consumer-rights.tsx`) afirmam que itens personalizados não admitem arrependimento e contam o prazo a partir da entrega comprovada (ou da ativação para afiliação). A aplicação dessas condições e seu termo inicial devem ser conferidos à luz do CDC antes de serem publicados como regra; a documentação técnica reconhece que a exceção para personalizados não está expressa no texto legal. Além disso, o cadastro registra `termsAccepted: true`, mas não associa o evento a uma versão/hash dos termos e da política.
- **Recomendação:** assessoria jurídica validar os cenários de produto personalizado, afiliação, contrato e prazos; preservar e informar os direitos legais sem criar renúncia genérica. Até a aprovação, não tratar a redação atual da interface como interpretação jurídica definitiva. Definir versão/data/hash imutável, guardar qual versão foi aceita e apresentar a versão aplicável antes do aceite.
- **Impacto:** `docs/32-TERMOS-DE-USO.md`, `docs/33-POLITICA-DE-PRIVACIDADE.md`, `apps/web/components/consumer-rights.tsx`, cadastro, checkout e registro de aceite.
- **Andamento (01/11/2026):** aceite versionado implementado (`DT-089`): cada texto salvo nas configurações vira versão imutável com conteúdo e SHA-256; o cadastro guarda as versões aceitas e recusa versão desatualizada; termos e política mostram a versão em vigor. Falta definir se uma nova versão exige novo aceite de quem já tem conta. **Arrependimento em personalizados revisto em 01/11/2026 (`DT-095`, substitui `DT-093`):** com a jurisprudência dividida, o responsável decidiu que a diretoria pode recusar a desistência de itens personalizados, com motivo registrado e aviso destacado antes da compra; risco aceito, revisão do advogado recomendada. **Novo aceite em versão nova: decidido "sim" em 01/11/2026 e implementado (`DT-094`).** Resta da PEN-071 só a revisão jurídica dos textos finais dos documentos.
- **Andamento (04/12/2026):** textos finais propostos em `docs/juridico/` (01, 02 e 06), com as perguntas ao advogado sobre personalizados, garantia, afiliação e estorno (`DT-121`).

### PEN-072 — Fênix animada no Safari e no iPhone

- **Prioridade:** P3
- **Bloqueia:** nada; nesses navegadores fica a logo parada (`DT-098`)
- **Questão:** Safari e todos os navegadores de iPhone/iPad não mostram a transparência do WebM; hoje eles veem a logo parada.
- **Recomendação:** pedir à ferramenta que gerou a animação uma versão HEVC com transparência (`.mov`/`.mp4` "HEVC with alpha"); com o arquivo, basta acrescentar a segunda fonte no componente. GIF não serve: não tem transparência parcial (o brilho fica serrilhado) e sai maior que o WebM.
- **Impacto:** `apps/web/components/phoenix-motion.tsx`, `apps/web/lib/phoenix-motion.ts`, `apps/web/public/brand/animacoes/`.

### PEN-073 — Prestação de contas: guarda, nomes e assinatura

- **Prioridade:** P2
- **Bloqueia:** nada; a prestação de contas funciona (`DT-103`)
- **Questão:** o documento emitido é permanente e guarda o nome de quem emitiu, de quem assina e, quando a diretoria marca, de quem recebeu (treinador, ajudante). Falta definir com a assessoria jurídica a base legal (obrigação de prestar contas da associação, estatuto), o prazo de guarda e se o estatuto exige forma própria (aprovação em assembleia, conselho fiscal, assinatura de cargos específicos).
- **Recomendação:** manter como está (nomes de quem recebeu só quando marcado; entradas sem nomes); conferir no estatuto quem precisa assinar e com que periodicidade; se o estatuto exigir, acrescentar depois a assinatura eletrônica ou o registro da aprovação.
- **Impacto:** `apps/api/src/modules/accountability/`, `docs/13-SEGURANCA-E-LGPD.md`, política de privacidade.
- **Situação:** decidido em 2026-11-09 manter como está (nomes de quem recebeu só quando marcado; a diretoria escolhe quem assina) (`DT-104`). Resta a conferência do estatuto e do prazo de guarda pela assessoria jurídica.

### PEN-074 — Seletivas, cartão e carteirinha: pontos a confirmar

- **Prioridade:** P3
- **Bloqueia:** nada
- **Questão:** (a) seletiva lotada sai do destaque em Eventos junto com a encerrada, porque não aceita inscrição (`DT-099`); (b) sem seletiva aberta, o botão "Quero jogar no Fênix" do Início leva à agenda, onde não há convite (o convite com "Deixar meu contato" fica na página Times); (c) mensalidade paga em parte continua suspendendo a carteirinha até ser quitada (`DT-101`); (d) comprovante de pagamento ainda em análise não libera a carteirinha até a diretoria confirmar.
- **Recomendação:** manter (a), (c) e (d); para (b), mostrar em Eventos o convite "Deixe seu contato" quando não houver seletiva aberta, se o comprador quiser.
- **Impacto:** `apps/web/components/tryout-highlight.tsx`, `apps/web/app/(site)/page.tsx`, `apps/api/src/modules/cards/domain/card-rules.ts`.
- **Situação:** resolvida em 2026-11-09 (`DT-104`). Ver seção 12.

### PEN-075 — Texto inicial das regras do fórum

- **Prioridade:** P3
- **Bloqueia:** nada; o fórum usa o texto inicial até a diretoria escrever o seu (`DT-108`)
- **Questão:** as regras de `/forum/regras` começam com um texto escrito pelo sistema (respeito, sem discriminação, privacidade, menores de idade, assunto, verdade, e como funcionam advertência e suspensão). Ele não foi aprovado pela diretoria nem revisado pela assessoria jurídica; também falta definir por quanto tempo guardar advertências e suspensões antigas.
- **Recomendação:** a diretoria revisa e salva o texto em Painel → Fórum antes de divulgar o fórum; guardar o histórico enquanto a conta existir, junto com a moderação (`DT-035`), até a definição de retenção da `PEN-073`.
- **Impacto:** `apps/api/src/modules/content/domain/forum-sanctions.ts`, `docs/13-SEGURANCA-E-LGPD.md`, política de privacidade.

### PEN-076 — Testes ponta a ponta no CI

- **Prioridade:** P2
- **Bloqueia:** nada; os testes ponta a ponta rodam localmente com `npm run e2e`
- **Questão:** o CI roda formatação, lint, tipos, testes unitários, integração, build e smoke, mas não os ponta a ponta. O preparo do E2E (`e2e/env.cjs`) lê `DATABASE_URL` e os segredos de sessão e cifra do `.env`, que não existe no CI, e usa o Edge (`E2E_CHANNEL`, padrão `msedge`). Um job novo não pôde ser testado no GitHub a partir do ambiente local em 2026-11-11.
- **Recomendação:** job separado, depois do de qualidade, com segredos de teste gerados na hora (nunca reais) em variáveis de ambiente, `E2E_CHANNEL=chromium` e `npx playwright install --with-deps chromium`, guardando `var/e2e-logs` e o relatório do Playwright como artefatos na falha.
- **Impacto:** `.github/workflows/ci.yml`, `e2e/env.cjs`, `docs/14-TESTES.md`, `docs/15-DEPLOY-E-INFRAESTRUTURA.md`.

### PEN-077 — Serviços muito grandes na API

- **Prioridade:** P3
- **Bloqueia:** nada; afeta a manutenção
- **Questão:** a análise de 2026-11-11 encontrou serviços com mais de 1.300 linhas: `store/application/orders.service.ts` (2.309), `member-cards/application/cards.service.ts` (1.492), `finance/application/fees.service.ts` (1.486), `store/application/catalog.service.ts` (1.394). Arquivos assim juntam assuntos diferentes (no de pedidos: checkout, pagamento, cancelamento, retirada e entrega) e tornam cada mudança mais arriscada. Eles não foram divididos na mesma rodada porque a divisão é só de organização, sem ganho para quem usa o site, e mexe em serviços que outros módulos chamam por dentro das transações (`OrdersService.systemCancelInTx`, `markReadyInTx`, `markPickedUpInTx`, usados pelas remessas).
- **Recomendação:** dividir aos poucos, quando o módulo for alterado por outro motivo, começando pelo `orders.service.ts`: extrair serviços por assunto (checkout, pagamentos do pedido, cancelamento e estorno, retirada) mantendo o `OrdersService` como fachada com os mesmos métodos públicos, para os outros módulos não mudarem. Cada extração em commit próprio, com `npm run check`, `npm run test:integration` e `npm run e2e` verdes.
- **Impacto:** `apps/api/src/modules/store`, `member-cards`, `finance`; nenhum contrato de API.
- **Situação:** resolvida em 2026-11-12 a pedido do responsável (`DT-114`): os quatro serviços divididos por assunto, com a classe original como fachada. Ver seção 12.
### PEN-079 — Uso de imagem nas transmissões ao vivo

- **Prioridade:** P1
- **Bloqueia:** transmitir jogos com atletas menores sem autorização (a funcionalidade está pronta, `DT-117`)
- **Questão:** a transmissão mostra a imagem e a voz de atletas, inclusive crianças e adolescentes, e a gravação fica pública no YouTube. O sistema não coleta autorização de uso de imagem; também não está definido o que fazer com gravações antigas quando um atleta sai do time ou o responsável retira a autorização, nem como a política de privacidade deve citar o YouTube (player e gravações).
- **Recomendação:** a assessoria jurídica define o termo de autorização de uso de imagem (dos responsáveis, para menores) e se ele entra no cadastro do atleta; até lá, a diretoria só transmite com autorização assinada fora do sistema (o painel lembra disso). Gravações podem ficar como "não listadas" no YouTube quando houver menor. Atualizar a política de privacidade (`docs/33`) com o YouTube como operador do vídeo.
- **Impacto:** `docs/13` (crianças e adolescentes), `docs/33`, cadastro do atleta, `apps/web/app/admin/ao-vivo`.

### PEN-080 — Cópias de documentos no Google Drive (LGPD)

- **Prioridade:** P1
- **Bloqueia:** salvar relatórios com dados pessoais e comprovantes no Drive em produção sem orientação jurídica (a funcionalidade está pronta, `DT-118`)
- **Questão:** relatórios e comprovantes podem ter dados pessoais (nomes, valores, CPF em recibos). No Drive, o acesso depende do compartilhamento da pasta, fora das permissões do sistema; o Google armazena fora do Brasil (transferência internacional); apagar, corrigir ou anonimizar algo no sistema não alcança a cópia. Falta definir base legal, prazo de guarda das cópias, quem pode acessar a pasta e como atender pedido de titular sobre elas. Comprovantes anexados a pagamentos de mensalidade (enviados por atletas) ficaram de fora do botão; só os do Caixa entram.
- **Recomendação:** usar uma conta Google do clube (não pessoal), com verificação em duas etapas, e compartilhar as pastas só com a diretoria; para pedidos de titular, procurar o arquivo pelo nome e data na tela "Documentos salvos" e apagar a cópia no Drive manualmente; revisar o prazo de guarda junto com o da prestação de contas (`PEN-073`); incluir o Google na política de privacidade (`docs/33`) e no inventário de operadores. Avaliar depois se os comprovantes de mensalidade devem entrar.
- **Impacto:** `docs/13`, `docs/33`, `apps/api/src/modules/drive`, `PEN-073`.

### PEN-081 — Credenciais do Google para o Drive

- **Prioridade:** P2
- **Bloqueia:** envio real ao Google Drive (o sistema funciona em modo de teste fora de produção e desligado em produção)
- **Questão:** o clube precisa de uma conta Google própria, criar o projeto no Google Cloud com a Drive API, a tela de permissão OAuth (escopo `drive.file`) publicada e o cliente OAuth "Aplicativo da Web" com o endereço de retorno do painel (passo a passo em `docs/15`). Não está definido qual conta Google será a do clube.
- **Recomendação:** criar uma conta institucional do clube (não a de uma pessoa da diretoria), com verificação em duas etapas e acesso de pelo menos duas pessoas da diretoria, e usá-la tanto no Google Cloud quanto na conexão do Drive. Publicar o app para produção, porque em modo "teste" o acesso expira a cada 7 dias.
- **Impacto:** `DT-118`, `docs/15`, `.env` de produção (`DRIVE_DRIVER`, `GOOGLE_*`).

### PEN-082 — Revisão jurídica do termo de uso de imagem

- **Prioridade:** P1
- **Bloqueia:** usar o termo de autorização de uso de imagem com atletas reais (a funcionalidade está pronta, `DT-119`)
- **Questão:** o texto-modelo do termo foi escrito pelo sistema com base na Constituição (art. 5º, X e XXVIII, "a"), no Código Civil (art. 20), no ECA (arts. 17 e 18) e na LGPD (arts. 7º, 8º, 14, 18 e 33), mas não foi revisado por advogado. Precisam de confirmação: a identificação do clube como controlador (ainda sem CNPJ, `PEN-006`); o prazo de 30 dias para retirar conteúdos depois da retirada da autorização; se a autorização dada pelo responsável continua depois dos 18 anos; o pedido de CPF de quem assina no papel; a relação com o ECA Digital (Lei 15.211/2025, `PEN-010`). Também falta decidir se a autorização do elenco público (`DT-044`) e a da foto do time (`DT-081`) passam a depender do termo novo.
- **Recomendação:** levar o texto de Configurações → Termo de uso de imagem ao advogado do clube e publicar a versão revisada (vira a versão 2; quem assinou a 1 continua com a 1 até assinar de novo). Até lá, usar o termo só como rascunho e transmitir apenas com autorização assinada.
- **Impacto:** `apps/api/src/modules/image-consent/domain/image-consent-rules.ts` (`DEFAULT_IMAGE_TERM`), `docs/13`, `docs/33`, elenco público.
- **Andamento (04/12/2026):** proposta da versão 2 do termo, com o que mudou e dez perguntas ao advogado, em `docs/juridico/03-termo-de-autorizacao-de-uso-de-imagem-e-voz.md`; o formulário para imprimir ganhou a assinatura do atleta de 16 ou 17 anos junto com o responsável, a confirmar (`DT-121`).

### PEN-083 — Comprovante de pagamento com mais de um titular no Drive

- **Prioridade:** P3
- **Bloqueia:** nada; afeta só a busca por pessoa em pedido de titular
- **Questão:** um pagamento pode quitar mensalidades de mais de um atleta (irmãos). Ao salvar o comprovante no Drive, o sistema liga a cópia a um só atleta; comprovantes do Caixa não têm titular. No pedido de titular do outro atleta, o filtro por pessoa não mostra essa cópia. Encontrado na revisão de código de 2026-12-04.
- **Recomendação:** ligar a cópia a todos os atletas do pagamento (tabela de titulares por envio) ou, mais simples, marcar a cópia como "vários titulares" para conferência manual. Até lá, procurar também pelo nome do arquivo.
- **Impacto:** `google_drive_uploads`, `DT-120`, `FeesService.paymentAthlete`.

### PEN-084 — Next.js 16.4.2 com vulnerabilidade conhecida bloqueia o build do E2E

- **Prioridade:** P1
- **Bloqueia:** `npm run e2e` (o `next build` da preparação para antes de qualquer teste); o `npm run build` também para às vezes e passa ao repetir
- **Questão:** em 2026-12-07 o `next build` passou a parar com `SecurityFatalError: Your version of Next.js is affected by a known security vulnerability`, recomendando atualizar o Next.js. No `npm run build` a repetição seguinte passou; no `npm run e2e` parou nas três tentativas (evidência: saída de `npm run e2e`, linha "Build error occurred / Error [SecurityFatalError]", sem nenhum teste executado). Por isso o link "Voltar" (`DT-122`) foi validado por formatação, lint, tipos, testes unitários (incluindo o que varre as 108 páginas), integração, build e capturas de tela, mas não pelo E2E.
- **Recomendação:** atualizar o Next.js para a versão corrigida indicada pelo aviso (`next upgrade`), rodar `npm run check` e `npm run e2e` e registrar a mudança de versão como decisão técnica (feito: `DT-123`).
- **Impacto:** `apps/web/package.json`, `package-lock.json`, CI.

### PEN-085 — E2E do tempo real no Caixa esbarra no limite de conexões por pessoa

- **Prioridade:** P2
- **Bloqueia:** `npm run e2e` verde; o sistema em uso não é afetado de forma conhecida
- **Questão:** na suíte completa, o teste "equipe vê o cadastro novo no Caixa sem recarregar" (`e2e/tests/realtime.spec.ts:49`) falha nos dois tamanhos de tela: a conexão `/api/v1/me/events` da diretoria recebe 429 `TOO_MANY_STREAMS` (limite de 8 por pessoa, `MAX_STREAMS_PER_USER` em `apps/api/src/modules/realtime/realtime.module.ts`) e a tela fica em "Sem atualização automática. Reconectando…". Rodado sozinho, o teste passa. Falha igual na `origin/dev` de antes da junção de 2026-12-07 (`86f9d2f`, com o Next.js 16.4.6 só para o build rodar): o problema é anterior à junção. Evidência: trace do Playwright com as respostas 429 e o contexto da página no erro.
- **Recomendação:** conferir se a API solta a vaga quando o navegador fecha a conexão que passa pelo proxy do Next.js (`rewrites` para `/api/v1`); se a vaga só sai no fim da vida da conexão (10 min), liberar no fechamento do lado do proxy ou contar conexões por sessão em vez de por pessoa. Até lá, a suíte E2E tem essas duas falhas conhecidas.
- **Impacto:** `apps/api/src/modules/realtime`, `apps/web/next.config.ts`, `e2e/tests/realtime.spec.ts`.

## 11. Critério de resolução

Ao resolver uma pendência:

1. registrar decisão e aprovador;
2. atualizar requisitos, regras, modelo, fluxos e testes afetados;
3. adicionar ou atualizar a decisão em `docs/17-DECISOES-TECNICAS.md`;
4. mover a entrada para uma seção “Resolvidas”, sem apagar o histórico;
5. atualizar `CHANGELOG.md`.

## 12. Resolvidas

As entradas acima permanecem como histórico da questão original. As decisões abaixo foram tomadas em 2026-10-18 pelo responsável único do projeto (Product Owner e responsável técnico, financeiro, de privacidade e de segurança até nova designação), que delegou ao agente de desenvolvimento as decisões técnicas e a adoção das recomendações já documentadas.

| Pendência | Decisão | Aprovador | Registro |
|---|---|---|---|
| PEN-001 | Documentos de `docs/` aprovados como baseline v1.2; o PDF continua como origem rastreável. | Responsável do projeto | `DT-021` |
| PEN-002 | Há um único responsável por todas as áreas até nova designação. Alçadas que exigiriam segregação de funções ficam como permissões separáveis, prontas para distribuição futura. | Responsável do projeto | `DT-021` |
| PEN-004 | Paleta oficial derivada do brasão enviado pelo responsável: `#CD151D` (vermelho), `#9E0F16` (vermelho escuro), `#0B0613` (preto) e branco. | Responsável do projeto | `12-IDENTIDADE-VISUAL.md` |
| PEN-007 | Matriz adotada conforme `05-PERFIS-E-PERMISSOES.md` com papéis de sistema `admin`, `board` (diretoria), `athlete` e `user`; negação por padrão. | Delegada | `DT-022` |
| PEN-008 | Cadastro livre cria conta `user` ativa; atleta, diretoria e administrador são atribuídos somente por administrador e auditados. Interessado/inscrição não criam acesso automaticamente. Verificação de e-mail não bloqueia o login nesta versão. | Responsável do projeto | `DT-022` |
| PEN-010 | Revisto em 01/11/2026 (`DT-088`, `DT-092`): cadastro pelo site só para maiores de 18 anos; conta de atleta menor só criada pela diretoria, para atleta do time, com declaração assinada pelo responsável; essa conta não participa do fórum e fica com perfil privado até os 18. **O texto do modelo de declaração (`/imprimir/declaracao-responsavel/:id`) e a coleta do documento do responsável precisam de revisão jurídica.** Antes: conta própria exigia declaração de idade mínima de 12 anos; atleta menor de 18 exige nome e telefone do responsável; atleta menor de 12 só é cadastrado pela diretoria com registro de ciência do responsável. **Revisão jurídica recomendada antes de dados reais.** | Responsável do projeto | `DT-026`, `DT-088`, `DT-092` |
| PEN-013 | Access token de 15 min em memória; refresh opaco rotativo de 30 dias em cookie `HttpOnly`/`SameSite=Strict`, com hash no banco, revogação e detecção de reuso; rate limiting nas rotas de autenticação. MFA administrativo permanece pendente antes da produção. | Delegada | `DT-022` |
| PEN-018 | Sem multa ou juros automáticos; descontos e isenções são manuais e motivados; valor da cobrança é preservado. | Responsável do projeto | `DT-027` |
| PEN-019 | Pagamentos parciais permitidos; cobrança fica `PARTIALLY_PAID` até a soma confirmada atingir o valor e então `PAID`; excedente é recusado. Confirmação é idempotente. | Responsável do projeto | `DT-027` |
| PEN-021 | BRL e arredondamento comercial em duas casas; escala conforme schema. | Delegada | `DT-006` |
| PEN-020 | Parcialmente resolvida: plano de contas provisório semeado (receitas, despesas, transferências e categorias de sistema); validação contábil pendente. | Delegada | `DT-030` |
| PEN-022 | Saldo inicial como lançamento único e auditado por conta. | Delegada | `DT-030` |
| PEN-023 | Fechamento por conta e período; bloqueio de datas fechadas; reabertura com permissão e motivo. Periodicidade fica a critério da diretoria. | Delegada | `DT-030` |
| PEN-024 | Transferência com duas pernas vinculadas; estorno e reembolso como novos lançamentos vinculados. | Delegada | `DT-030` |
| PEN-025 | Parcialmente resolvida: contas a pagar/receber com competência, vencimento, quitação e cancelamento; recorrência e parcelamento ficam para evolução. | Delegada | `DT-030` |
| PEN-027 | Reserva no checkout, saída efetiva no pagamento confirmado, expiração configurável (72 h). | Delegada | `DT-031` |
| PEN-028 | Checkout de visitante permitido com dados mínimos; retirada combinada com o time; frete fora do escopo atual. | Delegada | `DT-031` |
| PEN-029 | Estoque e SKU na variação; preço por variação; promoção simples (sem período); limite por comprador; preço congelado no item. | Delegada | `DT-031` |
| PEN-031 | Máquina de estados de remessa, extensão por reabertura, configuração imutável após encomenda e relatório conferível. Reabertura após encomenda não é permitida (cancelar e criar nova). | Delegada | `DT-032` |
| PEN-032 | Parcialmente resolvida: cobrança antes da encomenda, mínimo pago verificado, estorno vinculado. Em 01/11/2026 o responsável decidiu devolução de 100% sem crédito na loja; forma e prazo informados em cada remessa. | Delegada; responsável do projeto | `DT-032`, `docs/35` |
| PEN-034 | Parcialmente resolvida: aprovação exige vigência; venda e publicação só dentro da vigência; documentos confidenciais com acesso auditado. Textos contratuais, tributação e responsabilidades seguem com o responsável. | Delegada | `DT-033` |
| PEN-035 | Comissão percentual, fixa por unidade ou nenhuma, com sobreposição por produto e snapshot no item; repasse agrupado, aprovado e pago com saída única no Caixa. Documento fiscal fica fora do sistema. | Delegada | `DT-033` |
| PEN-036 | Parceiro sem login nesta versão; a diretoria opera; o profissional recebe e-mail de confirmação e cancelamento. | Delegada | `DT-033` |
| PEN-037 | Parcialmente resolvida: agendamento manual por horários livres, confirmação pela diretoria, cancelamento com motivo, realizado/ausência; antecedência mínima, recorrência e avaliações continuam abertas. | Delegada | `DT-033` |
| PEN-038 | Notícia é a fonte única; página inicial e comunicados do fórum são canais sobre a mesma linha; evento e seletiva relacionados por referência. | Delegada | `DT-034` |
| PEN-039 | Parcialmente resolvida: fórum com participação de contas ativas autenticadas, visibilidades pública/membros/diretoria, moderação motivada e auditada, exclusão lógica e limites antiabuso. Política publicada de convivência, SLA e recurso continuam com o responsável. | Delegada | `DT-034` |
| PEN-040 | Resolvida em 2026-10-26: avisos no painel sempre; e-mail e WhatsApp por finalidade, à escolha da pessoa, com os padrões da recomendação; WhatsApp só com consentimento auditado e revogável; provedores reais dependem de `PEN-064`. | Responsável do projeto | `DT-034`, `DT-048` |
| PEN-047 | Parcialmente resolvida: revisão da Fase 8 confirmou idioma, atalho para o conteúdo, foco visível, movimento reduzido, rótulos associados e contraste AA dos tokens (mínimo 5,64:1). Teste com leitor de tela e navegadores-alvo segue pendente. | Delegada | `DT-035` |
| PEN-049 | Parcialmente resolvida: paginação por offset limitada; exportação CSV síncrona com período de até 2 anos, permissão própria e auditoria. Exportação assíncrona e concorrência otimista ficam para quando houver volume medido. | Delegada | `DT-035` |
| PEN-050 | Parcialmente resolvida: linha de base local medida (485 req/s, p95 até 89 ms nas rotas públicas) com `scripts/load-test.mjs`; metas de SLO e limites por rota em produção continuam com o responsável. | Delegada | `DT-035` |
| PEN-013 (MFA) | Decidido em 2026-10-20: login em duas etapas por aplicativo autenticador (TOTP) obrigatório para administrador e diretoria (quem acessa o painel). Implementado em 2026-10-25, com códigos de recuperação e redefinição auditada. | Responsável do projeto | `DT-037` |
| PEN-044 | Decidido em 2026-10-20: backup diário de madrugada, entre 01h e 03h (fuso do time); perda máxima aceitável de 1 dia de dados (RPO 24 h) e até 1 dia fora do ar (RTO 24 h). Retenção e teste periódico de restauração seguem a recomendação do runbook até a escolha do provedor. | Responsável do projeto | `15-DEPLOY-E-INFRAESTRUTURA.md` §10.1 |
| PEN-042 | Adiada pelo responsável em 2026-10-20: o sistema é um protótipo funcional em desenvolvimento; provedores serão escolhidos antes da homologação. | Responsável do projeto | — |
| PEN-043 | Web e API sob a mesma origem pública: o Next.js encaminha `/api/v1` para a API; CORS restrito à lista explícita. | Delegada | `DT-022` |
| PEN-013 (sessão) | Decidido em 2026-10-25: inatividade de 30 min e duração máxima de 12 h para perfis com permissão administrativa; 7 dias e 30 dias para contas comuns. Substitui o refresh de 30 dias prorrogável. | Responsável do projeto | `DT-036` |
| PEN-059 | Decidido em 2026-10-25: testes de integração em banco exclusivo `<banco>_test`, recriado a cada execução; limpeza auditada do banco de desenvolvimento (`npm run db:clean-test-data`); arquivos fora da pasta do projeto e `npm run backup`. | Responsável do projeto | `DT-038` |
| PEN-056 | Decidido em 2026-10-25: só CPF (`000.000.000-00`) para pessoa física, opcional, com dígitos verificadores; RG recusado. Documentos antigos não são apagados: a ficha mostra "precisa de revisão". | Responsável do projeto | `DT-040` |
| PEN-057 | Decidido em 2026-10-25 com a recomendação: pessoa física só celular `(00) 00000-0000`; contato de emergência, parceiro, profissional e contato do time aceitam também fixo `(00) 0000-0000`. | Responsável do projeto | `DT-040` |
| PEN-069 | Decidido em 2026-10-29: eventos externos de qualquer lugar, com cidade e estado livres; a agenda mostra primeiro Rio Branco e o Acre, com filtro "Acre" e "Outros lugares". | Responsável do projeto | `DT-081` |
| PEN-058 | Aprovado em 2026-10-25 pelo pedido do responsável: capa de evento, capa de parceiro e logo do parceiro nos produtos, no mesmo fluxo de imagem pública otimizada. | Responsável do projeto | `DT-041` |
| PEN-060 | Decidido em 2026-10-25 com a recomendação: ao inativar ou suspender, o diálogo mostra as pendências e oferece cancelar mensalidades do mês atual em diante sem pagamento, encerrar o plano e (só ao inativar) os vínculos, com o mesmo motivo e auditoria. Dívida de meses passados e mensalidade com pagamento nunca são canceladas. | Responsável do projeto | `DT-042` |
| PEN-061 | Decidido em 2026-10-25 com a recomendação: faixa etária da categoria gera aviso com confirmação, sem bloqueio. | Responsável do projeto | `DT-042` |
| PEN-028 | Entrega e frete decididos em 2026-10-27: retirada grátis ou entrega em Rio Branco com taxa por região, frete grátis opcional e comprovante de entrega (código, link do entregador, foto, "Recebi" e "Não recebi" em 3 dias). Visitante já compra desde a Fase 4. Implementação aguarda o "continue" do responsável. | Responsável do projeto | `DT-075` |
| PEN-062 | Decidido em 2026-10-25: foto de perfil para todos os usuários cadastrados (pedido do responsável), privada por padrão; perfil público por escolha da própria pessoa; menor de 18 ou sem nascimento só com autorização do responsável registrada pela diretoria (recomendação, LGPD art. 14). | Responsável do projeto | `DT-044` |
| PEN-073 | Decidido em 2026-11-09: manter o nome de quem recebeu só nas saídas marcadas, entradas sem nomes, e a diretoria escolhe quem assina, com o cargo. Parcial: estatuto e prazo de guarda seguem com a assessoria jurídica. | Responsável do projeto | `DT-104` |
| PEN-074 | Decidido em 2026-11-09: sem seletiva aberta, "Quero jogar no Fênix" do Início leva ao convite de Times; carteirinha só volta com a mensalidade quitada e confirmada; seletiva lotada sai do destaque. | Responsável do projeto | `DT-104` |
| PEN-066 | Etapa 9 concluída: E2E (56 testes em dois tamanhos de tela), logs e métricas (`DT-086`) e estilos inline (`DT-087`); verificada em 2026-11-11. | Delegada | `DT-086`, `DT-087` |
| PEN-054 | Decidido em 2026-11-11 com a recomendação: na rota genérica `/media/:id`, `files.read.restricted` só abre arquivo de domínio com rota própria junto com a permissão desse domínio (documento de parceiro, documento de atleta, anexo do Caixa, comprovantes e prova de entrega). | Delegada | `DT-110` |
| PEN-052 | Decidido em 2026-11-11 com a recomendação: na criação do repasse, as vendas já repassadas cujo pedido foi estornado ou cancelado por inteiro aparecem marcadas para desconto; cada uma é descontada uma vez, ligada à venda original. Parcial: devolução parcial e prazo sem novo repasse continuam manuais. | Delegada | `DT-111` |
| PEN-077 | Feito em 2026-11-12 a pedido do responsável: pedidos, mensalidades, catálogo e carteirinhas divididos por assunto, sem mudança de regra, com a classe original como fachada dos mesmos métodos. | Responsável do projeto | `DT-114` |
| PEN-078 | Feito em 2026-11-12 a pedido do responsável: medidos localmente de 10 a 13 KiB do heap da API por conexão (1.000 conexões) e cerca de 0,5 ms a mais por gravação com os gatilhos (testes em `realtime-load.int-spec.ts`); `SITE_REVALIDATE_URLS` descarta o cache de cada instância do site. Repetir as medidas no servidor de produção quando houver volume real. | Responsável do projeto | `DT-116` |
| PEN-084 | Resolvida em 2026-12-07 a pedido do responsável ("só atualiza"): Next.js 16.4.2 → 16.4.6, que corrige os sete avisos de segurança até a 16.4.4; o `next build` não para mais e o E2E volta a rodar (falhas restantes na `PEN-085`, anteriores à junção). | Responsável do projeto | `DT-123` |
| PEN-079 | Decidido em 2026-12-04: o sistema coleta a autorização de uso de imagem e voz por um termo versionado, com os usos marcados um a um; menor só com o responsável (termo impresso e assinado, cópia guardada na ficha); maior de idade também pela própria conta; retirada a qualquer momento; o Ao vivo mostra quem não autorizou transmissões. A política de privacidade cita o YouTube. Parcial: o texto-modelo precisa de revisão jurídica (`PEN-082`). | Responsável do projeto | `DT-119` |
| PEN-080 | Decidido em 2026-12-04: comprovantes de mensalidade e da loja, declaração do responsável, termo de imagem e documentos de parceiros também podem ser salvos no Drive; cada cópia guarda de quem são os dados; pedido de titular é atendido com "Apagar do Drive", com motivo registrado; conta Google do clube com verificação em duas etapas e pastas só para a diretoria; Google e YouTube entram na política de privacidade como operadores, com transferência internacional. Parcial: prazo de guarda das cópias segue a `PEN-073`. | Responsável do projeto | `DT-120` |
