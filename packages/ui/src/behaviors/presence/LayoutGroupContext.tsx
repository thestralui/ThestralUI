import React from 'react'

interface LayoutGroupContextProps {
  forceRender?: () => void
}

export const LayoutGroupContext = React.createContext<LayoutGroupContextProps>({})
