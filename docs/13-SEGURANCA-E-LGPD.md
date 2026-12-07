# Segurança, privacidade e LGPD

## Estado e alcance

Este documento define controles mínimos e decisões bloqueadoras. Ele não certifica conformidade nem substitui avaliação jurídica, teste de segurança ou plano de resposta. O Fênix tratará dados pessoais, financeiros, comprovantes e dados prováveis de crianças/adolescentes; por isso, segurança e privacidade são requisitos de produto, não uma etapa final.

### Controles implementados (fases 1 a 8)

| Controle | Implementação |
|---|---|
| Senhas | scrypt (N=2^15, r=8, p=1) com sal por usuário, formato versionado e comparação em tempo constante; política mínima de 10 caracteres com letras e números, sem nome/e-mail |
| Sessão | access token HS256 de 15 min em memória; refresh opaco em cookie `HttpOnly`/`SameSite=Strict` restrito a `/api/v1/auth`, armazenado como SHA-256; rotação a cada uso e revogação total ao detectar reuso; expiração por inatividade (30 min privilegiado, 7 dias comum) e duração máxima desde o login (12 h privilegiado, 30 dias comum), sem prorrogação por renovação automática (`DT-036`) |
| Revogação | logout, troca e redefinição de senha, bloqueio de conta e ação administrativa invalidam sessões imediatamente; permissões são recarregadas a cada requisição |
| Recuperação de senha | token de uso único com 1 h de validade; resposta idêntica exista ou não a conta |
| Autorização | guard global que nega por padrão; permissões granulares por rota; recursos próprios verificados por titularidade; acesso negado é auditado |
| CSRF e origem | `SameSite=Strict` e validação de `Origin` nas rotas por cookie; CORS por lista explícita; origem única via proxy do Next.js |
| Abuso | rate limiting por IP em login, cadastro, recuperação, formulários públicos e checkout |
| Erros | Problem Details sem stack, query ou dados internos; `X-Request-Id` para correlação |
| Cabeçalhos | helmet na API; `nosniff`, `Referrer-Policy`, `X-Frame-Options` e `Permissions-Policy` na web |
| Dados sensíveis | PIX, dados bancários e documentos de atletas cifrados com AES-256-GCM; documentos com hash para duplicidade; PIX exibido apenas a autenticados ou ao dono do pedido |
| Uploads | tamanho máximo, extensão permitida e assinatura binária real (PNG, JPEG, WebP, PDF; SVG recusado); comprovantes confidenciais servidos só a autorizados, com `Content-Security-Policy: sandbox` |
| Auditoria | trilha somente de inserção, com autor, instante, motivo e antes/depois; campos proibidos (senha, tokens, documentos, PIX) removidos automaticamente |
| Menores | declaração de idade mínima na conta, responsável obrigatório para menores de 18 e bloqueio de inscrição pública de menores de 12 (`DT-026`) |
| Consentimento | versão do aviso de privacidade e instante registrados em inscrições e interesses |
| Visitantes | consulta de pedido por número + código secreto (hash), nunca na URL |
| Inicialização | em produção, a API não inicia sem segredos válidos nem com adaptadores locais sem opt-in explícito |
| Parceiros | CNPJ/CPF e registro profissional cifrados; documentos confidenciais com permissão própria e leitura auditada; contato de profissional público só com autorização |
| Saúde | nenhum campo clínico; observação de agendamento limitada e com aviso explícito (RN-PAR-008) |
| Conteúdo | texto simples (HTML removido) e renderização sempre como texto; visibilidade do fórum verificada no servidor, inclusive em listas e contagens; limites antiabuso de postagem e denúncia; advertência e suspensão (`DT-108`) com regra, motivo e autor registrados, sem apagar, conferidas no servidor antes de publicar, responder, editar e reagir; a pessoa recebe o motivo e vê as próprias advertências na cópia dos dados |
| Exportações | permissão `reports.export` separada da leitura, auditoria de cada exportação e neutralização de fórmulas em CSV |
| Titular | cópia dos próprios dados a qualquer momento; pedido de eliminação atendido por anonimização auditada que preserva registros com dever legal de guarda |

