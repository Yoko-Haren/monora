import { finishes, type Product } from './catalog'

export function Art({ item, finish = 0 }: { item: Product; finish?: number }) {
  const n = item.slot
  return (
    <span
      className={'art' + (n < 0 ? ' wave' : '')}
      role="img"
      aria-label={item.name + ' in ' + finishes[finish].name}
      style={{
        filter: finishes[finish].filter,
        backgroundPosition: n < 0 ? 'center' : (n % 3) * 50 + '% ' + Math.floor(n / 3) * 50 + '%',
      }}
    />
  )
}
