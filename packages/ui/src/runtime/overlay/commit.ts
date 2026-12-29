export let flushSync: <Result>(callback: () => Result) => Result

export function bindRuntimeOverlayCommit(host: { flushSync: typeof flushSync }) {
  ;({ flushSync } = host)
}
