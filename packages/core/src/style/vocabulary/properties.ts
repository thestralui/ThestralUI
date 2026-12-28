import { cssStyleProps, cssStylePropsUnitless } from './cssStyleProps'
import {
  nonAnimatableWebTextProps,
  nonAnimatableWebViewProps,
  webOnlyStylePropsText,
  webOnlyStylePropsView,
} from './webOnlyStyleProps'
import { toStylePropsObject as toObj } from './toStylePropsObject'

export function createStyleProperties(web: boolean, grid: boolean, isAndroid: boolean) {
  const cssShorthandLonghands = /* @__PURE__ */ toObj(
    'borderWidth borderStyle borderColor borderTopWidth borderTopStyle borderTopColor borderRightWidth borderRightStyle borderRightColor borderBottomWidth borderBottomStyle borderBottomColor borderLeftWidth borderLeftStyle borderLeftColor outlineWidth outlineStyle outlineColor outlineOffset'
  )

  const cssTextColors = /* @__PURE__ */ toObj('color textDecorationColor')
  const textColors = /* @__PURE__ */ toObj(cssTextColors, 'textShadowColor')

  const inputColors = /* @__PURE__ */ toObj(
    'placeholderTextColor selectionColor cursorColor selectionHandleColor'
  )

  const nonAnimatableViewProps = /* @__PURE__ */ toObj(
    'alignContent alignItems alignSelf backfaceVisibility borderCurve borderStyle boxSizing cursor direction display flexDirection flexWrap isolation justifyContent mixBlendMode outlineStyle overflow pointerEvents position visibility'
  )

  const nonAnimatableFontProps = /* @__PURE__ */ toObj(
    'fontFamily fontStyle fontVariant fontVariationSettings textTransform'
  )

  const cssTextAlignmentProps = /* @__PURE__ */ toObj(
    'textAlign textDecorationLine textDecorationStyle userSelect'
  )

  const nonAnimatableTextOnlyProps = /* @__PURE__ */ toObj(
    cssTextAlignmentProps,
    'writingDirection'
  )

  const nonAnimatableUnitlessProps = /* @__PURE__ */ toObj('WebkitLineClamp lineClamp')

  const webOnlyUnitlessProps = /* @__PURE__ */ toObj(
    'animationIterationCount borderImageOutset borderImageSlice borderImageWidth columnCount flexOrder flexPositive flexNegative order orphans tabSize widows zoom scaleZ'
  )

  /**
   * CSS Grid layout props. Web-only by default — Yoga (React Native's layout
   * engine) has no stable CSS Grid support (see facebook/yoga#1865).
   *
   * To enable on native with an experimental Yoga build, set the
   * `THESTRALUI_CSS_GRID` environment variable to `"1"`.
   */
  const cssGridProps = /* @__PURE__ */ toObj(
    'gridTemplateColumns gridTemplateAreas gridRow gridRowEnd gridRowGap gridRowStart gridColumn gridColumnEnd gridColumnGap gridColumnStart'
  )

  const enableCSSGrid = web || grid

  const nonAnimatableStyleProps = /* @__PURE__ */ toObj(
    nonAnimatableViewProps,
    nonAnimatableFontProps,
    nonAnimatableTextOnlyProps,
    web ? nonAnimatableUnitlessProps : undefined,
    enableCSSGrid ? cssGridProps : undefined,
    web ? nonAnimatableWebViewProps : undefined,
    web ? nonAnimatableWebTextProps : undefined
  )

  const stylePropsUnitless = /* @__PURE__ */ toObj(
    web ? cssStylePropsUnitless : undefined,
    web ? nonAnimatableUnitlessProps : undefined,
    web ? webOnlyUnitlessProps : undefined,
    enableCSSGrid ? cssGridProps : undefined,
    'aspectRatio flex flexGrow flexShrink fontWeight opacity zIndex scale scaleX scaleY shadowOpacity'
  )

  const stylePropsTransform = /* @__PURE__ */ toObj(
    'x y scale perspective scaleX scaleY skewX skewY matrix rotate rotateY rotateX rotateZ'
  )

  const stylePropsFont = /* @__PURE__ */ toObj(
    nonAnimatableFontProps,
    'fontSize fontWeight letterSpacing lineHeight'
  )

  const stylePropsTextOnly = /* @__PURE__ */ toObj(
    stylePropsFont,
    nonAnimatableTextOnlyProps,
    textColors,
    'textShadow textShadowOffset textShadowRadius textDecoration verticalAlign',
    web ? 'font' : undefined,
    web ? webOnlyStylePropsText : undefined
  )

  const stylePropsView = /* @__PURE__ */ toObj(
    nonAnimatableViewProps,
    'borderBottomWidth borderLeftWidth borderRightWidth borderBlockWidth borderBlockEndWidth borderBlockStartWidth borderInlineWidth borderInlineEndWidth borderInlineStartWidth borderTopWidth borderWidth transform transformOrigin borderEndWidth borderStartWidth bottom end flexBasis gap columnGap rowGap left margin marginBlock marginBlockEnd marginBlockStart marginInline marginInlineStart marginInlineEnd marginBottom marginEnd marginHorizontal marginLeft marginRight marginStart marginTop marginVertical padding paddingBottom paddingInline paddingBlock paddingBlockEnd paddingBlockStart paddingInlineEnd paddingInlineStart paddingEnd paddingHorizontal paddingLeft paddingRight paddingStart paddingTop paddingVertical right start top inset insetBlock insetBlockEnd insetBlockStart insetInline insetInlineEnd insetInlineStart shadowOffset backgroundColor borderColor borderBlockStartColor borderBlockEndColor borderBlockColor borderBottomColor borderInlineColor borderInlineStartColor borderInlineEndColor borderTopColor borderLeftColor borderRightColor borderEndColor borderStartColor shadowColor outlineColor',
    web ? 'caretColor' : undefined,
    'borderRadius borderTopLeftRadius borderTopRightRadius borderBottomLeftRadius borderBottomRightRadius borderTopStartRadius borderTopEndRadius borderBottomStartRadius borderBottomEndRadius borderStartStartRadius borderStartEndRadius borderEndStartRadius borderEndEndRadius width height minWidth minHeight maxWidth maxHeight blockSize minBlockSize maxBlockSize inlineSize minInlineSize maxInlineSize shadowRadius',
    stylePropsTransform,
    stylePropsUnitless,
    isAndroid ? { elevationAndroid: true } : undefined,
    'boxShadow border borderBlock borderInline filter background backgroundImage experimental_backgroundImage outline outlineOffset outlineWidth',
    // svg paint: react-native-svg reads these from style, as css does
    'fill stroke strokeWidth',
    web ? webOnlyStylePropsView : undefined,
    web ? cssStyleProps : undefined,
    web
      ? /* @__PURE__ */ toObj(
          stylePropsFont,
          cssTextColors,
          cssTextAlignmentProps,
          nonAnimatableWebTextProps,
          'textShadow textDecoration verticalAlign font'
        )
      : undefined
  )

  const stylePropsText = /* @__PURE__ */ toObj(stylePropsView, stylePropsTextOnly)

  const stylePropsInput = /* @__PURE__ */ toObj(stylePropsText, inputColors)

  // native recognizes css names so unsupported styles cannot become host props.
  const stylePropsAll = /* @__PURE__ */ toObj(
    stylePropsInput,
    cssStyleProps,
    cssGridProps,
    webOnlyStylePropsView,
    nonAnimatableWebTextProps,
    'font',
    nonAnimatableUnitlessProps,
    webOnlyUnitlessProps
  )

  const validStyles = stylePropsView
  return {
    cssShorthandLonghands,
    nonAnimatableStyleProps,
    stylePropsUnitless,
    stylePropsTransform,
    stylePropsTextOnly,
    stylePropsView,
    stylePropsText,
    stylePropsInput,
    stylePropsAll,
    validStyles,
  }
}
