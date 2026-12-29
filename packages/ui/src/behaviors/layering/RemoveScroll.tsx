import { DocumentMarker } from '../../runtime/overlay/document'
import type { ReactNode } from 'react'
import { useDisableBodyScroll } from '../../runtime/overlay/scroll-lock'

export type RemoveScrollProps = {
  enabled?: boolean
  children?: React.ReactNode
}

export const RemoveScroll = (props: RemoveScrollProps): ReactNode => {
  const { start, end } = useDisableBodyScroll(Boolean(props.enabled))
  return (
    <>
      <DocumentMarker ref={start} />
      {props.children}
      <DocumentMarker ref={end} />
    </>
  )
}
