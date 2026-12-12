import {
  createStyledHOC,
  getTokenValue,
  styled,
  useThemeScheme,
  withStaticProperties,
} from '@thestralui/core'
import type { Token } from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { StyleSheet } from 'react-native'
import { warnIfOpaqueGlassTint } from './warnIfOpaqueGlassTint'
import { FallbackGlass } from './FallbackGlass.native'
import { materialFrame, PlainFrame } from './materialFrame.native'
import { hasGlassAction, isGlassEnabled } from './material'
import { loadGlassModules } from './nativeModules'
import {
  isSystemGlassPlatform,
  nativeGlassLayout,
  useMaterialColor,
} from './nativeAppearance'
import type { GlassComponent, GlassGroupProps, GlassProps } from './types'

const { GlassView, GlassContainer } = loadGlassModules()
const Frame = styled(YStack, { displayName: 'Glass' })
const Group = styled(YStack, { displayName: 'GlassGroup' })

const LiquidFrame =
  GlassView &&
  materialFrame(
    function Liquid({ materialColor, opaqueTint, ...props }) {
      const scheme = useThemeScheme() ?? 'light'
      const tintColor = useMaterialColor(materialColor)
      if (process.env.NODE_ENV !== 'production')
        warnIfOpaqueGlassTint(materialColor, tintColor, opaqueTint)
      return <GlassView {...props} tintColor={tintColor} colorScheme={scheme} />
    },
    ['materialColor', 'opaqueTint', 'glassEffectStyle', 'isInteractive'],
    false,
    true
  )

const LiquidGroup =
  GlassContainer &&
  styled(
    function NativeGlassGroup({ style, ...props }: any) {
      return (
        <GlassContainer
          {...props}
          style={nativeGlassLayout(StyleSheet.flatten(style) ?? {})}
        />
      )
    },
    { displayName: 'GlassGroup' },
    { inlineProps: new Set(['spacing']) }
  )

const GlassGroup = createStyledHOC(Group, ({ spacing, ...rest }: GlassGroupProps, ref) =>
  LiquidGroup ? (
    <LiquidGroup
      {...rest}
      ref={ref}
      spacing={
        typeof spacing === 'string'
          ? getTokenValue(spacing as Token, 'space')
          : (spacing ?? 0)
      }
    />
  ) : isSystemGlassPlatform() ? (
    <PlainFrame {...rest} ref={ref as any} />
  ) : (
    <Group {...rest} ref={ref as any} />
  )
)

export const Glass: GlassComponent = withStaticProperties(
  createStyledHOC(Frame, (props: GlassProps, ref) => {
    if (!LiquidFrame && !isSystemGlassPlatform())
      return <FallbackGlass {...props} ref={ref} />
    const {
      glassStyle = 'regular',
      tint,
      opaqueTint,
      interactive = false,
      children,
      ...rest
    } = props
    delete rest.surface
    if (!LiquidFrame)
      return (
        <PlainFrame {...rest} ref={ref as any}>
          {children}
        </PlainFrame>
      )
    return (
      <LiquidFrame
        {...rest}
        ref={ref}
        glassEffectStyle={glassStyle}
        isInteractive={
          interactive && hasGlassAction(rest, children) && isGlassEnabled(rest)
        }
        materialColor={tint}
        opaqueTint={opaqueTint}
      >
        {children}
      </LiquidFrame>
    )
  }),
  { Group: GlassGroup }
)
