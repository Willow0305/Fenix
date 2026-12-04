# Documentos jurídicos do Fênix Vôlei — pacote para revisão do advogado

> Preparado em 04/12/2026. Todos os textos são **propostas para revisão**: nenhum foi aprovado
> por advogado, e nenhum deve ser usado com dados reais antes disso. Esta pasta reúne o que o
> site precisa publicar, o que as telas mostram e os registros internos que a LGPD exige.

## 1. Sobre o clube e o sistema

- **Quem é:** time de vôlei amador. Ainda **sem CNPJ** (em andamento). Até lá, responde pelo
  time a **presidente em exercício**, como pessoa física, e isso pode mudar com a eleição
  (`docs/35` §3).
- **O que o site faz:** apresenta o time; recebe interessados e inscrições em seletivas;
  gerencia atletas (inclusive crianças e adolescentes), equipes e mensalidades; tem loja com
  produtos do clube e de parceiros, pré-venda (remessas), afiliação com carteirinha, serviços e
  agendamentos de parceiros, fórum, notícias, eventos, transmissões no YouTube e cópia de
  documentos no Google Drive do clube.
- **Público:** maiores de 18 anos se cadastram sozinhos. Atletas menores só têm conta criada
  pela diretoria, com declaração assinada do responsável, sem fórum e com perfil privado.
- **Como os textos são publicados:** termos de uso, política de privacidade e termo de imagem
  são colados pela diretoria em Configurações. Cada texto salvo vira uma **versão numerada**,
  com data e hash SHA-256, que não pode ser alterada depois. O cadastro guarda a versão que cada
  pessoa aceitou, e quem tem conta precisa aceitar a versão nova no próximo acesso. Os demais
  textos (item 3, documentos 04 a 06) ficam fixos no código.

## 2. O que pedimos ao advogado

1. Revisar os textos e responder às **perguntas** do fim de cada documento.
2. Confirmar ou trocar as **bases legais** e os **prazos** marcados `[PROPOSTA]`.
3. Indicar o que fazer enquanto não houver CNPJ (quem aparece como controlador e vendedor).
4. Dizer se falta algum documento para o que o clube faz.

Depois da revisão, a diretoria preenche os `[PREENCHER]`, cola os textos aprovados no sistema e
a equipe técnica ajusta os textos fixos no código.

## 3. Documentos

| # | Documento | Situação | Onde aparece |
|---|---|---|---|
| 01 | [Termos de Uso](./01-termos-de-uso.md) | proposta 0.2 (o 0.1 era de 30/10/2026) | `/termos`, aceite no cadastro |
| 02 | [Política de Privacidade](./02-politica-de-privacidade.md) | proposta 0.2 (o 0.1 era de 30/10/2026) | `/privacidade`, aceite no cadastro |
| 03 | [Termo de autorização de uso de imagem e voz](./03-termo-de-autorizacao-de-uso-de-imagem-e-voz.md) | proposta da versão 2 (a 1 está no sistema) | `/autorizacao-de-imagem`, formulário em `/imprimir/autorizacao-de-imagem`, Minha conta → Atleta |
| 04 | [Declaração do responsável — conta do atleta menor](./04-declaracao-do-responsavel-conta-de-atleta-menor.md) | texto em uso e proposta | formulário impresso pela ficha do atleta |
| 05 | [Regras do Fórum](./05-regras-do-forum.md) | texto inicial em uso | `/forum/regras` |
| 06 | [Avisos e textos curtos do sistema](./06-avisos-e-textos-curtos-do-sistema.md) | textos em uso | cadastro, inscrição, WhatsApp, loja, pedidos |
| 07 | [Registro das operações de tratamento](./07-registro-das-operacoes-de-tratamento.md) | rascunho novo (LGPD, art. 37) | interno |
| 08 | [Procedimento de incidente de segurança](./08-procedimento-de-incidente-de-seguranca.md) | rascunho novo (LGPD, art. 48) | interno |

Também ajudam a revisão:

- [Análise jurídica de 01/11/2026](../35-ANALISE-JURIDICA.md): ECA Digital, arrependimento em
  personalizados, encarregado e prazos de guarda, com fontes;
- [Segurança e LGPD](../13-SEGURANCA-E-LGPD.md): controles técnicos e programa LGPD.

