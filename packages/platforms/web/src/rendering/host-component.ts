// Only decorate a newly created component, never a shared host or imported object.
export function hostComponent<T extends object, S extends object>(
  component: T,
  properties: S
): T & S {
  return Object.assign(component, properties)
}
