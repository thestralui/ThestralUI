interface MaterialTextMetrics {
  previewTextSp?(size: number): number
  choiceInkOffset?(
    text: string,
    metrics: {
      size: number
      family: string
      weight: string
      lineHeight: number
      maxFontSizeMultiplier: number
    }
  ): number
  extendLineSp?(height: number, extra: number): number
}

export let createMaterialTextMetrics: (read: () => MaterialTextMetrics | undefined) => {
  getMaterialTextPreview: (
    role: {
      size: number
      leading: number
    },
    minimumScale: number
  ) =>
    | {
        size: number
        leading: number
      }
    | undefined
  getMaterialChoiceInsets: (
    text: string,
    role: {
      size: number
      family: string
      weight: string
      lineHeight: number
      maxFontSizeMultiplier: number
      style: {
        padding?: number
      }
    }
  ) =>
    | {
        paddingTop: number
        paddingBottom: number
        marginTop?: number
        marginBottom?: number
        lineHeight?: number
      }
    | undefined
}

export function bindTextMetrics(host: {
  createMaterialTextMetrics: typeof createMaterialTextMetrics
}) {
  ;({ createMaterialTextMetrics } = host)
}