Itens ainda exigidos antes de produção: provedores reais de arquivos/e-mail com bucket privado e URLs assinadas, antivírus de uploads, backup testado, canal de segurança e revisão jurídica (ver `PENDENCIAS.md`).

## Princípios

- privilégio mínimo e negação por padrão;
- defesa em profundidade;
- validação no servidor e fronteiras explícitas;
- minimização, finalidade, necessidade e transparência;
- proteção desde a concepção e por padrão;
- segregação e rastreabilidade financeira;
- segredos e dados privados fora de código/logs;
- retenção limitada e descarte verificável;
- resposta a incidente preparada antes de produção.

## Classificação inicial da informação

| Classe | Exemplos | Regra mínima |
|---|---|---|
| Pública | notícias publicadas, evento público, produto, contato institucional autorizado | Integridade editorial, proteção contra alteração e cache coerente |
| Interna | configurações não públicas, métricas operacionais, rascunhos | Usuário autenticado e permissão por necessidade |
| Pessoal | nome, contato, nascimento, inscrição, vínculo esportivo, IP quando associado | Finalidade/base legal, acesso contextual, minimização e retenção |
| Financeira/restrita | mensalidade, pagamento, conta, PIX, pedido, comissão, comprovante | Permissão específica, criptografia adequada, auditoria e não exposição pública |
| Credencial/segredo | senha, refresh token, chave, segredo de webhook, credencial de banco | Cofre/ambiente, rotação, nunca em log ou resposta |
| Sensível/fora do escopo | saúde, prontuário, biometria para finalidade não aprovada | Não coletar. Qualquer inclusão exige nova análise jurídica/técnica e fase aprovada |
| Dados de menores | cadastro, contato, nascimento, imagem/vínculo de criança/adolescente | Melhor interesse, transparência adequada e análise LGPD/ECA Digital antes do fluxo |

## Ameaças prioritárias

| Ameaça | Ativos | Controles principais |
|---|---|---|
| Elevação de privilégio/IDOR | atletas, pagamentos, pedidos, auditoria | autorização servidor por ação e recurso, testes negativos, IDs não são autorização |
| Roubo de sessão/credencial | contas administrativas e de atletas | hash adaptativo, cookies/tokens seguros, rotação/revogação, rate limit, reautenticação |
| Injeção/XSS/CSRF | API, fórum, notícias, formulários | validação, parametrização ORM, saída segura, headers, política de sessão e anti-CSRF quando aplicável |
| Upload malicioso/vazamento | comprovantes, logos, imagens, contratos | allowlist, MIME real, tamanho, inspeção, armazenamento privado e URL assinada |
| Duplicidade/concorrência | caixa, pagamento, estoque, agenda | transações, restrições, idempotência, bloqueio/controle de concorrência |
| Alteração/remoção de histórico | financeiro, moderação, auditoria | imutabilidade lógica, correções vinculadas, soft delete e acesso restrito |
| Exposição por log/backup | dados pessoais, tokens, comprovantes | allowlist/redação, criptografia, retenção e controle de acesso |
| Spam/abuso | fórum, cadastro, recuperação | rate limit por risco, denúncia/moderação e observabilidade |
| Dependência comprometida | aplicação/CI | lockfile, atualização, varredura e origem confiável |
| Falha de fornecedor | banco, objeto, e-mail | contrato, backup exportável, portabilidade e plano de continuidade |

## Autenticação e sessão

