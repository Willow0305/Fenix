# Termo de autorização de uso de imagem e voz — proposta da versão 2

> **Para revisão jurídica.** Não usar com atletas reais antes da aprovação (`PEN-079`).
> Substitui, depois de aprovado, a versão 1 publicada pelo sistema
> (`apps/api/src/modules/image-consent/domain/image-consent-rules.ts`, `DEFAULT_IMAGE_TERM`).
> Quem assinou a versão 1 continua vinculado a ela até assinar de novo; cada autorização
> guarda a versão exata do texto, com hash SHA-256 (`DT-111`).

| Controle | Valor |
|---|---|
| Versão da proposta | 2 (rascunho 0.2 da documentação) |
| Preparado em | 04/12/2026 |
| Onde fica no sistema | Configurações → Termo de uso de imagem (texto), `/autorizacao-de-imagem` (leitura), `/imprimir/autorizacao-de-imagem` (formulário para assinar) |
| Campos `[PREENCHER]` | identificação do clube, endereço, canal de privacidade e canais oficiais |

## Como o termo funciona no sistema

O **texto abaixo** é o corpo do termo. O formulário impresso acrescenta, em volta dele:

1. **Identificação:** nome e data de nascimento do atleta; quem assina (o próprio atleta maior
   de 18 anos, ou pai, mãe ou responsável legal); nome, CPF, relação com o atleta e telefone de
   quem assina.
2. **Usos autorizados,** marcados um a um com SIM ou NÃO (linha sem marcação vale como NÃO):
   - fotos e vídeos no site e nas redes sociais oficiais do clube;
   - transmissões ao vivo e gravações dos jogos no canal do clube no YouTube;
   - identificar o atleta pelo nome ou apelido esportivo junto da imagem.
3. **Assinaturas:** local e data; assinatura de quem autoriza; assinatura do atleta de 16 ou 17
   anos, que assina junto com o responsável; ciência do atleta de 12 a 15 anos.

Regras que o sistema já aplica (não dependem do texto):

- o banco de dados recusa uma autorização sem nenhum uso marcado;
- atleta menor de 18 anos (ou sem data de nascimento) só é autorizado por pai, mãe ou
  responsável legal, com a via assinada anexada à ficha. O atleta maior de idade também pode
  autorizar pela própria conta;
- retirar a autorização é gratuito e pode ser feito a qualquer momento: a diretoria registra
  ou o próprio atleta faz na conta (inclusive o menor, porque retirar só reduz o uso);
- a autorização nunca é apagada nem reescrita; a retirada grava data, pessoa e motivo;
- a tela Ao vivo mostra os atletas ativos sem autorização para transmissões.

## Texto para publicar

Copie a partir da linha abaixo para Configurações → Termo de uso de imagem. Os títulos
numerados viram títulos na página e no formulário impresso.

---

1. Quem pede a autorização
Este termo é do [PREENCHER: nome oficial do clube], [PREENCHER: CNPJ; enquanto não houver, nome completo e CPF de quem responde pelo clube], com endereço em [PREENCHER: endereço completo], aqui chamado de "clube". Contato para assuntos de privacidade: [PREENCHER: e-mail do canal de privacidade].

2. O que esta autorização permite
Quem assina autoriza o clube, de forma gratuita, a captar, usar e divulgar a imagem (fotos e vídeos) e a voz do atleta identificado neste formulário, registradas em treinos, jogos, campeonatos, seletivas e eventos do clube, somente nos usos marcados com SIM no campo "Usos autorizados". Uso não marcado, ou marcado com NÃO, não está autorizado.

3. Onde a imagem pode aparecer
Somente nos canais oficiais do clube:
- site: [PREENCHER: endereço do site];
- redes sociais: [PREENCHER: perfis oficiais, por exemplo Instagram @...];
- canal no YouTube: [PREENCHER: nome ou endereço do canal].
Se o clube passar a usar outro canal, ele avisará antes, e o novo canal só será usado com nova autorização.

