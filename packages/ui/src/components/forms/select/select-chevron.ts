// appearance: none drops the platform arrow, so the skin draws its own chevron:
// two 5px gradient strokes in currentColor (it follows the theme), centered in
// where the trigger's 16px icon sits, one 16px box in from the inline padding
const chevronStops =
  'transparent calc(50% - 0.75px), currentColor calc(50% - 0.75px) calc(50% + 0.75px), transparent calc(50% + 0.75px)'

export const selectChevron = {
  backgroundImage: `linear-gradient(45deg, ${chevronStops}), linear-gradient(-45deg, ${chevronStops})`,
  backgroundRepeat: 'no-repeat',
  backgroundSize: '5px 5px',
} as const

export function selectChevronInsets<Padding extends string>(padding: Padding) {
  return {
    paddingInlineStart: padding,
    paddingInlineEnd: `calc(${padding} + 20px)` as const,
    backgroundPosition: `calc(100% - ${padding} - 7.75px) 50%, calc(100% - ${padding} - 3.25px) 50%`,
  } as const
}