- senha nunca é armazenada ou registrada em texto puro;
- usar Argon2id ou bcrypt com parâmetros calibrados no ambiente; a escolha e os parâmetros exigem decisão técnica e benchmark;
- recuperação usa token aleatório, de uso único, expiração curta e armazenamento seguro;
- resposta da recuperação não confirma se o e-mail está cadastrado;
- refresh token deve ser rotacionável, revogável e protegido contra reutilização;
- logout e troca de senha revogam sessões conforme política aprovada;
- sessões expiram por inatividade e por duração máxima conforme o perfil, verificadas no servidor a cada requisição (`DT-036`);
- cookies de sessão, quando usados, devem ser `HttpOnly`, `Secure` em produção e `SameSite` adequado; proteção CSRF é definida conforme arquitetura;
- não guardar token sensível em `localStorage` por conveniência sem decisão/ameaça documentada;
- aplicar limitação e alerta a tentativas de login/recuperação: além do limite por IP, 5 falhas seguidas no mesmo e-mail bloqueiam o login de 1 a 15 minutos, com aviso por e-mail ao titular na primeira vez; a contagem usa só o hash do e-mail, sem IP, e some 24 horas depois da última falha (`DT-109`);
- operações de alto risco podem exigir reautenticação;
- verificação em duas etapas (TOTP) obrigatória para perfis com permissão administrativa; sem ela, a sessão fica só com permissões comuns (`DT-037`);
- verificação de e-mail é condicionada à fase/decisão, mas seu eventual token segue os mesmos controles.

## Autorização

1. Toda rota administrativa autentica e verifica permissão específica no servidor.
2. Toda consulta de recurso próprio verifica titularidade/vínculo; UUID não prova autorização.
3. Escopo de equipe, conta, parceiro e visibilidade é aplicado na consulta, não filtrado apenas depois.
4. Exportação possui permissão própria e minimiza colunas.
5. Período financeiro fechado bloqueia operação incompatível.
6. Alterações de papel, pagamento, caixa, estoque, parceiro, moderação e configuração são auditadas.
7. Conta inativa/bloqueada e sessão revogada não executam ação.
8. Administração técnica não concede leitura automática de dados financeiros/pessoais.

Consultar a matriz em `05-PERFIS-E-PERMISSOES.md`.

## Validação e segurança da aplicação web

- schemas de entrada nas bordas, com allowlist, tipo, tamanho, formato e limites;
- TypeScript não substitui validação de dados externos;
- Prisma/consultas parametrizadas; SQL bruto somente justificado e parametrizado;
- saída escapada pelo contexto; conteúdo rico, se permitido, passa por sanitização rigorosa;
- CORS restrito às origens/métodos/cabeçalhos necessários por ambiente;
- headers de segurança, incluindo política de conteúdo, definidos e testados antes de produção;
- erros públicos sem stack trace, SQL, caminho, segredo ou existência indevida de recurso;
- rate limiting por rota/ator/risco, sem confiar apenas em IP;
- proteção contra requisições a destinos arbitrários em importações, webhooks ou mídia futura;
- paginação e limites impedem extração/negação de serviço;
- dependências, contêineres e CI passam por varredura e atualização controlada;
- Swagger fica apenas fora de produção em `/docs`, com JSON em `/docs/openapi.json`; a configuração deve ser testada para não expor documentação administrativa em produção.

## Integridade financeira e comercial

- valores em `Decimal`/`NUMERIC` e moeda explícita;
- saldo derivado de movimentações confirmadas;
- pagamento → caixa e pedido → estoque executados com transação/idempotência;
- restrições de unicidade impedem lançamentos automáticos duplicados;
- confirmado não é apagado/regravado para esconder histórico;
- cancelamento, estorno e reembolso mantêm vínculo, autor, instante e motivo;
- fechamento e reabertura têm permissões separadas e auditoria;
- concorrência é testada em confirmação, estoque, reembolso e agenda;
- dados de cartão não são armazenados; eventual gateway deve manter o sistema fora do processamento sensível sempre que possível.
- do titular do cartão pago pelo site guardam-se só o nome impresso no cartão e o CPF/CNPJ mascarado (`***.456.789-**`), visíveis apenas à diretoria, para conferir a entrega; o cartão pelo site exige conta com e-mail confirmado (`DT-100`).
- a prestação de contas (`DT-103`) não mostra quem pagou (entradas só por categoria) e só mostra quem recebeu quando a diretoria marca; o documento emitido é permanente e imutável (guarda e base legal em `PEN-073`); fica fora do site, com acesso por permissão própria e download auditado.

