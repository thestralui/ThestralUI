'use client'

import { useEffect, useLayoutEffect } from 'react'
import * as cancellation from '@thestralui/web/overlay/idle/errors'
import {
  createAsyncEffect,
  type AsyncEffectCallback,
} from '@thestralui/ui/hooks/use-async/index'

const useHostedEffect = /* @__PURE__ */ createAsyncEffect(cancellation)

export function useAsyncEffect(cb: AsyncEffectCallback, deps: any[] = []): void {
  useHostedEffect(useEffect, cb, deps)
}

export function useAsyncLayoutEffect(cb: AsyncEffectCallback, deps: any[] = []): void {
  useHostedEffect(useLayoutEffect, cb, deps)
}

export function useAsyncEffectOfType(
  type: Function,
  cb: AsyncEffectCallback,
  deps: any[] = []
): void {
  useHostedEffect(type, cb, deps)
}
