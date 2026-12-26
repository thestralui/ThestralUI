'use client'

import { ClientOnly } from '@thestralui/use-did-finish-ssr'
import React from 'react'
import { ComponentContext } from '../contexts/ComponentContext'
import type { AnimationDriver } from '../types'

interface ConfigurationProps {
  animationDriver?: AnimationDriver | null
  disableSSR?: boolean
  children: React.ReactNode
}

export const Configuration = (props: ConfigurationProps) => {
  const current = React.useContext(ComponentContext)

  const { disableSSR = current.disableSSR, animationDriver = current.animationDriver } =
    props
  return (
    <ClientOnly enabled={disableSSR}>
      <ComponentContext.Provider
        {...current}
        disableSSR={disableSSR}
        animationDriver={animationDriver}
      >
        {props.children}
      </ComponentContext.Provider>
    </ClientOnly>
  )
}
