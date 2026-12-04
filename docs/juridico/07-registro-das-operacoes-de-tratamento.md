# Registro das operações de tratamento de dados pessoais — rascunho

> **Documento interno para revisão jurídica.** A LGPD, art. 37, obriga o controlador e o
> operador a manter registro das operações de tratamento. Este rascunho atende à recomendação
> da `PEN-011` ("produzir registro de operações de tratamento e matriz de retenção antes do
> piloto"). Não é publicado no site.
>
> Feito a partir do sistema como ele está em 04/12/2026 (`docs/09`, `docs/13`). Bases legais e
> prazos marcados `[PROPOSTA]` são sugestões para o advogado; `[PREENCHER]` é dado que falta.
> Se o clube for agente de pequeno porte, a Resolução CD/ANPD nº 2/2022 permite registro
> simplificado; o advogado confirma o enquadramento.

## Identificação

| Item | Valor |
|---|---|
| Controlador | [PREENCHER: nome oficial do clube; CNPJ ou, enquanto não houver, responsável pessoa física] |
| Canal do titular / encarregado | [PREENCHER: e-mail do canal de privacidade; nome de quem responde] |
| Sistema | Site e painel Fênix Vôlei (web e API), banco PostgreSQL e armazenamento de arquivos |
| Data desta versão | 04/12/2026 |
| Próxima revisão | a cada nova funcionalidade com dado pessoal, ou em 12 meses |

## Operações

Coluna "Acesso" usa as permissões do sistema (`docs/05`); a administração técnica vê tudo o que
a função exige, sempre com registro de auditoria.

| # | Operação | Titulares | Dados | Finalidade | Base legal | Acesso | Compartilhamento | Prazo de guarda |
|---|---|---|---|---|---|---|---|---|
| 1 | Conta e autenticação | usuários (18+); atletas menores com conta criada pela diretoria | nome, e-mail, telefone opcional, hash da senha, sessões, MFA, navegadores lembrados, eventos de segurança | criar e proteger a conta; aplicar permissões | [PROPOSTA: art. 7º, V; segurança: art. 7º, IX] | o titular; administração | hospedagem; e-mail (confirmação e recuperação) | enquanto a conta existir; depois, anonimização |
| 2 | "Quero jogar no Fênix" | interessados, inclusive adolescentes de 12 a 17 anos; responsáveis | nome, contato, nascimento, posições, experiência, responsável, versão do aviso e data do aceite | contato e convite para o time | [PROPOSTA: art. 7º, V; menores: art. 14] | diretoria | hospedagem; e-mail/WhatsApp se houver aceite | [PREENCHER] |
| 3 | Inscrição em seletiva | candidatos, inclusive adolescentes; responsáveis | iguais ao item 2, mais situação e presença | analisar e informar o resultado | [PROPOSTA: art. 7º, V; menores: art. 14] | diretoria (`tryouts.manage`) | hospedagem; e-mail | [PROPOSTA: 12 meses após a seletiva, se não aprovada] |
| 4 | Cadastro de atleta e equipes | atletas, inclusive crianças e adolescentes; responsáveis; contato de emergência | nome, apelido, nascimento, contato, posição, gênero opcional, CPF opcional cifrado, emergência, responsável, equipe, histórico, documentos (declaração do responsável, termo de imagem) | gestão esportiva e área do atleta | [PROPOSTA: art. 7º, V; menores: art. 14] | o titular; diretoria (`athletes.read`); documentos com `files.read.restricted` | hospedagem; Google Drive se a diretoria salvar | [PREENCHER] |
| 5 | Elenco público | atletas ativos | nome de exibição, posição; foto só com perfil público | divulgar o time | [PROPOSTA: maiores, art. 7º, IX; menores, consentimento do responsável, art. 14, § 1º] | público | público na internet | enquanto o atleta estiver ativo |
| 6 | Autorização de uso de imagem e voz | atletas; responsáveis | usos marcados, quem assinou, CPF e telefone no papel, data, via assinada, retirada | provar a autorização e respeitar a retirada | consentimento (arts. 7º, I, 8º e 14, § 1º); guarda da prova: [PROPOSTA: art. 7º, VI] | diretoria; o atleta vê a própria | Google Drive se a diretoria salvar | [PREENCHER] |
| 7 | Fotos, vídeos e transmissões | atletas que autorizaram | imagem e voz | divulgação esportiva | consentimento (item 6) | público | YouTube (Google), site, redes sociais do clube | até a retirada; ver termo de imagem |
| 8 | Mensalidades | atletas; pagadores | cobranças, valores, datas, forma de pagamento, comprovantes | cobrar e registrar pagamentos | [PROPOSTA: art. 7º, V e II] | o titular; financeiro | hospedagem; Google Drive (comprovantes) | [PROPOSTA: 5 anos] |
| 9 | Caixa e prestação de contas | pessoas que receberam ou pagaram valores | nome em saídas marcadas, valores, comprovantes, autor das operações | controle financeiro e prestação de contas | [PROPOSTA: art. 7º, II e IX] | financeiro; prestação de contas publicada pela diretoria | Google Drive (PDF e CSV) | [PROPOSTA: 5 anos] (`PEN-073`) |
| 10 | Loja, pedidos e entregas | compradores com e sem conta; recebedores | nome, e-mail, telefone, itens, personalização, pagamento, endereço, prova de entrega, código de consulta (hash) | vender, entregar, atender desistência e defeito | [PROPOSTA: art. 7º, V e II] | o titular; diretoria (`orders`); entregador só com o link do pedido | Mercado Pago (cartão); ViaCEP (só o CEP); parceiro vendedor (só o necessário) | [PROPOSTA: 5 anos] |
| 11 | Pagamento com cartão | titulares do cartão | bandeira, 4 últimos dígitos, parcelas, nome do titular, CPF/CNPJ mascarado | conferir a entrega e prevenir fraude | [PROPOSTA: art. 7º, V e IX] | diretoria | Mercado Pago (trata o cartão) | igual ao item 10 |
| 12 | Afiliação e carteirinha | compradores e beneficiários | nome, e-mail opcional, validade, benefícios, conferências do QR | emitir e conferir carteirinhas | [PROPOSTA: art. 7º, V] | o titular; diretoria (`cards.read`); quem lê o QR vê nome, foto, validade e benefícios | — | conferências do QR: 12 meses; demais: [PREENCHER] |
| 13 | Parceiros e profissionais | parceiros e seus contatos | contato, documentos pessoais ou fiscais, registro profissional, contrato, comissão, horários | aprovar e operar a parceria; repasses | [PROPOSTA: art. 7º, V e II] | diretoria; documentos com `partner.documents.read` | Google Drive se a diretoria salvar | [PREENCHER] |
| 14 | Agendamentos | clientes dos parceiros | nome, contato, serviço, horário, notas (sem dado de saúde) | agendar o serviço | [PROPOSTA: art. 7º, V] | o titular; diretoria | parceiro que presta o serviço | [PREENCHER] |
| 15 | Fórum e moderação | usuários 18+ | mensagens, reações, denúncias, advertências, suspensões | comunidade e moderação | [PROPOSTA: art. 7º, V e IX] | conforme a visibilidade; denúncias só para moderação | público, conforme a categoria | [PREENCHER] (`PEN-075`) |
| 16 | Avisos por e-mail e WhatsApp | usuários | e-mail, telefone, preferências, aceite do WhatsApp (data, IP, navegador) | enviar avisos escolhidos | WhatsApp: consentimento (art. 7º, I); e-mail: [PROPOSTA: art. 7º, V] | o titular; administração | provedor de e-mail [PREENCHER]; Meta (WhatsApp) | enquanto a conta existir |
| 17 | Pedidos de titular | titulares | protocolo, pedido, decisão | atender direitos do art. 18 | art. 7º, II | administração (`privacy.requests.manage`) | — | [PREENCHER] |
| 18 | Auditoria e registros técnicos | todos os usuários do painel; visitantes | autor, ação, data, valores antes e depois; IP em controles específicos | segurança, responsabilização e investigação | [PROPOSTA: art. 7º, IX e II] | auditoria autorizada | hospedagem | registros de acesso: [PROPOSTA: 6 meses]; auditoria: [PREENCHER] |
| 19 | Leitura de notícias | nenhum (dado agregado) | só notícia, dia e total | "mais lidas" | não é dado pessoal | — | — | — |
| 20 | Cópias de segurança | todos acima | cópia do banco e dos arquivos | recuperar o sistema | igual à de cada operação | administração técnica | hospedagem [PREENCHER] | [PROPOSTA: 30 cópias diárias] (recomendação da `PEN-044`) |

## Operadores e transferência internacional

| Operador | Uso | Fora do Brasil? | Contrato / termos |
|---|---|---|---|
| Hospedagem e banco | sistema inteiro | [PREENCHER] | [PREENCHER] (`PEN-042`) |
| Provedor de e-mail | confirmação de conta, recuperação, avisos | [PREENCHER] | [PREENCHER] (`PEN-064`) |
| Meta (WhatsApp Business Platform) | avisos com aceite | sim | termos da Meta |
| Mercado Pago | pagamento com cartão | [PREENCHER] | termos do Mercado Pago |
| Google (YouTube) | transmissões e gravações | sim | termos do Google |
| Google (Drive) | cópias de documentos salvas pela diretoria | sim | termos do Google |
| ViaCEP | endereço a partir do CEP | [PREENCHER] | serviço público gratuito, recebe só o CEP |

## Medidas de segurança

Resumo de `docs/13`: senha com hash adaptativo; verificação em duas etapas para perfis
privilegiados; sessões revogáveis; autorização por permissão conferida no servidor; CPF,
documentos e dados bancários cifrados; arquivos restritos com leitura auditada; auditoria de
operações administrativas e financeiras; limite de requisições; backup diário com teste de
restauração.

## Perguntas para o advogado

1. O clube pode usar o registro simplificado de agente de pequeno porte?
2. Confirmar as bases legais e os prazos marcados `[PROPOSTA]`.
3. Os itens 2 a 6, com dados de crianças e adolescentes, pedem relatório de impacto à proteção
   de dados (LGPD, art. 38) antes do uso real?
