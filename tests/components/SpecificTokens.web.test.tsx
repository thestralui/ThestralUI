import type { SpecificTokens } from 'thestralui/unstyled'
import type { SpecificTokens as UnstyledTokens } from 'thestralui/unstyled'
import { expectTypeOf, test } from 'vitest'

test('the public UI entry points resolve category-qualified tokens', () => {
  expectTypeOf<SpecificTokens>().not.toBeAny()
  expectTypeOf<SpecificTokens>().not.toBeNever()
  expectTypeOf<SpecificTokens>().toExtend<`${string}.${string}`>()
  expectTypeOf<UnstyledTokens>().toEqualTypeOf<SpecificTokens>()
})