## Uploads e arquivos

| Controle | Exigência |
|---|---|
| Autorização | Validar envio e leitura no contexto da entidade |
| Tipo | Allowlist por finalidade; verificar extensão e MIME real |
| Tamanho | Limite por classe de arquivo, ainda a definir |
| Nome/chave | Gerada pelo servidor; não confiar em nome do usuário |
| Integridade | Hash/checksum e metadados |
| Conteúdo | Inspeção antimalware/decodificação segura conforme risco |
| Armazenamento | Fora do banco, privado por padrão |
| Acesso | URL curta/assinada quando necessário, sem indexação |
| Logs | Somente ID/metadados mínimos; nunca conteúdo |
| Retenção | Política por categoria; exclusão/anonimização verificável quando cabível |
| Resposta | `Content-Disposition` e tipo seguros; impedir execução ativa |

Comprovantes, contratos e documentos de atleta não podem compartilhar política pública com imagens de produto/notícia.

## Segredos, logs e auditoria

- segredos somente em variáveis/serviço apropriado, nunca versionados;
- `.env.example` contém nomes e exemplos inertes, não credenciais reais;
- rotação e revogação têm responsável e procedimento;
- logs estruturados usam ID de correlação e allowlist de campos;
- redigir senha, token, cookie, documento, conteúdo de comprovante, dado bancário e payload sensível;
- auditoria é separada de log técnico, com acesso/retenção próprios;
- valores anterior/novo são registrados apenas quando necessários e permitidos;
- relógio confiável e UTC para eventos;
- falha de auditoria em operação crítica deve ter comportamento definido, não ser ignorada silenciosamente.

## Backup, continuidade e operação

- definir RPO, RTO, frequência, retenção, localização e responsáveis antes de produção;
- criptografar backup e restringir restauração/download;
- testar restauração, não apenas criação;
- incluir banco e metadados necessários à recuperação de arquivos, com consistência entre serviços;
- monitorar disponibilidade, erro, latência, fila, falha de backup, autenticação anômala e eventos críticos;
- documentar rollback, indisponibilidade de fornecedor e recuperação de chave;
- dados de teste/backup seguem a mesma classificação e retenção.

## Resposta a incidente

1. detectar e registrar horário/conhecimento;
2. conter sem destruir evidência;
3. classificar dados, titulares, quantidade, proteção e possíveis danos;
4. envolver responsáveis técnico, de negócio, privacidade/jurídico e comunicação;
5. corrigir/mitigar e preservar linha do tempo;
6. avaliar obrigação de comunicar ANPD e titulares;
7. registrar decisões, comunicações e lições;
8. acompanhar ações corretivas.

A orientação oficial vigente da ANPD informa comunicação pelo controlador à ANPD e aos titulares em até três dias úteis quando um incidente confirmado com dados pessoais puder causar risco ou dano relevante, ressalvado prazo específico. A regra e sua aplicação devem ser verificadas pela assessoria responsável no momento do incidente; o sistema precisa preservar evidências e permitir resposta rápida.

## Programa LGPD

### Inventário inicial de tratamento

