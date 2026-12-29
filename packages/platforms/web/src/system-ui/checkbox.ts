export function setIndeterminate(host: unknown, value: boolean) {
  const view = (host as React.ComponentRef<'input'> | null)?.ownerDocument?.defaultView
  if (view && host instanceof view.HTMLInputElement) host.indeterminate = value
}
