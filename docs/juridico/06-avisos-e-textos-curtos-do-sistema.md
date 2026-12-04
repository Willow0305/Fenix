# Avisos e textos curtos que o sistema mostra

> **Para revisão jurídica.** São os textos de aceite, consentimento e direitos que aparecem nas
> telas, copiados do código em 04/12/2026. Diferente dos termos e da política, eles ficam
> fixos no código: mudar um deles exige alteração no sistema. Cada texto traz o arquivo onde
> está.

## 1. Cadastro de conta

Local: `/cadastro` (`apps/web/app/(site)/cadastro/page.tsx`). Caixa de marcação obrigatória;
o sistema grava a versão aceita de cada documento (`DT-089`).

> Li e aceito os termos de uso e a política de privacidade.

## 2. Nova versão dos documentos

Local: aviso que bloqueia a conta até o aceite (`apps/web/components/legal-update-gate.tsx`,
`DT-094`).

> Atualizamos nossos documentos. Para continuar usando a sua conta, leia e aceite a versão nova:
> [lista dos documentos com link]

## 3. "Quero jogar no Fênix" e inscrição em seletiva

Local: `apps/web/components/applicant-form.tsx`. Caixa de marcação obrigatória; o sistema grava
a versão do aviso (`2026-10`) e a data e hora do aceite. Para menores de 18 anos, o formulário
pede nome e celular do responsável; menores de 12 anos não conseguem enviar.

> Concordo que o Fênix use estes dados somente para contato e análise desta inscrição,
> conforme a política de privacidade.

**Ponto para o advogado:** se a base legal proposta for procedimento preliminar a pedido do
titular (LGPD, art. 7º, V), a caixa funciona como ciência, não como consentimento. O texto deve
mudar para "Li a política de privacidade"?

## 4. Avisos por WhatsApp

Local: Minha conta → Notificações (`apps/web/components/notification-preferences.tsx`,
`DT-048`). O aceite e a retirada ficam na auditoria com data, hora, IP e navegador.

> Aceito receber avisos do Fênix Vôlei por WhatsApp no número [número], nas finalidades
> marcadas abaixo. Posso parar quando quiser, aqui mesmo.

Botão para retirar: "Parar de receber por WhatsApp".

## 5. Uso de imagem pela própria conta (atleta maior de idade)

Local: Minha conta → Atleta (`apps/web/components/my-image-authorization.tsx`, `DT-111`). O
termo completo fica num bloco "Ler o termo (versão N)", fechado por padrão.

> Marque só o que você autoriza: [três usos, um a um]
> Botão: "Li o termo e autorizo os usos marcados"

Sem autorização:

> Você não autorizou o uso da sua imagem. O clube não mostra você em fotos, vídeos ou
> transmissões.

Para menores:

> Como você tem menos de 18 anos, quem autoriza é seu responsável: ele assina o termo e entrega
> à diretoria.

**Ponto para o advogado:** o termo fechado num bloco que a pessoa abre se quiser atende ao
"destaque" do art. 8º, § 1º, da LGPD, ou o texto deve aparecer aberto antes do botão?

## 6. Direitos nas compras da loja

Local: `/termos`, abaixo dos termos (`apps/web/components/consumer-rights.tsx`, `DT-070`).
Texto fixo, porque vem da lei e não depende da diretoria.

> **Seus direitos nas compras da loja**
> - **Desistência (art. 49 do CDC):** até 7 dias depois de receber o pedido (ou da ativação, na
>   afiliação), sem precisar dizer o motivo, com estorno integral. Peça em Minha conta › Pedidos
>   (ou em Consultar pedido, se comprou sem conta). Pedido ainda não retirado também pode ser
>   desistido.
> - **Itens personalizados** (nome, número etc.) são feitos sob medida e são difíceis de
>   revender: você pode pedir a desistência, mas a diretoria pode recusar, explicando o motivo.
> - **Defeito (arts. 18 e 26 do CDC):** qualquer item, inclusive personalizado, tem garantia por
>   90 dias depois de receber; a diretoria resolve com troca, conserto ou estorno.
> - **Entrega comprovada:** os prazos contam a partir da foto da entrega feita pela diretoria ou
>   de quando você toca em "Recebi" no pedido.

Versão curta, no carrinho:

> Compra pela internet: você pode desistir em até 7 dias depois de receber, com estorno
> integral; em itens personalizados, a diretoria pode recusar. Todo item tem garantia contra
> defeito por 90 dias.

**Pontos para o advogado:**

1. O CDC, art. 26, prevê 30 dias para produto não durável e 90 dias para durável. "Todo item tem
   garantia por 90 dias" está correto para tudo o que a loja vende?
2. No vício oculto, o prazo começa quando o defeito aparece (art. 26, § 3º), e não na entrega.
   O texto precisa dizer isso?
3. "A diretoria resolve com troca, conserto ou estorno": o CDC, art. 18, § 1º, dá ao fornecedor
   30 dias para consertar e, depois, a escolha é do consumidor. O texto deve dizer isso?

## 7. Produto personalizado

Local: página do produto, abaixo dos campos de personalização
(`apps/web/app/(site)/loja/[slug]/product-purchase.tsx`, `DT-095`). Letra pequena.

> Item personalizado, feito sob medida com os dados acima: a desistência por arrependimento pode
> ser recusada pela diretoria. Defeito tem garantia.

## 8. No pedido

Local: Minha conta → Pedidos e Consultar pedido (`apps/web/components/order-rights.tsx`).

> Mudou de ideia? Você pode desistir da compra até 7 dias depois de receber, com estorno
> integral. Em itens personalizados, a diretoria pode recusar.

Ao pedir a desistência:

> Não é preciso dizer o motivo. A diretoria confere o pedido, recebe o item de volta e faz o
> estorno; em itens personalizados, pode recusar.

Ao relatar defeito:

> Conte o que aconteceu; a diretoria responde com troca, conserto ou estorno.

Depois da entrega comprovada:

> Entrega comprovada em [data]. Desistência até [data]; garantia contra defeito até [data].

**Ponto para o advogado:** o Decreto nº 7.962/2013, art. 5º, § 4º, pede a confirmação imediata
do recebimento do pedido de desistência. O sistema mostra uma mensagem de sucesso na tela e
avisa a diretoria. Basta, ou a pessoa deve receber também por e-mail?
