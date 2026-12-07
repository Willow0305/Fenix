'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { BackNav } from '../../../../components/back-link';
import { Icon } from '../../../../components/icon';
import { LiveRefresh } from '../../../../components/live-refresh';
import { MediaImage } from '../../../../components/media-image';
import { OrderPayment } from '../../../../components/payment-instructions';
import { QuantityStepper } from '../../../../components/quantity-stepper';
import { OrderSummary } from '../../../../components/order-summary';
import {
  Alert,
  Empty,
  ErrorSummary,
  Loading,
  PageHeader,
  PhoneField,
  TextArea,
  TextField,
  useSubmit
} from '../../../../components/ui';
import { api, errorMessage } from '../../../../lib/api-client';
import { useAuth } from '../../../../lib/auth-context';
import { backLabelFor } from '../../../../lib/back-navigation';
import { useCart } from '../../../../lib/cart-context';
import { formatMoney, formatPhoneDisplay } from '../../../../lib/format';
import type { CartLine, CouponPreview, Order } from '../../../../lib/store-types';
import { BeneficiariesEditor } from '../../../../components/beneficiaries-editor';
import { CartPersonalization } from '../../../../components/cart-personalization';
import { CouponBox } from '../../../../components/coupon-box';
import { CancelOrder } from '../../../../components/cancel-order';
import { ConsumerRights } from '../../../../components/consumer-rights';
import { DeliveryChoice, type DeliveryState } from '../../../../components/delivery-choice';
import { addressBody, EMPTY_ADDRESS } from '../../../../lib/delivery-types';
import { useResource } from '../../../../lib/use-resource';
import { GuestOrderAccess } from '../../../../components/guest-order-access';

