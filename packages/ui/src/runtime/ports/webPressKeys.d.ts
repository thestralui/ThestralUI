export function webPressKeys<Event>(
  props: Record<string, unknown>,
  role: string,
  pressIn?: (event: Event) => void,
  pressOut?: (event: Event) => void
): void
