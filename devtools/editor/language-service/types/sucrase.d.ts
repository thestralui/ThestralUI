// Sucrase ships declarations in a separate dist/types tree.
declare module 'sucrase/dist/parser/index.js' {
  export { parse } from 'sucrase/dist/types/parser/index'
}

declare module 'sucrase/dist/parser/tokenizer/types.js' {
  type Tokens = typeof import('sucrase/dist/types/parser/tokenizer/types').TokenType
  export const TokenType: { readonly [K in Extract<keyof Tokens, string>]: Tokens[K] }
}
