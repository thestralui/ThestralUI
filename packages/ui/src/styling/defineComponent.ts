/** Attach metadata to a newly created component before it escapes the factory. */
export function defineComponent<A, B extends object>(
  component: A & object,
  properties: B
): A & B {
  return Object.assign(component, properties)
}
