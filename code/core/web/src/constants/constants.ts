const isProd = process.env.NODE_ENV === 'production'

export const THEME_NAME_SEPARATOR = '_'
export const THEME_CLASSNAME_PREFIX = 't_'
export const FONT_DATA_ATTRIBUTE_NAME = 'data-thestralui-font'

export const MISSING_THEME_MESSAGE =
  !isProd && process.env.NODE_ENV === 'development'
    ? `Can't find ThestralUI configuration.
    
Most of the time this is due to having mis-matched versions of ThestralUI dependencies, or bundlers somehow duplicating them.
First step is to ensure every "thestralui" and "@thestralui/*" dependency is on the same version, we have a CLI tool to help: 

  npx @thestralui/cli check
`
    : `Missing theme.`