export default function CartPage() {
  const { status, profile } = useAuth();
  const { cart, setQuantity, changeOption, reload } = useCart();
  const [lineError, setLineError] = useState<string | null>(null);
  // Última linha removida, para "Desfazer" (fica até a pessoa agir ou fechar o aviso).
  const [removed, setRemoved] = useState<CartLine | null>(null);
  const undoButton = useRef<HTMLButtonElement>(null);

  // O botão "Remover" some com a linha: o foco vai para "Desfazer", sem voltar ao topo.
  useEffect(() => {
    if (removed) {
      undoButton.current?.focus();
    }
  }, [removed]);
  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    notes: ''
  });
  const [accept, setAccept] = useState(false);
  const [acceptPersonalized, setAcceptPersonalized] = useState(false);
  // Sem conta: avisos do pedido também por WhatsApp, só com a escolha da pessoa (DT-096).
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [coupon, setCoupon] = useState<CouponPreview | null>(null);
  // Retirada ou entrega em casa (DT-075).
  const [delivery, setDelivery] = useState<DeliveryState>({
    fulfillment: 'PICKUP',
    addressId: '',
    address: EMPTY_ADDRESS,
    saveAddress: true
  });
  const [fee, setFee] = useState<number | null>(0);
  // PIX (30 minutos) ou cartão combinado com a diretoria (72 horas) (DT-076).
  const [paymentChoice, setPaymentChoice] = useState<'PIX' | 'CARD' | 'ONLINE_CARD'>('PIX');
  // Cartão pelo site só aparece com o intermediário ligado (DT-079).
  const cardOnline = useResource<{ enabled: boolean; maxInstallments: number }>('/public/card');
  const onlyMembership =
    cart !== null &&
    cart.lines.length > 0 &&
    cart.lines.every((line) => line.fulfillmentType === 'MEMBERSHIP');
  const delivering = delivery.fulfillment === 'DELIVERY' && !onlyMembership;
  const productsTotal = (coupon?.total ?? cart?.total)?.amount ?? '0';
  const grandTotal = (Number(productsTotal) + (delivering ? (fee ?? 0) : 0)).toFixed(2);
  const [result, setResult] = useState<{ order: Order; guestAccessCode: string | null } | null>(
    null
  );
  const authenticated = status === 'authenticated';
  // Cartão pelo site só para conta com e-mail confirmado (DT-100); a API também confere.
  const canPayCardOnline = authenticated && profile?.emailVerified === true;
  const checkout = useSubmit(async () => {
    const created = await api<{ order: Order; guestAccessCode: string | null }>(
      '/orders/checkout',
      {
        method: 'POST',
        body: {
          acceptTerms: accept,
          ...(acceptPersonalized ? { acceptPersonalized: true } : {}),
          ...(authenticated
            ? {}
            : { customerName: form.customerName, customerEmail: form.customerEmail }),
          ...(form.customerPhone ? { customerPhone: form.customerPhone } : {}),
          ...(!authenticated && whatsappOptIn && form.customerPhone ? { whatsappOptIn: true } : {}),
          ...(form.notes ? { notes: form.notes } : {}),
          ...(coupon ? { couponCode: coupon.code } : {}),
          paymentChoice,
          ...(delivering
            ? {
                fulfillment: 'DELIVERY',
                ...(delivery.addressId
                  ? { addressId: delivery.addressId }
                  : {
                      address: addressBody(delivery.address),
                      ...(authenticated ? { saveAddress: delivery.saveAddress } : {})
                    })
              }
            : {})
        }
      }
    );

    setResult(created);
    await reload();
  });

  async function run(action: () => Promise<unknown>) {
    setLineError(null);

    try {
      await action();
    } catch (error) {
      setLineError(errorMessage(error));
      await reload();
    }
  }

  // Linha personalizada é identificada também pela personalização (DT-069).
  const change = (
    line: { variantId: string; personalizationValues: Record<string, string> },
    quantity: number
  ) =>
    run(() =>
      setQuantity(
        line.variantId,
        quantity,
        Object.keys(line.personalizationValues).length > 0 ? line.personalizationValues : undefined
      )
    );

  if (result) {
    const { order, guestAccessCode } = result;

    return (
      <>
        <BackNav href="/loja" label={backLabelFor('/loja')} className="container" />
        <div className="container stack" style={{ paddingTop: '2rem', maxWidth: 860 }}>
          <PageHeader
            title={`Pedido ${order.orderNumber} realizado`}
            description={
              guestAccessCode
                ? 'Enviamos os detalhes para o seu e-mail. Se não chegar em alguns minutos, olhe a caixa de spam.'
                : 'Enviamos os detalhes para o seu e-mail.'
            }
          />
          {guestAccessCode ? (
            <GuestOrderAccess orderNumber={order.orderNumber} code={guestAccessCode} />
          ) : (
            <Alert kind="info">
              Acompanhe em <Link href={`/minha-conta/pedidos/${order.id}`}>Meus pedidos</Link>.
            </Alert>
          )}
          <OrderPayment
            order={order}
            endpoint={guestAccessCode ? '/public/orders/proof' : `/me/orders/${order.id}/proof`}
            extraFields={
              guestAccessCode ? { orderNumber: order.orderNumber, code: guestAccessCode } : {}
            }
            onDone={(updated) => setResult({ order: updated, guestAccessCode })}
          />
          {/* O próximo passo (pagar) vem antes do resumo, que é consulta. */}
          <OrderSummary order={order} />
          <CancelOrder
            order={order}
            {...(guestAccessCode
              ? { guest: { orderNumber: order.orderNumber, code: guestAccessCode } }
              : {})}
            onDone={(updated) => setResult({ order: updated, guestAccessCode })}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <BackNav href="/loja" label="Continuar comprando" className="container" />
      <div className="container stack cart-page">
        <LiveRefresh topics={['store']} onChange={() => void reload()} />
        <PageHeader
          title="Carrinho"
          {...(cart && cart.itemCount > 0
            ? { description: `${cart.itemCount} ${cart.itemCount === 1 ? 'item' : 'itens'}` }
            : {})}
        />
        {cart === null ? <Loading /> : null}
        {cart && cart.lines.length === 0 ? (
          <Empty>
            Seu carrinho está vazio. <Link href="/loja">Ir para a loja</Link>
          </Empty>
        ) : null}
        {lineError ? <Alert kind="error">{lineError}</Alert> : null}
        {/* Região sempre presente: o leitor de tela anuncia quando o texto aparece. */}
        <div role="status">
          {removed ? (
            <div className="removed-notice">
              <span>
                Removido: <strong>{removed.productName}</strong>
              </span>
              <button
                ref={undoButton}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const line = removed;

                  setRemoved(null);
                  void change(line, line.quantity);
                }}
              >
                <Icon name="arrow-counterclockwise" /> Desfazer
              </button>
              <button
                type="button"
                className="btn btn-link removed-close"
                aria-label="Fechar aviso"
                onClick={() => setRemoved(null)}
              >
                <Icon name="x-lg" />
              </button>
            </div>
          ) : null}
        </div>
        {cart && cart.lines.length > 0 ? (
          <div className="checkout-layout">
            <ul className="cart-lines">
              {cart.lines.map((line) => {
                const choices = line.options.filter(
                  (option) => option.variantId === line.variantId || option.available !== 0
                );

                return (
                  <li key={line.id} className="cart-line">
                    <Link href={`/loja/${line.productSlug}`} className="cart-thumb" tabIndex={-1}>
                      <MediaImage src={line.image} alt="" ratio="1/1" fit="contain" sizes="88px" />
                    </Link>
                    <div className="cart-line-body">
                      <Link href={`/loja/${line.productSlug}`} className="cart-line-name">
                        {line.productName}
                      </Link>
                      {line.campaign ? (
                        <small className="muted">Pré-venda · {line.campaign.name}</small>
                      ) : null}
                      {choices.length > 1 ? (
                        <label className="cart-option">
                          <span className="muted">Opção</span>
                          <select
                            value={line.variantId}
                            aria-label={`Opção de ${line.productName}`}
                            onChange={(event) =>
                              void run(() =>
                                changeOption(
                                  line.variantId,
                                  event.target.value,
                                  line.quantity,
                                  line.isPersonalized ? line.personalizationValues : undefined
                                )
                              )
                            }
                          >
                            {choices.map((option) => (
                              <option key={option.variantId} value={option.variantId}>
                                {option.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : (
                        <small className="muted">{line.variantName}</small>
                      )}
                      {line.warning === 'UNAVAILABLE' ? (
                        <span className="field-error">Indisponível. Remova para continuar.</span>
                      ) : null}
                      {line.warning === 'BENEFICIARIES_REQUIRED' ? (
                        <span className="field-error">
                          Informe o nome completo de cada beneficiário e salve.
                        </span>
                      ) : null}
                      {line.isPersonalized ? (
                        <CartPersonalization line={line} onSaved={() => void reload()} />
                      ) : null}
                      {line.fulfillmentType === 'MEMBERSHIP' ? (
                        <BeneficiariesEditor line={line} onSaved={() => void reload()} />
                      ) : null}
                      {line.warning === 'INSUFFICIENT_STOCK' ? (
                        <span className="field-error">
                          {line.available === 1
                            ? 'Só há 1 disponível.'
                            : `Só há ${line.available ?? 0} disponíveis.`}{' '}
                          Ajuste a quantidade.
                        </span>
                      ) : null}
                      <div className="cart-line-actions">
                        <QuantityStepper
                          label={`Quantidade de ${line.productName}`}
                          value={line.quantity}
                          max={Math.min(50, line.available ?? 50) || line.quantity}
                          onChange={(value) => void change(line, value)}
                        />
                        <button
                          type="button"
                          className="btn btn-link cart-remove"
                          onClick={() => {
                            setRemoved(line);
                            void change(line, 0);
                          }}
                        >
                          <Icon name="trash3" /> Remover
                        </button>
                      </div>
                    </div>
                    <div className="cart-line-price">
                      <strong>{formatMoney(line.lineTotal.amount)}</strong>
                      {line.quantity > 1 ? (
                        <small className="muted">{formatMoney(line.unitPrice.amount)} cada</small>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
            <aside className="card checkout-summary" aria-labelledby="resumo-pedido">
              <h2 id="resumo-pedido">Resumo</h2>
              <CouponBox cartTotal={cart.total.amount} applied={coupon} onChange={setCoupon} />
              <div className="cart-totals">
                {coupon || delivering ? (
                  <>
                    <span>Produtos</span>
                    <span>{formatMoney((coupon?.subtotal ?? cart.total).amount)}</span>
                  </>
                ) : null}
                {coupon ? (
                  <>
                    <span>Desconto ({coupon.code})</span>
                    <span>−{formatMoney(coupon.discount.amount)}</span>
                  </>
                ) : null}
                {delivering ? (
                  <>
                    <span>Entrega</span>
                    <span>
                      {fee === null
                        ? 'escolha o bairro'
                        : fee === 0
                          ? 'Grátis'
                          : formatMoney(fee.toFixed(2))}
                    </span>
                  </>
                ) : null}
                <strong>Total</strong>
                <strong>{formatMoney(grandTotal)}</strong>
              </div>
              <ul className="trust-list">
                <li>
                  <Icon name="arrow-counterclockwise" /> 7 dias para desistir depois de receber
                  (exceto personalizados)
                </li>
                <li>
                  <Icon name="shield-check" /> 90 dias de garantia contra defeito
                </li>
              </ul>
            </aside>

            <form
              className="form card checkout-form"
              onSubmit={(event) => void checkout.submit(event)}
            >
              <h2>Finalizar pedido</h2>
              <ErrorSummary error={checkout.error} />
              {status === 'authenticated' && profile ? (
                <p>
                  Pedido em nome de <strong>{profile.name}</strong> ({profile.email}).
                </p>
              ) : (
                <>
                  <p className="muted">
                    Comprando sem conta. <Link href="/entrar?next=/loja/carrinho">Entre</Link> para
                    acompanhar pela sua área.
                  </p>
                  <div className="form-grid">
                    <TextField
                      label="Nome completo"
                      maxLength={160}
                      required
                      autoComplete="name"
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      error={checkout.fieldError('customerName')}
                    />
                    <TextField
                      label="E-mail"
                      maxLength={180}
                      type="email"
                      required
                      autoComplete="email"
                      value={form.customerEmail}
                      onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                      error={checkout.fieldError('customerEmail')}
                    />
                  </div>
                </>
              )}
              <PhoneField
                label="Celular/WhatsApp"
                required={status !== 'authenticated' || !profile?.phone}
                value={form.customerPhone}
                placeholder={profile?.phone ? formatPhoneDisplay(profile.phone) : '(00) 00000-0000'}
                onValueChange={(value) => setForm({ ...form, customerPhone: value })}
                error={checkout.fieldError('customerPhone')}
              />
              {status !== 'authenticated' ? (
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={whatsappOptIn}
                    onChange={(event) => setWhatsappOptIn(event.target.checked)}
                  />
                  <span>
                    Quero receber os avisos deste pedido também pelo WhatsApp (opcional). Dá para
                    desligar quando quiser, na página do pedido.
                  </span>
                </label>
              ) : null}
              {onlyMembership ? null : (
                <DeliveryChoice
                  productsTotal={productsTotal}
                  authenticated={status === 'authenticated'}
                  value={delivery}
                  onChange={setDelivery}
                  onFee={setFee}
                  fieldError={checkout.fieldError}
                />
              )}
              <fieldset className="form-section stack gap-sm">
                <legend>Como pagar</legend>
                <div className="choice-cards">
                  <label className="choice-card">
                    <input
                      type="radio"
                      name="pagamento"
                      checked={paymentChoice === 'PIX'}
                      onChange={() => setPaymentChoice('PIX')}
                    />
                    <span>
                      <strong>
                        <Icon name="qr-code" /> PIX
                      </strong>
                      <small className="muted">
                        Pague em até 30 minutos depois de confirmar o pedido.
                      </small>
                    </span>
                  </label>
                  {cardOnline.data?.enabled && !canPayCardOnline ? (
                    // DT-100: cartão pelo site só com conta de e-mail confirmado.
                    <div className="choice-card is-unavailable">
                      <span>
                        <strong>
                          <Icon name="lock" /> Cartão pelo site
                        </strong>
                        <small className="muted">
                          {authenticated ? (
                            <>
                              Confirme o e-mail da sua conta para pagar com cartão pelo site.{' '}
                              <Link href="/minha-conta">Confirmar meu e-mail</Link>.
                            </>
                          ) : (
                            <>
                              Para pagar com cartão pelo site, é preciso ter conta.{' '}
                              <Link href="/entrar?next=/loja/carrinho">Entre</Link> ou{' '}
                              <Link href="/cadastro">crie uma conta</Link>.
                            </>
                          )}
                        </small>
                      </span>
                    </div>
                  ) : null}
                  {cardOnline.data?.enabled && canPayCardOnline ? (
                    <label className="choice-card">
                      <input
                        type="radio"
                        name="pagamento"
                        checked={paymentChoice === 'ONLINE_CARD'}
                        onChange={() => setPaymentChoice('ONLINE_CARD')}
                      />
                      <span>
                        <strong>
                          <Icon name="credit-card-2-front" /> Cartão pelo site
                        </strong>
                        <small className="muted">
                          Crédito em até {cardOnline.data.maxInstallments}x ou débito, no formulário
                          seguro do Mercado Pago. Pague em até 30 minutos.
                        </small>
                      </span>
                    </label>
                  ) : null}
                  <label className="choice-card">
                    <input
                      type="radio"
                      name="pagamento"
                      checked={paymentChoice === 'CARD'}
                      onChange={() => setPaymentChoice('CARD')}
                    />
                    <span>
                      <strong>
                        <Icon name="credit-card" /> Cartão ou dinheiro
                      </strong>
                      <small className="muted">
                        Combine pelo WhatsApp: maquininha, link ou dinheiro na retirada ou entrega.
                        Reservado por 72 horas.
                      </small>
                    </span>
                  </label>
                </div>
              </fieldset>
              <ConsumerRights compact />
              <TextArea
                label="Observações (opcional)"
                maxLength={2000}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
              {cart.lines.some((line) => line.isPersonalized) ? (
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={acceptPersonalized}
                    onChange={(e) => setAcceptPersonalized(e.target.checked)}
                    required
                  />
                  <span>
                    Estou ciente: o item personalizado é feito sob medida com os dados que informei
                    e a desistência por arrependimento pode ser recusada pela diretoria. Defeito tem
                    garantia.
                  </span>
                </label>
              ) : null}
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={accept}
                  onChange={(e) => setAccept(e.target.checked)}
                />
                <span>
                  Concordo com as <Link href="/termos">regras da loja e termos</Link> e com o uso
                  dos meus dados para processar o pedido.
                </span>
              </label>
              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={checkout.pending || cart.hasWarnings || (delivering && fee === null)}
                >
                  {checkout.pending ? 'Enviando…' : `Confirmar pedido · ${formatMoney(grandTotal)}`}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </>
  );
}
