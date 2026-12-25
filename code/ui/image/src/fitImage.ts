// Web and non-native hosts use the browser's object-fit behavior.
export const fitImage:
  | ((component: unknown, props: Record<string, any>) => void)
  | undefined = undefined

export const isNativeImage: ((component: unknown) => boolean) | undefined = undefined

export const IntrinsicImage: React.ComponentType<Record<string, any>> | undefined =
  undefined
