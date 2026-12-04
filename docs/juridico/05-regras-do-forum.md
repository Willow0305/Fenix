# Regras do Fórum — texto inicial para revisão

> **Para revisão da diretoria e do advogado** (`PEN-075`, `PEN-039`). O fórum usa este texto
> até a diretoria salvar o seu em Painel → Fórum (`DT-108`). Fonte:
> `apps/api/src/modules/content/domain/forum-sanctions.ts` (`DEFAULT_FORUM_RULES`).
> Publicado em `/forum/regras`.

## Como a moderação funciona no sistema

- Participa do fórum quem tem conta. O cadastro pelo site é só para maiores de 18 anos, e a
  conta de atleta menor criada pela diretoria não participa do fórum (`DT-092`).
- Quem tem conta pode denunciar uma mensagem. A denúncia vai para a diretoria.
- A diretoria pode ocultar ou remover mensagens, dar advertência e suspender: por 7 dias, por 30
  dias ou até liberar. Durante a suspensão, a pessoa lê, mas não publica, responde, edita nem
  reage.
- Cada ação de moderação fica registrada, com autor, data e motivo, e não é apagada.

## Texto atual

---

O fórum do Fênix Vôlei é um espaço para atletas, famílias e torcida conversarem sobre o time e o vôlei. Para continuar assim, valem estas regras:

1. Respeito: sem ofensas, xingamentos, ameaças ou provocações contra qualquer pessoa.
2. Sem discriminação: nenhuma mensagem contra raça, cor, gênero, orientação sexual, religião, origem, idade ou deficiência.
3. Privacidade: não publique dados pessoais de outras pessoas (telefone, endereço, documentos, fotos sem autorização).
4. Menores de idade: nenhuma mensagem que exponha ou constranja crianças e adolescentes.
5. Assunto: fale sobre o time, o vôlei e a comunidade; sem propaganda, correntes ou golpes.
6. Verdade: não espalhe boatos nem informações falsas sobre o time, atletas ou a diretoria.

Quem quebra uma regra recebe uma advertência. Se continuar, pode ficar suspenso do fórum por 7 dias, 30 dias ou até a diretoria liberar. Durante a suspensão, a pessoa lê o fórum, mas não publica, responde, edita nem reage. Mensagens que quebram as regras podem ser ocultadas ou removidas.

Viu algo errado? Use "Denunciar" na mensagem: a diretoria analisa.

---

## Sugestões para a revisão

Sem alterar as regras de negócio, estes pontos podem entrar depois que a diretoria decidir:

1. **Recurso.** O texto não diz se a pessoa pode contestar uma advertência ou suspensão, nem a
   quem. Não há recurso no sistema hoje (`PEN-039`).
2. **Casos graves.** O texto prevê advertência antes da suspensão. Ameaça, discriminação ou
   exposição de criança podem justificar suspensão direta? Isso é decisão da diretoria.
3. **Prazo de análise** das denúncias: não definido.
4. **Guarda do histórico** de advertências e suspensões: não definida (`PEN-075`, `PEN-073`).

## Perguntas para o advogado

1. Depois do julgamento do STF de 2025 sobre o art. 19 do Marco Civil da Internet (Temas 987 e
   533), um fórum de clube amador precisa de procedimento próprio de notificação e retirada, ou
   a denúncia que já existe basta?
2. Discriminação por raça e cor é crime (Lei nº 7.716/1989). O clube deve guardar a mensagem
   removida, por quanto tempo, e como atender um pedido de autoridade?
3. É preciso dar à pessoa punida o motivo e a chance de se defender antes da suspensão?

## Fontes

- [Marco Civil da Internet — Lei nº 12.965/2014](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm), arts. 19 a 21;
- [STF — parâmetros para responsabilização de plataformas (Temas 987 e 533)](https://noticias.stf.jus.br/postsnoticias/stf-define-parametros-para-responsabilizacao-de-plataformas-por-conteudos-de-terceiros);
- [Lei nº 7.716/1989](https://www.planalto.gov.br/ccivil_03/leis/l7716.htm).