| Processo | Dados mínimos previstos | Finalidade | Acesso | Retenção/base legal |
|---|---|---|---|---|
| Conta/autenticação | nome, e-mail, hash, sessões, eventos de segurança | acesso e proteção da conta | próprio + administração estrita | A validar |
| Interesse/seletiva | nome, contato, nascimento, posição, respostas aprovadas | receber/analisar candidatura | diretoria autorizada + titular quando aplicável | A validar antes da Fase 2 |
| Atleta/equipe | cadastro, contato, vínculo, status | gerir participação esportiva | próprio + diretoria | A validar; menores são bloqueador |
| Mensalidade/caixa | cobrança, pagamento, conta, comprovante e auditoria | cobrança, gestão e prestação de contas | financeiro autorizado + titular no próprio contexto | A validar com obrigações de guarda |
| Loja/pedido | identificação, contato, itens, pagamento/retirada | executar pedido e suporte | próprio + operação autorizada | A validar |
| Parceiro/profissional | contato, contrato, comissão, disponibilidade | operar parceria/serviço | diretoria + partes conforme contrato | A validar antes da Fase 6 |
| Fórum/notícia | conta, conteúdo, reação, denúncia, moderação | comunicação e comunidade | conforme visibilidade; denúncia restrita | A validar antes da Fase 7 |
| Logs/auditoria | ator, IP quando necessário, ação, entidade, correlação | segurança, integridade e responsabilização | segurança/auditoria autorizada | A validar por tipo |

“A validar” é intencional: base legal e prazo não devem ser inventados pela equipe técnica.

### Bases legais e transparência

- mapear cada finalidade a hipótese legal com jurídico/encarregado; não usar consentimento como resposta genérica;
- coletar consentimento apenas quando aplicável, de forma livre, informada, destacada e revogável;
- política de privacidade deve refletir dados, finalidade, compartilhamento, retenção, direitos e contato reais;
- termos de uso não substituem aviso de privacidade;
- nova finalidade ou integração exige revisão antes da coleta;
- manter registro de versões e aceite quando necessário.

### Direitos do titular

Implementado (Fase 8, `DT-035`): cópia dos dados pelo próprio titular em Minha conta e pedido de eliminação atendido pela fila `/admin/privacidade`. Ainda dependem de decisão: canal para quem não tem conta, prazos e verificação de identidade fora do login (`PEN-011`). O processo completo deve cobrir:

- informação e confirmação da existência de tratamento;
- acesso/exportação compreensível;
- correção;
- anonimização, bloqueio ou eliminação quando cabível;
- portabilidade quando aplicável/regulamentada;
- informação sobre compartilhamentos;
- revogação do consentimento e eliminação relacionada, observadas exceções legais;
- revisão/explicação de decisão exclusivamente automatizada, caso venha a existir.

Solicitação recebe protocolo, verificação proporcional de identidade, registro de decisão e resposta no prazo aplicável. Não se deve atender pedido usando mais dados do que o necessário nem revelar dados de terceiros.

### Retenção, exclusão e anonimização

- definir tabela de retenção por finalidade, obrigação e risco;
- soft delete protege histórico, mas não autoriza retenção eterna;
- ao final, eliminar ou anonimizar de modo efetivo, salvo fundamento para guarda;
- registros financeiros/auditoria preservam o que for necessário e restringem o restante;
- exclusão deve propagar para cache, índice, réplica, objeto e backup conforme política;
- arquivo sem vínculo válido entra em rotina de reconciliação/descarte;
- documentar exceções a pedido de eliminação.

## Crianças, adolescentes e ECA Digital — bloqueador jurídico

O produto é ligado a um time de vôlei, coleta data de nascimento e oferece inscrição, conta, fórum, loja e serviços. Portanto, há acesso provável por crianças/adolescentes. Além da LGPD e do melhor interesse, deve-se avaliar a aplicabilidade da **Lei nº 15.211/2025 (ECA Digital)**, em vigor desde 17/03/2026, e do **Decreto nº 12.880/2026**.

A ANPD destaca obrigações relacionadas, entre outros temas, à prevenção/mitigação de riscos, supervisão parental e aferição de idade para serviços direcionados ou de acesso provável por esse público. As orientações sobre aferição estavam em evolução na data desta documentação. Não se escolhe aqui um mecanismo definitivo.

Antes de liberar qualquer jornada acessível a menores, é obrigatório:

