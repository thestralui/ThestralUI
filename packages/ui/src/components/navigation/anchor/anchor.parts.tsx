import { createStyledHOC } from '../../../styling/createStyledHOC'
import { styled } from '../../../styling/styled'
import type { SizableTextProps } from '../../typography/text'
import { SizableText } from '../../typography/text'

export interface AnchorExtraProps extends Pick<
  React.AnchorHTMLAttributes<React.ComponentRef<'a'>>,
  'hrefLang' | 'referrerPolicy' | 'type'
> {
  download?: boolean | string
  href?: string
  target?: string
  rel?: string
}

export type AnchorProps = SizableTextProps & AnchorExtraProps

const AnchorFrame = styled(SizableText, {
  displayName: 'Anchor',
  className: 'tm-anchor',
  render: 'a',
})

export const Anchor = createStyledHOC(
  AnchorFrame,
  ({ href, target, rel, ...props }: AnchorProps, ref) => {
    // the frame renders an `a`, but `styled` types it from SizableText, which
    // does not carry the anchor attributes
    const anchorAttributes = { href, target, rel } as AnchorProps
    return (
      <AnchorFrame
        role={href !== undefined || props.onPress ? 'link' : undefined}
        {...props}
        {...anchorAttributes}
        ref={ref as any}
      />
    )
  }
)
