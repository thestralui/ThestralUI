export let THEME_CLASSNAME_PREFIX: 't_'

export let FONT_DATA_ATTRIBUTE_NAME: 'data-thestralui-font'

export function bindStyleAttributes(host: {
  THEME_CLASSNAME_PREFIX: typeof THEME_CLASSNAME_PREFIX
  FONT_DATA_ATTRIBUTE_NAME: typeof FONT_DATA_ATTRIBUTE_NAME
}) {
  ;({ THEME_CLASSNAME_PREFIX, FONT_DATA_ATTRIBUTE_NAME } = host)
}