1. obter análise jurídica documentada sobre enquadramento e obrigações do Fênix;
2. mapear idades prováveis e jornadas: site, inscrição, conta, loja, fórum e agendamento;
3. avaliar risco e necessidade de aferição etária sem coletar documento/biometria por padrão;
4. definir supervisão/participação de responsável quando aplicável, sem presumir que consentimento resolve toda finalidade;
5. desenhar privacidade e segurança por padrão, com configurações protetivas e linguagem adequada;
6. definir limites de perfilamento, publicidade, contato e interação social;
7. testar acessibilidade, fraude/bypass, minimização e impacto do mecanismo escolhido;
8. registrar avaliação de impacto e acompanhar regulamentação/orientações da ANPD.

**Bloqueio:** Fases 1 e 2 podem preparar a estrutura, mas cadastro/conta/inscrição pública em produção para público provavelmente menor não recebe aceite enquanto essa avaliação e as decisões de idade/supervisão não estiverem concluídas.

Dados de saúde/prontuário continuam fora do escopo, mesmo com responsável.

### Foto de perfil e elenco público (DT-044, revisto em DT-084)

- todo usuário cadastrado pode enviar foto de perfil; ela é **privada por padrão** (arquivo `INTERNAL`): abre só para a própria pessoa e para quem tem `files.read.restricted` (administração e diretoria);
- **elenco (DT-084):** todo atleta ativo com vínculo aberto em equipe ativa aparece no elenco do site com nome de exibição e posição, com ou sem conta e com ou sem perfil público, por decisão do responsável do projeto; sem foto pública, o site mostra a logo do Fênix. A Política de Privacidade precisa informar isso aos atletas (ver `docs/33`);
- a própria pessoa decide o **perfil público**; só então a foto vira `PUBLIC` e passa a aparecer no elenco. A diretoria não pode tornar pública a foto de ninguém;
- **menor de 18 anos ou sem data de nascimento:** só entra no elenco (nome, posição e, com perfil público, a foto) com a autorização do responsável registrada pela diretoria (LGPD art. 14), com motivo e auditoria; a diretoria guarda o documento da autorização fora do sistema;
- no site aparecem só nome de exibição (apelido; ou nome e último sobrenome; para menor, sobrenome só com a inicial), posição e foto. Nunca idade, data de nascimento, contato ou documento;
- voltar a privado ou remover a foto tira a foto do elenco no próximo carregamento do site (a pessoa continua com nome e posição); retirar a autorização do responsável tira o menor do elenco. A foto trocada ou removida recebe exclusão lógica; a remoção física do arquivo segue a política de retenção (`PEN-011`).

### Navegador lembrado na segunda etapa (DT-050)

- a pessoa escolhe, na tela do código, lembrar o navegador por 30 dias; o token fica num cookie HttpOnly e o banco guarda só o hash, com o nome do navegador e sem IP;
- Minha conta → Segurança lista e esquece os navegadores lembrados; troca de senha e mudança na segunda etapa esquecem todos.

### Avisos por e-mail e WhatsApp (DT-048)

- o aviso no painel sempre existe. E-mail e WhatsApp são **escolha da pessoa por finalidade** (mensalidades, pedidos, seletivas e cadastro, agenda, avisos da diretoria, fórum, conta), em Minha conta → Notificações;
- **WhatsApp exige consentimento** destacado, com o número mostrado na hora do aceite, e pode ser retirado a qualquer momento na mesma tela. Aceite e retirada ficam na auditoria (instante, IP e navegador) como prova; a retirada cancela o que estava na fila;
- a fila de envios **não copia o destino**: e-mail e telefone são lidos da conta na hora do envio, junto com o consentimento e a preferência, que são conferidos de novo;
- mensagens trazem só o necessário: primeiro nome, título, texto do aviso e link para o site. Lembrete de mensalidade não informa valor; os textos dos avisos já seguem `RN-COM-007`;
- falhas guardam só um código curto (`SMTP_RECUSADO`, `WHATSAPP_131026`); logs não têm destinatário nem conteúdo;
- WhatsApp não sai entre 21h e 8h; lembretes de mensalidade só entre 9h e 19h (fuso do clube);
- a exportação dos dados do titular inclui consentimento e preferências; a anonimização apaga as preferências, limpa o consentimento e cancela envios pendentes;
- provedores de e-mail e a Meta (WhatsApp Cloud API) são operadores: entram no inventário de terceiros abaixo e no contrato (`PEN-042`, `PEN-064`).

