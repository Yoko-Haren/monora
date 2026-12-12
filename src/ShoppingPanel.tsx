import type { Dispatch } from 'react'
import { finishes, lines, usd, type Product } from './catalog'
import { historyLimit, type Action, type DemoOrder, type Shopping } from './shopping'
import { Icon } from './Icons'
import { Art } from './Art'

export type ShoppingPanelName = 'bag' | 'saved' | 'review' | 'receipt' | 'orders'
type Line = ReturnType<typeof lines>[number]

function Summary({ items }: { items: Line[] }) {
  return (
    <div className="summary">
      {items.map((l) => (
        <div className="summary-row" key={l.id}>
          <Art item={l.product} finish={l.index} />
          <div>
            <strong>{l.product.name}</strong> · {finishes[l.index].name}
            <small>
              {l.qty} × {usd(l.product.price)}
            </small>
          </div>
          <span>{usd(l.total)}</span>
        </div>
      ))}
      <div className="flex justify-between pt-4">
        <strong>Demo total</strong>
        <strong>{usd(items.reduce((n, l) => n + l.total, 0))}</strong>
      </div>
    </div>
  )
}

function OrderDate({ order }: { order: DemoOrder }) {
  const date = new Date(order.placedAt)
  return (
    <time dateTime={date.toISOString()}>
      {date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
    </time>
  )
}

type Props = {
  panel: ShoppingPanelName
  shopping: Shopping
  signedIn: boolean
  dispatch: Dispatch<Action>
  open: (panel: ShoppingPanelName | 'explorer') => void
  inspect: (item: Product, finish: number) => void
}

export function ShoppingPanel({ panel, shopping, dispatch, open, inspect, signedIn }: Props) {
  const { saved, bag, orders } = shopping
  const isSaved = panel === 'saved'
  const items = lines(isSaved ? saved : bag)
  const browse = (
    <button className="link" onClick={() => open('explorer')}>
      Browse products <Icon name="arrow" size={17} />
    </button>
  )
  if (panel === 'orders') {
    return (
      <div className="bag">
        <p>
          Up to {historyLimit} recent demo orders are kept{' '}
          {signedIn ? 'in your account' : 'in this browser'}.
        </p>
        {!orders.length && <strong>No demo orders yet.</strong>}
        {orders.map((order, i) => {
          const rows = lines(order.bag)
          return (
            <details key={order.placedAt} className="order" open={i === 0}>
              <summary>
                <OrderDate order={order} />
                <strong>{usd(rows.reduce((n, l) => n + l.total, 0))}</strong>
                <Icon name="down" size={16} />
              </summary>
              <Summary items={rows} />
            </details>
          )
        })}
        <button className="link" onClick={() => open('bag')}>
          Back to bag
        </button>
      </div>
    )
  }
  if (panel === 'receipt' && orders.length) {
    return (
      <div className="bag">
        <div className="notice">
          <Icon name="check" />
          <div>
            <strong>Demo complete</strong>
            <br />
            <OrderDate order={orders[0]} />
          </div>
        </div>
        <p>No payment was taken. Nothing will be shipped.</p>
        <Summary items={lines(orders[0].bag)} />
        <button className="primary" onClick={() => open('orders')}>
          View demo orders
        </button>
        {browse}
      </div>
    )
  }
  if (panel === 'review') {
    return (
      <div className="bag">
        <div className="notice">
          <Icon name="receipt" />
          <div>
            <strong>Simulated checkout</strong>
            <p>No payment or delivery. Confirming saves a demo receipt and empties your bag.</p>
          </div>
        </div>
        <Summary items={items} />
        <button
          className="primary"
          disabled={!items.length}
          onClick={() => {
            dispatch({ type: 'confirm', placedAt: Date.now() })
            open('receipt')
          }}
        >
          Confirm demo order <Icon name="check" size={18} />
        </button>
        <button className="link" onClick={() => open('bag')}>
          Edit bag
        </button>
      </div>
    )
  }
  return (
    <div className="bag">
      {!items.length && (
        <div className="empty-shopping">
          <Icon name={isSaved ? 'heart' : 'bag'} size={32} />
          <h3>{isSaved ? 'No saved items yet' : 'Your bag is empty'}</h3>
          {isSaved && <p>Choose a finish on a product and tap the heart to keep it here.</p>}
          {browse}
        </div>
      )}
      {items.map((l) => (
        <div className="line" key={l.id}>
          <button aria-label={'View ' + l.id} onClick={() => inspect(l.product, l.index)}>
            <Art item={l.product} finish={l.index} />
          </button>
          <div>
            <strong>{l.product.name}</strong> · {finishes[l.index].name}
            {isSaved ? (
              <button
                className="link block-add"
                disabled={bag[l.id] >= 99}
                onClick={() => {
                  dispatch({ type: 'quantity', id: l.id, delta: 1 })
                  open('bag')
                }}
              >
                {bag[l.id] >= 99 ? 'Bag limit reached' : 'Add to bag'}{' '}
                <Icon name="plus" size={15} />
              </button>
            ) : (
              <div className="quantity flex gap-2 items-center">
                <button
                  aria-label={'Decrease ' + l.id}
                  onClick={() => dispatch({ type: 'quantity', id: l.id, delta: -1 })}
                >
                  <Icon name="minus" size={16} />
                </button>
                {l.qty}
                <button
                  aria-label={'Increase ' + l.id}
                  disabled={l.qty >= 99}
                  onClick={() => dispatch({ type: 'quantity', id: l.id, delta: 1 })}
                >
                  <Icon name="plus" size={16} />
                </button>
              </div>
            )}
          </div>
          <div className="flex flex-col items-end">
            <strong>{usd(l.total)}</strong>
            <button
              className="save"
              aria-label={'Save ' + l.id}
              aria-pressed={!!saved[l.id]}
              title={saved[l.id] ? 'Remove from saved items' : 'Save this finish'}
              onClick={() => dispatch({ type: 'toggle', id: l.id })}
            >
              <Icon name="heart" size={19} />
            </button>
          </div>
        </div>
      ))}
      {!isSaved && items.length > 0 && (
        <>
          <div className="flex justify-between text-xl" aria-live="polite">
            <strong>Subtotal</strong>
            {usd(items.reduce((n, l) => n + l.total, 0))}
          </div>
          <button className="primary" onClick={() => open('review')}>
            Try demo checkout <Icon name="arrow" />
          </button>
        </>
      )}
      <div className="shopping-links">
        <button className="link" onClick={() => open(isSaved ? 'bag' : 'saved')}>
          <Icon name={isSaved ? 'bag' : 'heart'} size={17} />
          {isSaved ? 'Your bag' : 'Saved items (' + Object.keys(saved).length + ')'}
        </button>
        <button className="link" onClick={() => open('orders')}>
          <Icon name="receipt" size={17} /> Demo orders
        </button>
      </div>
      {!!items.length && browse}
    </div>
  )
}
