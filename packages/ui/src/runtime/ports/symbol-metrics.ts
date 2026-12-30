export let systemAdvances: (hydrated: boolean) => { separator: string; overflow: string }

export function bindSymbolMetrics(host: { systemAdvances: typeof systemAdvances }) {
  ;({ systemAdvances } = host)
}