### Tempo real (DT-049, DT-116)

- o aviso em tempo real nunca leva dados: só o nome do assunto que mudou. A tela busca de novo pela API, com as permissões de quem está vendo;
- cada pessoa recebe só os assuntos públicos, os das áreas que as permissões dela deixam ler ou agir e os dos próprios registros; visitante sem login recebe só os públicos;
- quem acompanha um pedido sem login (pedido sem conta, entregador) usa uma chave assinada (HMAC, chave derivada da chave de dados), entregue junto com a consulta que a pessoa já podia fazer; ela só dá o aviso "este pedido mudou";
- os gatilhos do banco não registram nada: o aviso vive só no caminho até o navegador.

### Medição de leituras de notícias (D5, DT-081)

- a contagem é **própria e agregada**: a tabela `news_daily_views` guarda só notícia, dia e total. Não há pessoa, conta, IP, navegador, cookie ou identificador de dispositivo;
- o site avisa a leitura de uma notícia pública uma vez por aba; a marca de "já contada" fica só no `sessionStorage` daquela aba, nunca vai ao servidor e some ao fechar a aba;
- o IP passa apenas pelo limite de requisições em memória (30 por minuto), como em qualquer rota pública, e não é gravado;
- sem ferramenta de terceiros nem cookie de análise, não há banner de consentimento para essa medição; se um dia houver ferramenta externa, a decisão volta para cá;
- o dado serve só para "mais lidas" (últimos 7 dias) e pode ser apagado a qualquer momento sem afetar o conteúdo.

### Transmissão ao vivo (DT-117)

- o vídeo fica no YouTube do clube; o sistema guarda só o código do vídeo, sem dado de quem assiste;
- o player usa `youtube-nocookie.com`: o YouTube só grava cookies depois que a pessoa dá o play. Nenhum script do YouTube roda nas nossas páginas (iframe com `sandbox`, CSP restrita ao player e às miniaturas);
- a transmissão mostra a imagem de atletas, inclusive crianças e adolescentes. Desde `DT-119`, a autorização de uso de imagem é registrada na ficha do atleta (abaixo) e a tela Ao vivo mostra quem não autorizou transmissões.

### Autorização de uso de imagem e voz (DT-119)

- base: consentimento destacado, para usos determinados e revogável (LGPD, arts. 7º, I, e 8º); para menores, consentimento específico de pelo menos um dos pais ou do responsável legal, no melhor interesse da criança e do adolescente (LGPD, art. 14; ECA, arts. 17 e 18); direito à imagem (Constituição, art. 5º, X e XXVIII, "a"; Código Civil, art. 20);
- três usos marcados um a um (site e redes; transmissões e gravações no YouTube; nome junto da imagem); o banco recusa autorização sem uso. Não autorizar não impede treinar nem jogar;
- menor só com o responsável, no termo impresso e assinado, com a via guardada como documento confidencial do atleta (leitura restrita e auditada); maior de idade também pela própria conta. Retirar é gratuito e a qualquer momento: a diretoria registra, ou o próprio atleta na conta (inclusive o menor, porque retirar só reduz o uso);
- cada autorização aponta a versão exata do termo (texto imutável com hash) e não é apagada nem reescrita (gatilho); retirar só preenche data, pessoa e motivo;
- o texto-modelo precisa de revisão jurídica antes de valer para atletas reais (`PEN-082`).

### Google Drive do clube (DT-118)

