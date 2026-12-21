export declare function getNativeColorFactories(platform: string): {
  PlatformColor(...args: Array<string | { fallback: string }>): unknown
  DynamicColorIOS(colors: Record<string, unknown>): unknown
}
export declare function getNativeEvaluationPlatform(os: string): {
  OS: string
  select<T>(values: Record<string, T>): T | undefined
}
