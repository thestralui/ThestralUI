import { SameStyle } from '../../../behaviors/control-mode/drawnDesign'
import { PortableMap } from './portable-map'
import type { MapProps } from '../../actions/system-service-button/system-service-types'
export function Map(props: MapProps) {
  return (
    <SameStyle>
      <PortableMap {...props} />
    </SameStyle>
  )
}