- o acesso ao Google é o mínimo possível (`drive.file`): o sistema só cria e vê os próprios arquivos e pastas. O token de atualização fica cifrado (AES-256-GCM), nunca aparece em resposta, log ou auditoria, e é apagado e revogado ao desconectar ou trocar de conta;
- **nada vai sozinho:** cada documento é enviado por um clique de quem tem `drive.save` **e** a permissão do próprio documento; o envio fica registrado (`google_drive_uploads`, auditoria `drive.saved`), sem cópia do conteúdo no banco;
- relatórios e comprovantes podem ter dados pessoais (nomes, valores, CPF em recibos). Ao chegar no Drive, o acesso passa a depender do compartilhamento da pasta no Google, fora das permissões do sistema; a tela do Drive orienta a compartilhar só com quem precisa;
- apagar, corrigir ou anonimizar algo no sistema **não** alcança a cópia no Drive. O Google armazena fora do Brasil (transferência internacional, art. 33 da LGPD);
- desde `DT-120`, cada cópia guarda de quem são os dados (atleta, conta ou parceiro). **Pedido de titular** (art. 18): a ficha do atleta leva às cópias dele, a lista do Drive filtra por pessoa, tipo e nome, e "Apagar do Drive" apaga o arquivo de vez, registrando data, pessoa e motivo; cópia numa conta Google anterior é apagada direto no Drive e registrada à mão. O prazo de guarda das cópias segue o dos originais (`PEN-011`, `PEN-073`);
- também podem ir ao Drive, com a permissão de cada documento: comprovantes de mensalidade e da loja, declaração do responsável, termo de imagem assinado e documentos de parceiros. Documentos de atletas podem ter dados de crianças e adolescentes: a pasta é só da diretoria;
- Google (Drive e YouTube) entra no inventário de operadores abaixo.

## Terceiros e operadores

- inventariar hospedagem, banco, objeto, e-mail, observabilidade, futuros gateways e o Google (Drive do clube, `DT-118`; player do YouTube, `DT-117`);
- contrato define finalidade/instruções, segurança, suboperadores, localização/transferência, incidente, exclusão e retorno;
- conceder mínimo acesso e usar credenciais separadas;
- avaliar transferência internacional quando houver;
- desligamento do fornecedor inclui exportação e eliminação verificável;
- parceiro comercial não recebe dados do titular além do necessário ao serviço/pedido e da base aprovada.

## Gates de segurança e privacidade

Antes de produção:

- [ ] inventário, finalidades, bases e retenção aprovados;
- [ ] análise LGPD/ECA Digital e de menores concluída;
- [ ] política/termos/canal do titular publicados e coerentes;
- [ ] autenticação, sessão e autorização testadas negativamente;
- [ ] varredura de segredos/dependências sem bloqueador;
- [ ] uploads privados e protegidos;
- [ ] transações/idempotência financeiras testadas;
- [ ] backup restaurado em ensaio;
- [ ] logs e auditoria revisados contra dados privados;
- [ ] resposta a incidente simulada;
- [ ] riscos altos mitigados ou aceitos formalmente.

## Fontes oficiais

- [Lei Geral de Proteção de Dados Pessoais — Lei nº 13.709/2018](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- [ANPD — Direitos dos titulares](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados-1/direito-dos-titulares)
- [ANPD — Crianças e adolescentes](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-divulga-enunciado-sobre-o-tratamento-de-dados-pessoais-de-criancas-e-adolescentes)
- [ANPD — ECA Digital, aferição de idade e cronograma regulatório](https://www.gov.br/anpd/pt-br/assuntos/eca-digital)
- [Lei nº 15.211/2025 — ECA Digital](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm)
- [Decreto nº 12.880/2026](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d12880.htm)
- [ANPD — Comunicação de incidente de segurança](https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis)

## Decisões pendentes

- agentes de tratamento, encarregado/canal e bases por finalidade;
- enquadramento e medidas exigidas pelo ECA Digital;
- mecanismo proporcional de idade/supervisão e acesso do responsável;
- hash e parâmetros, sessão, MFA e reautenticação;
- limites de rate, upload e retenção;
- RPO/RTO e localização de dados;
- política de moderação, imagem e conteúdo de menores;
- fornecedores e transferências internacionais;
- prazos e critérios de eliminação/anonimização;
- processo de dupla aprovação/segregação financeira.
