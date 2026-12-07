# Declaração do responsável para a conta do atleta menor — proposta

> **Para revisão jurídica.** O modelo em uso é provisório (`PEN-010`) e fica fixo no código
> (`apps/web/app/imprimir/declaracao-responsavel/[id]/page.tsx`). Diferente dos termos, ele
> ainda não tem versão no sistema: a mudança do texto é feita no código.

| Controle | Valor |
|---|---|
| Preparado em | 04/12/2026 |
| Quando é usada | A diretoria cria a conta de um atleta menor de 18 anos que faz parte do time (`DT-088`, `DT-092`) |
| Como funciona | A diretoria imprime pela ficha do atleta; um dos responsáveis preenche e assina; a diretoria anexa a foto ou o PDF na ficha, como documento confidencial de leitura restrita e auditada. A cópia pode ir ao Google Drive do clube (`DT-120`) |

## O que a conta do atleta menor permite

Fatos do sistema, para o advogado avaliar a declaração:

- a conta dá acesso à área do atleta: ficha, equipes, mensalidades, pedidos e avisos;
- não participa do fórum, e o perfil fica privado até os 18 anos;
- o atleta pode retirar, na própria conta, a autorização de uso de imagem (não pode dar);
- não existe conta de responsável nem acesso do responsável aos dados do atleta pelo site.

## Texto em uso (versão atual, sem número)

> Eu, ________, responsável legal (relação com o atleta: ________), documento de identidade
> nº ________, autorizo a criação de uma conta pessoal no site do [nome do clube] para o atleta
> [nome], nascido(a) em [data], que faz parte de uma equipe do time.
>
> Declaro estar ciente de que:
> - a conta dá acesso à área do atleta (ficha, equipes, mensalidades, pedidos e avisos) e fica
>   no e-mail informado à diretoria;
> - enquanto o atleta for menor de 18 anos, a conta não participa do fórum e o perfil fica
>   privado;
> - os dados são tratados conforme a Política de Privacidade publicada no site, somente para a
>   participação esportiva e o atendimento do atleta;
> - posso pedir a qualquer momento, à diretoria, o acesso, a correção ou a exclusão dos dados,
>   ou o encerramento da conta.
>
> Local e data / Assinatura do responsável / Telefone do responsável

## Texto proposto

---

Declaração do responsável para a conta do atleta

Eu, [nome do responsável], [ ] pai [ ] mãe [ ] responsável legal (indicar: ________), documento de identidade nº ________, autorizo o [PREENCHER: nome oficial do clube], [PREENCHER: CNPJ ou responsável], a criar uma conta pessoal no site do clube para o atleta [nome do atleta], nascido(a) em [data de nascimento], que faz parte de uma equipe do clube, no e-mail ________ .

Declaro estar ciente de que:
- a conta dá acesso à área do atleta: ficha, equipes, mensalidades, pedidos e avisos;
- enquanto o atleta for menor de 18 anos, a conta não participa do fórum e o perfil fica privado;
- os dados do atleta são usados somente para a participação esportiva e o atendimento do atleta, conforme a Política de Privacidade publicada no site;
- esta declaração não autoriza o uso de imagem do atleta, que depende de termo próprio;
- posso pedir, a qualquer momento e sem custo, o acesso, a correção ou a exclusão dos dados, ou o encerramento da conta, pelo e-mail [PREENCHER: canal de privacidade] ou com a diretoria.

Local e data: ________
Assinatura do responsável: ________
Telefone do responsável: ________
Assinatura do atleta, se tiver 16 ou 17 anos: ________

---

## O que mudou

| Item | Antes | Proposta | Motivo |
|---|---|---|---|
| Quem é o clube | só o nome de exibição | nome oficial e documento | LGPD, art. 9º, III |
| Quem assina | "responsável legal" | pai, mãe ou responsável legal, marcado | LGPD, art. 14, § 1º: "pelo menos um dos pais ou pelo responsável legal" |
| E-mail da conta | "fica no e-mail informado à diretoria" | o e-mail é escrito na declaração | prova de qual conta foi autorizada |
| Imagem | não mencionada | diz que a imagem depende de termo próprio | evita que a declaração seja lida como autorização de imagem (LGPD, art. 8º, § 4º) |
| Canal | "à diretoria" | canal de privacidade e diretoria | LGPD, art. 18, e Resolução CD/ANPD nº 2/2022, art. 11 |
| Atleta de 16 ou 17 anos | não assina | assina junto | Código Civil, arts. 4º, I, e 1.634, VII (assistência) |

## Perguntas para o advogado

1. Para atletas de 12 a 17 anos, a base legal da conta deve ser o consentimento do responsável,
   ou basta a execução do contrato com o responsável, observado o melhor interesse (LGPD, art. 14;
   Enunciado CD/ANPD nº 1/2023)?
2. O ECA Digital (Lei nº 15.211/2025 e Decreto nº 12.880/2026) exige algo além disso, como
   supervisão do responsável pelo site, para uma conta que não tem interação entre usuários
   (fórum bloqueado) (`PEN-010`)?
3. A declaração deve ter versão e hash no sistema, como os termos e o termo de imagem? Hoje o
   texto fica fixo no código.
4. Basta a assinatura de um dos responsáveis, mesmo com os pais separados ou em guarda
   compartilhada?
5. Pedir o número do documento de identidade é necessário (minimização, LGPD, art. 6º, III)?

## Fontes

- [LGPD — Lei nº 13.709/2018](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm), arts. 6º, 8º, 9º, 14 e 18;
- [Código Civil](https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm), arts. 3º, 4º e 1.634;
- [ANPD — Enunciado sobre dados de crianças e adolescentes](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-divulga-enunciado-sobre-o-tratamento-de-dados-pessoais-de-criancas-e-adolescentes);
- [ECA Digital — Lei nº 15.211/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm).
