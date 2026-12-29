import type { Vector } from '../../../../contracts/src/rendering/vector'
import { createElement, forwardRef, type SVGProps } from 'react'

type SvgTag = keyof SVGElementTagNameMap | 'shape'
type SvgHost<Tag extends SvgTag> = Tag extends keyof SVGElementTagNameMap
  ? SVGElementTagNameMap[Tag]
  : SVGElement
type NativeAliases = { testID?: string; accessibilityLabel?: string }

// react-native props that have no DOM spelling. react-native-svg's own web
// build runs props through react-native-web's createDOMProps, which performs
// this translation; without it these land on the svg element verbatim and
// React warns ("React does not recognize the testID prop on a DOM element").
const svgElement = <Tag extends SvgTag>(tag: Tag) =>
  forwardRef<SvgHost<Tag>, SVGProps<SvgHost<Tag>> & NativeAliases>(
    ({ testID, accessibilityLabel, ...rest }, ref) =>
      createElement(tag, {
        ...rest,
        ...(testID === undefined ? {} : { 'data-testid': testID }),
        ...(accessibilityLabel === undefined ? {} : { 'aria-label': accessibilityLabel }),
        ref,
      })
  )

export const Circle = svgElement('circle') satisfies Vector['Circle']
export const ClipPath = svgElement('clipPath') satisfies Vector['ClipPath']
export const Defs = svgElement('defs') satisfies Vector['Defs']
export const Ellipse = svgElement('ellipse') satisfies Vector['Ellipse']
export const FeBlend = svgElement('feBlend')
export const FeColorMatrix = svgElement('feColorMatrix')
export const FeComponentTransfer = svgElement('feComponentTransfer')
export const FeComposite = svgElement('feComposite')
export const FeConvolveMatrix = svgElement('feConvolveMatrix')
export const FeDiffuseLighting = svgElement('feDiffuseLighting')
export const FeDisplacementMap = svgElement('feDisplacementMap')
export const FeDistantLight = svgElement('feDistantLight')
export const FeDropShadow = svgElement('feDropShadow')
export const FeFlood = svgElement('feFlood')
export const FeFuncA = svgElement('feFuncA')
export const FeFuncB = svgElement('feFuncB')
export const FeFuncG = svgElement('feFuncG')
export const FeFuncR = svgElement('feFuncR')
export const FeGaussianBlur = svgElement('feGaussianBlur')
export const FeImage = svgElement('feImage')
export const FeMerge = svgElement('feMerge')
export const FeMergeNode = svgElement('feMergeNode')
export const FeMorphology = svgElement('feMorphology')
export const FeOffset = svgElement('feOffset')
export const FePointLight = svgElement('fePointLight')
export const FeSpecularLighting = svgElement('feSpecularLighting')
export const FeSpotLight = svgElement('feSpotLight')
export const FeTile = svgElement('feTile')
export const FeTurbulence = svgElement('feTurbulence')
export const Filter = svgElement('filter')
export const ForeignObject = svgElement('foreignObject')
export const G = svgElement('g') satisfies Vector['G']
export const Image = svgElement('image')
export const Line = svgElement('line') satisfies Vector['Line']
export const LinearGradient = svgElement(
  'linearGradient'
) satisfies Vector['LinearGradient']
export const Marker = svgElement('marker')
export const Mask = svgElement('mask')
export const Path = svgElement('path') satisfies Vector['Path']
export const Pattern = svgElement('pattern')
export const Polygon = svgElement('polygon') satisfies Vector['Polygon']
export const Polyline = svgElement('polyline') satisfies Vector['Polyline']
export const RadialGradient = svgElement('radialGradient')
export const Rect = svgElement('rect') satisfies Vector['Rect']
export const Shape = svgElement('shape')
export const Stop = svgElement('stop') satisfies Vector['Stop']
export const Svg = svgElement('svg') satisfies Vector['Svg']
export const Symbol = svgElement('symbol')
export const Text = svgElement('text') satisfies Vector['Text']
export const TextPath = svgElement('textPath')
export const TSpan = svgElement('tspan')
export const Use = svgElement('use')

export default Svg
