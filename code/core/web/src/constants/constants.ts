const isProd = process.env.NODE_ENV === 'production'

export {
  THEME_CLASSNAME_PREFIX,
  FONT_DATA_ATTRIBUTE_NAME,
} from '../helpers/styleAttributes'

export const MISSING_THEME_MESSAGE =
  !isProd && process.env.NODE_ENV === 'development'
    ? `Can't find ThestralUI configuration.
    
Most of the time this is due to having mis-matched versions of ThestralUI dependencies, or bundlers somehow duplicating them.
First step is to ensure every "thestralui" and "@thestralui/*" dependency is on the same version, we have a CLI tool to help: 

  npx @thestralui/cli check
`
    : `Missing theme.`