4. Para que a imagem será usada
A imagem e a voz serão usadas apenas para divulgar as atividades esportivas e institucionais do clube. Esta autorização não permite vender ou licenciar a imagem, nem usá-la em propaganda de produtos, patrocinadores ou terceiros. Esses usos dependem de outra autorização, específica e por escrito.

5. Cuidados com o atleta
O clube não divulgará imagem que exponha o atleta a situação vexatória ou constrangedora, que ofenda sua honra ou dignidade, nem imagens feitas em vestiários ou em outros lugares de privacidade. Junto da imagem, o clube não divulgará endereço, telefone, escola, documentos, rotina ou qualquer dado que permita localizar o atleta. Quando o atleta for criança ou adolescente, toda publicação seguirá o seu melhor interesse e o respeito à sua imagem e identidade.

6. Transmissões ao vivo e gravações
Quando o uso de transmissões estiver marcado, os jogos poderão ser mostrados ao vivo, e a gravação poderá ficar disponível no canal do clube no YouTube e no site do clube. O YouTube é um serviço do Google, com regras próprias e servidores também fora do Brasil. Em transmissões com crianças ou adolescentes, o clube pode deixar a gravação como "não listada", visível só para quem tem o link.

7. Sem pagamento e sem obrigação
A autorização é gratuita e não gera pagamento, vínculo de emprego ou qualquer outra obrigação entre as partes. Não autorizar, autorizar só alguns usos ou retirar a autorização depois não impede o atleta de treinar, jogar ou participar de nenhuma atividade do clube.

8. Prazo e como retirar a autorização
A autorização vale a partir da assinatura, por prazo indeterminado, até ser retirada. Ela pode ser retirada a qualquer momento, sem custo e sem precisar explicar o motivo:
- pelo próprio atleta maior de idade, na área do atleta do site ou falando com a diretoria;
- pelo pai, pela mãe ou pelo responsável legal do atleta menor, falando com a diretoria;
- pelo próprio atleta menor, na área do atleta do site, se ele tiver conta.
Ao receber o pedido, o clube para de fazer novos usos da imagem. Se a pessoa pedir, o clube retira, ou deixa como "não listados", em até [PREENCHER: prazo, proposta de 30] dias, os conteúdos sob seu controle em que o atleta possa ser identificado. O que foi publicado antes da retirada continua válido, e o clube não controla cópias feitas por outras pessoas fora dos seus canais.

9. Quando o atleta completar 18 anos
A autorização dada pelo responsável continua valendo depois que o atleta completar 18 anos, mas o próprio atleta passa a poder confirmá-la, mudá-la ou retirá-la a qualquer momento.

10. Dados pessoais e seus direitos
A imagem e a voz são dados pessoais, tratados com base no consentimento de quem assina, conforme a Política de Privacidade publicada no site do clube. A via assinada deste termo fica guardada com acesso restrito à diretoria, para comprovar a autorização e a sua retirada. A qualquer momento, é possível pedir confirmação, acesso, correção, eliminação e informação sobre com quem os dados foram compartilhados, pelo canal de privacidade indicado no item 1.

11. Base legal
Constituição Federal, art. 5º, incisos X e XXVIII, alínea "a"; Código Civil, arts. 3º, 4º, 20 e 1.634, inciso VII; Estatuto da Criança e do Adolescente (Lei nº 8.069/1990), arts. 17 e 18; Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018), arts. 7º, inciso I, 8º, 9º, 14, 18 e 33.

---

## O que mudou em relação à versão 1

