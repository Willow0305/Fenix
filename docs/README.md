# Índice da documentação

## Fontes

1. [`referencias/documento_requisitos_fenix_volei_melhorado.pdf`](../referencias/documento_requisitos_fenix_volei_melhorado.pdf): fonte original principal dos requisitos.
2. Briefing técnico da primeira entrega: amplia o documento com TypeScript, NestJS, Prisma, segurança, LGPD e organização da Fase 0.
3. Arquivos desta pasta: consolidação rastreável para desenvolvimento.

Quando as fontes divergirem, a divergência é mantida em [`PENDENCIAS.md`](../PENDENCIAS.md) e uma decisão provisória pode ser registrada em [17-DECISOES-TECNICAS.md](./17-DECISOES-TECNICAS.md). Nenhum requisito é removido silenciosamente.

## Começo rápido

- executar o sistema no Windows: [COMO-EXECUTAR](./COMO-EXECUTAR.md);
- continuar o desenvolvimento em outro chat/agente: [`CONTINUAR.md`](../CONTINUAR.md).

## Ordem recomendada

| Documento | Conteúdo |
|---|---|
| [00-VISAO-GERAL](./00-VISAO-GERAL.md) | contexto, públicos e visão do produto |
| [01-OBJETIVOS-E-ESCOPO](./01-OBJETIVOS-E-ESCOPO.md) | objetivos, limites e entregas |
| [02-REQUISITOS-FUNCIONAIS](./02-REQUISITOS-FUNCIONAIS.md) | capacidades rastreáveis |
| [03-REQUISITOS-NAO-FUNCIONAIS](./03-REQUISITOS-NAO-FUNCIONAIS.md) | atributos de qualidade |
| [04-REGRAS-DE-NEGOCIO](./04-REGRAS-DE-NEGOCIO.md) | políticas e invariantes |
| [05-PERFIS-E-PERMISSOES](./05-PERFIS-E-PERMISSOES.md) | RBAC e acesso |
| [06-FLUXOS-DO-SISTEMA](./06-FLUXOS-DO-SISTEMA.md) | jornadas e transições |
| [07-ARQUITETURA](./07-ARQUITETURA.md) | contêineres, camadas e módulos |
| [08-MODELO-DE-DADOS](./08-MODELO-DE-DADOS.md) | modelo conceitual e lógico |
| [09-DICIONARIO-DE-DADOS](./09-DICIONARIO-DE-DADOS.md) | definição inicial das tabelas |
| [10-API](./10-API.md) | convenções e catálogo REST |
| [11-UX-UI](./11-UX-UI.md) | telas e wireframes textuais |
| [12-IDENTIDADE-VISUAL](./12-IDENTIDADE-VISUAL.md) | marca, tokens e acessibilidade |
| [13-SEGURANCA-E-LGPD](./13-SEGURANCA-E-LGPD.md) | controles e privacidade |
| [14-TESTES](./14-TESTES.md) | estratégia e gates |
| [15-DEPLOY-E-INFRAESTRUTURA](./15-DEPLOY-E-INFRAESTRUTURA.md) | ambientes e operação |
| [16-ROADMAP](./16-ROADMAP.md) | fases e critérios de saída |
| [17-DECISOES-TECNICAS](./17-DECISOES-TECNICAS.md) | registros de decisão |
| [18-ESTUDO-DE-VIABILIDADE](./18-ESTUDO-DE-VIABILIDADE.md) | viabilidade e riscos |
| [19-RELATORIO-FASE-0](./19-RELATORIO-FASE-0.md) | planejamento e infraestrutura: entrega e aceite |
| [20-RELATORIO-FASE-1](./20-RELATORIO-FASE-1.md) | autenticação, permissões, configurações e site |
| [21-RELATORIO-FASE-2](./21-RELATORIO-FASE-2.md) | atletas, equipes, interessados e seletivas |
| [22-RELATORIO-FASE-3](./22-RELATORIO-FASE-3.md) | mensalidades e Caixa Fênix |
| [23-RELATORIO-FASE-4](./23-RELATORIO-FASE-4.md) | loja, estoque e pedidos |
| [24-RELATORIO-FASE-5](./24-RELATORIO-FASE-5.md) | remessas e pré-vendas |
| [29-CORRECAO-DE-TELAS](./29-CORRECAO-DE-TELAS.md) | padrão de correção de telas e registro das correções |
| [30-REVISAO-GERAL](./30-REVISAO-GERAL.md) | revisão geral: versões, escala, segurança, operação e próximas funcionalidades |
| [31-PLANO-DE-EXPERIENCIA](./31-PLANO-DE-EXPERIENCIA.md) | plano de experiência e conversão com as skills de design, por ondas |
| [32-TERMOS-DE-USO](./32-TERMOS-DE-USO.md) | aponta para a versão em revisão em `juridico/` |
| [33-POLITICA-DE-PRIVACIDADE](./33-POLITICA-DE-PRIVACIDADE.md) | aponta para a versão em revisão em `juridico/` |
| [34-RESUMO-DA-APLICACAO-PARA-IA](./34-RESUMO-DA-APLICACAO-PARA-IA.md) | contexto do sistema e instruções para revisões futuras por IA |
| [35-ANALISE-JURIDICA](./35-ANALISE-JURIDICA.md) | análise dos termos e da privacidade, decisões do responsável e perguntas abertas |
| [juridico/](./juridico/README.md) | pacote para o advogado: termos, privacidade, termo de imagem, declaração do responsável, regras do fórum, avisos das telas, registro de tratamento e incidente, também em .docx |
| [diagramas/ERD](./diagramas/ERD.md) | relacionamentos Mermaid |

## Governança

- dúvidas e bloqueios: [`PENDENCIAS.md`](../PENDENCIAS.md);
- mudanças entregues: [`CHANGELOG.md`](../CHANGELOG.md);
- contribuição: [`CONTRIBUTING.md`](../CONTRIBUTING.md);
- reporte de vulnerabilidade: [`SECURITY.md`](../SECURITY.md);
- regras permanentes de agentes: [`AGENTS.md`](../AGENTS.md).
