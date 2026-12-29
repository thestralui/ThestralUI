// forked from radix https://github.com/radix-ui/primitives/blob/main/packages/react/avatar/src/Avatar.tsx

import type { GetProps, ThestralUIElement } from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { styled } from '../../../styling/styled'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { isThestralUIComponent } from '../../../styling/isThestralUIComponent'
import { useEvent } from '../../../runtime/event'
import type { Scope } from '../../../hooks/create-context'
import { createContextScope } from '../../../hooks/create-context'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import type { ImageProps } from '../image'
import { Image } from '../image'
import { Square } from '../../layout/shapes'
import { YStack } from '../../layout/stack'
import * as React from 'react'

const AVATAR_NAME = 'Avatar'

type ScopedProps<P> = P & { __scopeAvatar?: Scope }
const [createAvatarContext, createAvatarScope] = createContextScope(AVATAR_NAME)

type ImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error'

type AvatarContextValue = {
  // mirrors the frame's own size prop; nothing reads it for shape math anymore
  size: AvatarProps['size'] | true
  hasLoadedImage: boolean
  setLoadedCount: React.Dispatch<React.SetStateAction<number>>
}

const [AvatarProvider, useAvatarContext] =
  createAvatarContext<AvatarContextValue>(AVATAR_NAME)

/* -------------------------------------------------------------------------------------------------
 * AvatarImage
 * -----------------------------------------------------------------------------------------------*/

const IMAGE_NAME = 'AvatarImage'

type AvatarImageProps = Partial<ImageProps> & {
  onLoadingStatusChange?: (status: ImageLoadingStatus) => void
}

function isScriptSource(source: string) {
  // URL parsing ignores leading ASCII controls/spaces and tabs or newlines in the scheme.
  let start = 0
  while (source.charCodeAt(start) <= 0x20) start++
  return /^javascript:/i.test(source.slice(start).replace(/[\t\r\n]/g, ''))
}

const AvatarImage = createAvatarImage()
function createAvatarImage() {
  const AvatarImage = createRefComponent<ThestralUIElement, AvatarImageProps>(
    (props: ScopedProps<AvatarImageProps>, forwardedRef) => {
      const {
        __scopeAvatar,
        src,
        source,
        alt = process.env.THESTRALUI_TARGET === 'web'
          ? (props['aria-label'] ?? props.accessibilityLabel ?? '')
          : undefined,
        onLoadingStatusChange,
        onLoad,
        onError,
        ...imageProps
      } = props
      const context = useAvatarContext(IMAGE_NAME, __scopeAvatar)

      const { srcSet, sizes } = imageProps
      const candidate = src ?? source
      const uri =
        candidate && typeof candidate === 'object' && 'uri' in candidate
          ? candidate.uri
          : candidate
      const invalid = typeof uri === 'string' && isScriptSource(uri)
      const hasSource = !invalid && ((uri != null && uri !== '') || !!srcSet)

      // Keep the original request (including native headers and cache policy).
      // Old handlers cannot settle a later request, even when its URL is reused.
      // Native source lists are value descriptions, commonly recreated inline.
      const sourceKey = Array.isArray(uri) ? JSON.stringify(uri) : uri
      const request = React.useMemo(
        () => ({ sourceKey, srcSet, sizes }),
        [sourceKey, srcSet, sizes]
      )
      const initialStatus = hasSource ? 'loading' : 'error'
      const [image, setImage] = React.useState<{
        request: typeof request
        status: ImageLoadingStatus
      }>(() => ({ request, status: initialStatus }))
      if (image.request !== request) setImage({ request, status: initialStatus })

      const { status } = image
      function finish(status: 'loaded' | 'error') {
        setImage((current) =>
          current.request === request ? { request, status } : current
        )
      }

      // A failed or unmounted sibling cannot release another image's fallback.
      const { setLoadedCount } = context
      React.useLayoutEffect(() => {
        if (status !== 'loaded') return
        setLoadedCount((count) => count + 1)
        return () => setLoadedCount((count) => count - 1)
      }, [setLoadedCount, status])
      const notify = useEvent(onLoadingStatusChange)
      React.useEffect(() => {
        notify(status)
      }, [notify, status, request])

      if (!hasSource) return null

      const sourceProps =
        process.env.THESTRALUI_TARGET === 'web'
          ? { src: typeof uri === 'string' || typeof uri === 'number' ? uri : undefined }
          : { src, source }

      return (
        <YStack
          position="absolute"
          inset={0}
          zIndex={1}
          {...(process.env.THESTRALUI_TARGET === 'web' &&
            status === 'error' && { display: 'none' as const })}
          pointerEvents={status === 'loaded' ? 'auto' : 'none'}
        >
          <Image
            alt={alt}
            position="absolute"
            top={0}
            left={0}
            right={0}
            bottom={0}
            objectFit={imageProps.resizeMode == null ? 'cover' : undefined}
            // fill the frame. previously the image was sized to
            // getShapeSize(context.size) — but that resolves a numeric `size`
            // (e.g. <Avatar size={16} />) as a size-TOKEN index (tokens.size[16]),
            // so it got the token-scale value (~224px) instead of 16px, blowing
            // the image far past its frame; object-fit:cover then showed a
            // blurry mis-cropped corner. the frame already owns the size, so the
            // image just fills it — correct for numeric and token sizes alike.
            width="100%"
            height="100%"
            {...imageProps}
            {...sourceProps}
            ref={forwardedRef}
            onError={(event) => {
              finish('error')
              onError?.(event)
            }}
            onLoad={(event) => {
              finish('loaded')
              onLoad?.(event)
            }}
          />
        </YStack>
      )
    }
  )
  AvatarImage.displayName = IMAGE_NAME
  return AvatarImage
}