| Item | Versão 1 | Proposta | Motivo |
|---|---|---|---|
| Identificação do clube | ausente; só "o clube" | item 1 com nome, documento, endereço e canal | LGPD, art. 9º, III e IV: a pessoa deve saber quem é o controlador e como falar com ele |
| Canais | "canais oficiais do clube" | item 3 lista site, redes e canal do YouTube | LGPD, art. 8º, § 4º: autorização genérica é nula; o lugar da divulgação faz parte da finalidade |
| Novo canal | não previsto | só com nova autorização | LGPD, art. 9º, § 2º: mudança de finalidade pede novo consentimento quando incompatível |
| Retirada pelo menor | só "pelo responsável" | o atleta menor com conta também pode retirar | é o que o sistema já permite (`DT-111`); retirar só reduz o uso |
| Prazo de retirada | 30 dias fixo | `[PREENCHER]`, proposta de 30 | o prazo não tem fonte legal; é decisão a confirmar (`PEN-079`) |
| Assinatura de 16 e 17 anos | só "ciência" a partir de 12 anos | o atleta de 16 ou 17 anos assina junto com o responsável; de 12 a 15, ciência | Código Civil, arts. 3º, 4º, I, e 1.634, VII: até 16 anos o responsável representa; de 16 a 18, assiste (o adolescente assina junto) |
| Guarda da via | "acesso restrito" | explica a finalidade da guarda: provar a autorização e a retirada | LGPD, art. 8º, § 2º: cabe ao controlador provar o consentimento |
| Base legal | sem arts. 3º, 4º, 9º e 1.634 do CC | incluídos | ver as linhas acima |

## Perguntas para o advogado

1. **Identificação sem CNPJ.** Enquanto o CNPJ não sai, quem consta como controlador: a presidente
   em exercício, como pessoa física (`docs/35` §3)? Como atualizar quando a presidência mudar,
   sem invalidar os termos já assinados?
2. **Prazo de retirada.** 30 dias para tirar do ar ou deixar como "não listado" é razoável? Há
   referência melhor?
3. **Maioridade.** A autorização assinada pelo responsável pode continuar valendo depois dos 18
   anos, ou o clube deve pedir que o atleta confirme (o sistema já permite que ele confirme ou
   retire)?
4. **Assistência de 16 e 17 anos.** Confirma a assinatura conjunta do adolescente de 16 e 17 anos
   (Código Civil, art. 1.634, VII)? E a "ciência" de 12 a 15 anos, como boa prática de escuta
   (ECA, arts. 16, II, e 100, parágrafo único, XII)?
5. **CPF de quem assina.** Pedir o CPF no papel é necessário para provar a identidade do
   responsável, ou basta o nome e a relação com o atleta (minimização, LGPD, art. 6º, III)?
6. **Patrocinadores no uniforme.** Uma foto de jogo em que aparece a marca de um patrocinador no
   uniforme, publicada nos canais do clube, cai na proibição do item 4 ("propaganda de
   patrocinadores")? O texto precisa tratar disso?
7. **Direito de arena.** A Lei Geral do Esporte (Lei nº 14.597/2023, art. 160) trata do direito de
   arena da organização esportiva mandante sobre a transmissão do evento. Isso se aplica a jogos
   amadores do clube transmitidos no YouTube, ou a autorização individual basta?
8. **ECA Digital.** A Lei nº 15.211/2025 e o Decreto nº 12.880/2026 mudam algo para o termo ou para
   as transmissões com menores (`PEN-010`)?
9. **Prazo de guarda da via assinada** depois da retirada (proposta: guardar enquanto puder haver
   reclamação sobre o uso; a confirmar).
10. **Elenco público e foto do time.** A autorização do responsável para o elenco do site (`DT-044`)
    e a da foto do time (`DT-081`) passam a depender deste termo?

## Fontes

- [Constituição Federal](https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm), art. 5º, X e XXVIII, "a";
- [Código Civil — Lei nº 10.406/2002](https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm), arts. 3º, 4º, 20 e 1.634;
- [ECA — Lei nº 8.069/1990](https://www.planalto.gov.br/ccivil_03/leis/l8069.htm), arts. 16, 17, 18 e 100;
- [LGPD — Lei nº 13.709/2018](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm), arts. 6º, 7º, 8º, 9º, 14, 18 e 33;
- [Lei Geral do Esporte — Lei nº 14.597/2023](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14597.htm), art. 160;
- [ECA Digital — Lei nº 15.211/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm).
