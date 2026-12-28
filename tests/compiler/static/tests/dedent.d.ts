// The fixture dependency dedent 0.7 supports strings and tagged templates.
declare module 'dedent' {
  export default function dedent(
    input: string | TemplateStringsArray,
    ...values: unknown[]
  ): string
}