### Documentos que não foram escritos, e por quê

Eles dependem de regras de negócio que o clube ainda não decidiu. Escrevê-los agora seria
inventar essas regras:

| Documento | Depende de |
|---|---|
| Contrato de parceria (parceiros e profissionais) | aprovação, comissão, repasse e responsabilidades (`PEN-034`, `PEN-035`) |
| Regras de agendamento (antecedência, cancelamento, falta) | `PEN-037` |
| Regulamento da afiliação e dos benefícios | regras de renovação e de cada benefício de parceiro |
| Estatuto e ata de eleição | processo do CNPJ, com o contador |

## 4. Campos para preencher

Aparecem como `[PREENCHER]` nos textos:

| Campo | Onde | Pendência |
|---|---|---|
| Nome oficial do clube | 01, 02, 03, 04, 07 | `PEN-006` |
| CNPJ, ou nome e CPF de quem responde pelo clube | 01, 02, 03, 04, 07 | `PEN-006` |
| Endereço completo | 01, 02, 03 | `PEN-006` |
| E-mail de atendimento e WhatsApp | 01 | `PEN-006` |
| E-mail do canal de privacidade e quem responde | 01, 02, 03, 04, 07, 08 | `PEN-002`, `PEN-011`, `PEN-014` |
| Site, redes sociais e canal do YouTube | 03 | `PEN-006` |
| Hospedagem e provedor de e-mail | 02, 07 | `PEN-042`, `PEN-064` |
| Prazos de guarda sem proposta | 02, 07 | `PEN-011`, `PEN-073`, `PEN-075` |
| Prazo de resposta ao titular | 02 | `PEN-011` |

## 5. Perguntas principais

As perguntas completas estão no fim de cada documento. As que mais pesam:

1. **Sem CNPJ:** quem aparece como controlador de dados e como vendedor da loja? A loja deve
   esperar o CNPJ (Decreto nº 7.962/2013, art. 2º)?
2. **Agente de pequeno porte:** o clube se enquadra na Resolução CD/ANPD nº 2/2022, mesmo
   tratando dados de crianças e adolescentes?
3. **ECA Digital** (Lei nº 15.211/2025 e Decreto nº 12.880/2026): o que se aplica ao site?
4. **Bases legais** de cada finalidade (documentos 02 e 07).
5. **Imagem de menores:** assinatura do adolescente de 16 e 17 anos junto com o responsável;
   validade depois dos 18 anos; prazo para tirar conteúdos do ar; direito de arena (documento 03).
6. **Personalizados:** a recusa da desistência, com aviso, é defensável (documento 01)?
7. **Garantia:** o "90 dias para tudo" está correto (documento 06)?
8. **Fórum:** é preciso procedimento de notificação e de recurso depois do julgamento do STF
   sobre o art. 19 do Marco Civil (documento 05)?

## 6. Legislação usada

- Constituição Federal, art. 5º, X e XXVIII;
- Código Civil (Lei nº 10.406/2002), arts. 3º, 4º, 20 e 1.634;
- Código de Defesa do Consumidor (Lei nº 8.078/1990) e Decreto nº 7.962/2013 (comércio eletrônico);
- Estatuto da Criança e do Adolescente (Lei nº 8.069/1990) e ECA Digital (Lei nº 15.211/2025;
  Decreto nº 12.880/2026);
- Lei Geral de Proteção de Dados (Lei nº 13.709/2018) e Resoluções CD/ANPD nº 2/2022 e nº 15/2024;
- Marco Civil da Internet (Lei nº 12.965/2014);
- Lei Geral do Esporte (Lei nº 14.597/2023), apenas como pergunta sobre direito de arena.

Os links para as fontes oficiais estão em cada documento. A legislação e as orientações da
ANPD mudam; o advogado deve conferir a redação em vigor.

## 7. Versão para entregar

Para entregar ao advogado, use o arquivo único
`Fenix-Volei-documentos-para-revisao-juridica.docx`, nesta pasta. Ele abre no Word, onde o
advogado pode comentar e usar o controle de alterações. Foi gerado em 04/12/2026 a partir
destes arquivos Markdown, que continuam sendo a fonte: se algum deles mudar, gere o .docx de
novo antes de entregar.
