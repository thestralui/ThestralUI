export let orderItems: <Item extends { ref: { current: unknown } }>(
  container: unknown,
  items: Item[]
) => Item[]

export function bindRuntimeOverlayOrder(host: { orderItems: typeof orderItems }) {
  ;({ orderItems } = host)
}
