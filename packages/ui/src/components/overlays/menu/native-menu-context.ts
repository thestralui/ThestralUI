'use client'

import type React from 'react'
import { createContext } from 'react'

// one context per runtime: core reads it and the menu packages provide it, so a
// second copy of this module (a bundled core, a duplicated install) must not
// split them into two contexts that never see each other
import { checkedRuntime } from '../../../runtime/runtime'
function menuContext() {
  const runtime = checkedRuntime()
  return (runtime.menuContext ??= createContext(false)) as React.Context<boolean>
}
export const NativeMenuContext: React.Context<boolean> = menuContext()
