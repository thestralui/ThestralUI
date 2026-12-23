import {
  createStyledHOC,
  getTokenValue,
  styled,
  withStaticProperties,
} from '@thestralui/core'
import type { Token } from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { StyleSheet } from 'react-native'
import { warnIfOpaqueGlassTint } from './warnIfOpaqueGlassTint'
import { isAndroid, resolveControl, guardDrawnControl } from '@thestralui/constants'
import { MaterialSurface } from './MaterialSurface.native'
import { materialFrame } from './materialFrame.native'
import { hasGlassAction, isGlassEnabled } from './material'
import { loadGlassModules } from './nativeModules'
import { nativeGlassLayout, useMaterialColor } from './nativeAppearance'
import type { GlassComponent, GlassGroupProps, GlassProps } from './types'

const { GlassView, GlassContainer } = loadGlassModules()
const Frame = styled(YStack, { displayName: 'Glass' })
const Group = styled(YStack, { displayName: 'GlassGroup' })

const LiquidFrame = materialFrame(
  function Liquid({ materialColor, opaqueTint, materialAppearance, ...props }) {
    const tintColor = useMaterialColor(materialColor)
    if (process.env.NODE_ENV !== 'production')
      warnIfOpaqueGlassTint(materialColor, tintColor, opaqueTint)
    return <GlassView {...props} tintColor={tintColor} colorScheme={materialAppearance} />
  },
  [
    'materialColor',
    'materialAppearance',
    'opaqueTint',
    'glassEffectStyle',
    'isInteractive',
  ],
  false,
  true
)

const LiquidGroup = styled(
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

function MaterialGroup(props: React.ComponentProps<typeof Group>) {
  const entry = resolveControl('GlassGroup')
  if (entry.kind !== 'drawn' || !guardDrawnControl('GlassGroup', entry.reason))
    return null
  return <Group {...props} />
}

const GlassGroup = createStyledHOC(Group, ({ spacing, ...rest }: GlassGroupProps, ref) =>
  isAndroid ? (
    <MaterialGroup {...rest} ref={ref as any} />
  ) : (
    <LiquidGroup
      {...rest}
      ref={ref}
      spacing={
        typeof spacing === 'string'
          ? getTokenValue(spacing as Token, 'space')
          : (spacing ?? 0)
      }
    />
  )
)

export const Glass: GlassComponent = withStaticProperties(
  createStyledHOC(Frame, (props: GlassProps, ref) => {
    if (isAndroid) return <MaterialSurface {...props} ref={ref} />
    const {
      glassStyle = 'regular',
      tint,
      opaqueTint,
      interactive = false,
      children,
      ...rest
    } = props
    delete rest.surface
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
