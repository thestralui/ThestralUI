// Browser and custom image hosts already understand their own source sets.
export const resolveSourceSet:
  | ((component: unknown, props: Record<string, any>) => void)
  | undefined = undefined