/* -------------------------------------------------------------------------------------------------
 * AvatarFallback
 * -----------------------------------------------------------------------------------------------*/

const FALLBACK_NAME = 'AvatarFallback'

export const AvatarFallbackFrame = styled(YStack, {
  displayName: FALLBACK_NAME,
  position: 'absolute',
  inset: 0,
  zIndex: 0,
})

type AvatarFallbackExtraProps = {
  /** The delay in milliseconds before the fallback renders. */
  delay?: number
}
type AvatarFallbackProps = GetProps<typeof AvatarFallbackFrame> & AvatarFallbackExtraProps

const AvatarFallback = createAvatarFallback()
function createAvatarFallback() {
  const AvatarFallback = createStyledHOC(
    AvatarFallbackFrame,
    (props: ScopedProps<AvatarFallbackExtraProps>, forwardedRef) => {
      const { __scopeAvatar, delay, ...fallbackProps } = props
      const context = useAvatarContext(FALLBACK_NAME, __scopeAvatar)
      const [canRender, setCanRender] = React.useState(delay === undefined)

      React.useEffect(() => {
        if (delay !== undefined) {
          const timerId = setTimeout(() => setCanRender(true), delay)
          return () => clearTimeout(timerId)
        }
      }, [delay])

      if ((delay !== undefined && !canRender) || context.hasLoadedImage) return null
      const { children } = fallbackProps as AvatarFallbackProps
      // A one-line monogram may need to shrink to fit the fixed frame at
      // large accessibility sizes. Respect explicit text layout choices.
      const initials =
        process.env.THESTRALUI_TARGET === 'native' &&
        React.isValidElement<{ adjustsFontSizeToFit?: boolean; numberOfLines?: number }>(
          children
        ) &&
        isThestralUIComponent(children.type) &&
        children.type.staticConfig.isText
          ? React.cloneElement(children, {
              adjustsFontSizeToFit: children.props.adjustsFontSizeToFit ?? true,
              numberOfLines: children.props.numberOfLines ?? 1,
            })
          : children
      return (
        <AvatarFallbackFrame {...fallbackProps} ref={forwardedRef}>
          {initials}
        </AvatarFallbackFrame>
      )
    }
  )
  AvatarFallback.displayName = FALLBACK_NAME
  return AvatarFallback
}

/* -------------------------------------------------------------------------------------------------
 * Avatar
 * -----------------------------------------------------------------------------------------------*/

export const AvatarFrame = styled(Square, {
  displayName: AVATAR_NAME,
  position: 'relative',
  overflow: 'hidden',
})

type AvatarProps = GetProps<typeof AvatarFrame>

/**
 * @summary A component that displays an image or a fallback icon.
 * @see — Docs https://github.com/roopism/thestralUI
 *
 * @example
 * ```tsx
 * <Avatar circular size="10">
 *  <Avatar.Image
 *    aria-label="Cam"
 *    src="https://images.unsplash.com/photo-1548142813-c348350df52b?&w=150&h=150&dpr=2&q=80"
 *  />
 *  <Avatar.Fallback backgroundColor="blue-10" />
 * </Avatar>
 * ```
 */
const Avatar = createAvatar()
function createAvatar() {
  const Avatar = withStaticProperties(
    createRefComponent<ThestralUIElement, AvatarProps>(
      (props: ScopedProps<AvatarProps>, forwardedRef) => {
        const { __scopeAvatar, size = true, ...avatarProps } = props
        const [loadedCount, setLoadedCount] = React.useState(0)
        return (
          <AvatarProvider
            size={size}
            scope={__scopeAvatar}
            hasLoadedImage={loadedCount > 0}
            setLoadedCount={setLoadedCount}
          >
            <AvatarFrame size={size} {...avatarProps} ref={forwardedRef} />
          </AvatarProvider>
        )
      }
    ),
    {
      Image: AvatarImage,
      Fallback: AvatarFallback,
    }
  )
  Avatar.displayName = AVATAR_NAME
  return Avatar
}

export { createAvatarScope, Avatar, AvatarImage, AvatarFallback }
export type { AvatarProps, AvatarImageProps, AvatarFallbackProps }
