import { createStyledHOC, styled } from '@thestralui/core'
import type { SizableTextProps } from '@thestralui/text'
import { SizableText } from '@thestralui/text'

export interface AnchorExtraProps extends Pick<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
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
