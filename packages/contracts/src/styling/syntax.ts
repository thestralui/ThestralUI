// Styling asks an optional syntax provider, such as Tailwind, to consume each candidate.
import type { GrammarSourceConfig } from '../../../core/src/style/config/view'

export type StyleFrontendConfig = Omit<GrammarSourceConfig, 'media' | 'themes'> & {
  media?: Readonly<Record<string, unknown>>
  themes?: Readonly<Record<string, unknown>>
}

export type FrontendStaticConfig = {
  baseClassName?: string
  baseStyle?: Record<string, unknown>
  passthroughClassName?: string
  // A variant can also be a callable dynamic descriptor with arbitrary style keys.
  variants?: Record<string, Record<string, any>>
  styleFrontend?: StyleFrontend
}

export type FrontendStaticConfigNormalization = Pick<
  FrontendStaticConfig,
  'baseStyle' | 'passthroughClassName' | 'variants'
>

export type FrontendClassPlanEntry = readonly [
  property: string,
  value: unknown,
  condition?: string,
  modifiers?: readonly string[],
]

export type FrontendClassPlan =
  | 'raw'
  | null
  | readonly FrontendClassPlanEntry[]
  | {
      entries: readonly FrontendClassPlanEntry[]
      preserveRawClass: boolean
    }

export type FrontendClassSink = (entry: FrontendClassPlanEntry) => void

export type StyleFrontend = {
  resolveClassName?: (
    candidate: string,
    config: StyleFrontendConfig,
    sink: FrontendClassSink
  ) => boolean | null
  normalizeStaticConfig?: <Config extends FrontendStaticConfig>(
    staticConfig: Config,
    config: StyleFrontendConfig
  ) => FrontendStaticConfigNormalization
  compose?: (
    collected: Record<string, unknown>
  ) => Record<string, unknown> | null | undefined
}
