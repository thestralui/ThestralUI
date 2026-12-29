'use client'

/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict-local
 */

import * as React from 'react'

import { mergeRefs } from '../mergeRefs/index'

export function useMergeRefs(
  ...args: ReadonlyArray<React.Ref<any>>
): (node: HTMLElement | null) => void {
  const [previous, setPrevious] = React.useState(() => ({
    args,
    merged: mergeRefs(...args),
  }))
  if (
    previous.args.length !== args.length ||
    args.some((ref, i) => ref !== previous.args[i])
  ) {
    const next = { args, merged: mergeRefs(...args) }
    setPrevious(next)
    return next.merged
  }
  return previous.merged
}
