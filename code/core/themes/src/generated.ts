// @ts-nocheck
export type Theme = {
  'color-1': string
  'color-2': string
  'color-3': string
  'color-4': string
  'color-5': string
  'color-6': string
  'color-7': string
  'color-8': string
  'color-9': string
  'color-10': string
  'color-11': string
  background: string
  'background-hover': string
  'background-press': string
  'background-focus': string
  'background-active': string
  'border-color': string
  'border-color-hover': string
  'border-color-press': string
  'border-color-focus': string
  color: string
  'color-hover': string
  'color-press': string
  'color-focus': string
  'placeholder-color': string
  'outline-color': string
  'shadow-color': string
  'accent-background': string
  'accent-color': string
  'border-color-disabled': string
  'shadow-1': string
  'shadow-2': string
  'shadow-3': string
  'shadow-4': string
  'shadow-5': string
  'shadow-6': string
  'shadow-7': string
}

function t(a: number[], scheme?: 'light' | 'dark') {
  let res: Record<string, string> = {}
  for (const [ki, vi] of a.entries()) {
    res[ks[ki] as string] = colors[vi] as string
  }
  if (scheme)
    Object.defineProperty(res, Symbol.for('thestralui.theme.scheme'), { value: scheme })
  return res as Theme
}
export const colors = [
  '#faf9fb',
  '#eceaee',
  '#dfdbe3',
  '#d1cdd7',
  '#bab7c3',
  '#a19faa',
  '#8a8794',
  '#6a6872',
  '#54515a',
  '#3d3a41',
  '#1c1b1e',
  '#ffffff',
  'rgba(0, 0, 0, 0.1)',
  '#155dfc',
  '#eff6ff',
  'rgba(0, 0, 0, 0.03)',
  'rgba(0, 0, 0, 0.06)',
  'rgba(0, 0, 0, 0.17)',
  'rgba(0, 0, 0, 0.26)',
  'rgba(0, 0, 0, 0.36)',
  'rgba(0, 0, 0, 0.5)',
  '#dbeafe',
  '#bedbff',
  '#8ec5ff',
  '#51a2ff',
  '#2b7fff',
  '#1447e6',
  '#193cb8',
  '#1c398e',
  '#162456',
  '#68afff',
  '#000000',
  'rgba(0, 0, 0, 0.33)',
  'rgba(0, 0, 0, 0.15)',
  'rgba(0, 0, 0, 0.23)',
  'rgba(0, 0, 0, 0.45)',
  'rgba(0, 0, 0, 0.65)',
  'rgba(0, 0, 0, 0.8)',
  'rgba(0, 0, 0, 0.9)',
  '#fef2f2',
  '#ffe2e2',
  '#ffc9c9',
  '#ffa2a2',
  '#ff6467',
  '#fb2c36',
  '#e7000b',
  '#c10007',
  '#9f0712',
  '#82181a',
  '#460809',
  '#ffcccc',
  '#ffa7a7',
  '#ff8d8e',
  '#fefce8',
  '#fef9c2',
  '#fff085',
  '#ffdf20',
  '#fdc700',
  '#f0b100',
  '#d08700',
  '#a65f00',
  '#894b00',
  '#733e0a',
  '#432004',
  '#fef7b3',
  '#f0fdf4',
  '#dcfce7',
  '#b9f8cf',
  '#7bf1a8',
  '#05df72',
  '#00c950',
  '#00a63e',
  '#008236',
  '#016630',
  '#0d542b',
  '#032e15',
]

const ks = [
  'color-1',
  'color-2',
  'color-3',
  'color-4',
  'color-5',
  'color-6',
  'color-7',
  'color-8',
  'color-9',
  'color-10',
  'color-11',
  'background',
  'background-hover',
  'background-press',
  'background-focus',
  'background-active',
  'border-color',
  'border-color-hover',
  'border-color-press',
  'border-color-focus',
  'color',
  'color-hover',
  'color-press',
  'color-focus',
  'placeholder-color',
  'outline-color',
  'shadow-color',
  'accent-background',
  'accent-color',
  'border-color-disabled',
  'shadow-1',
  'shadow-2',
  'shadow-3',
  'shadow-4',
  'shadow-5',
  'shadow-6',
  'shadow-7',
]

const n1 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 11, 1, 11, 11, 2, 3, 2, 3, 10, 10, 10, 10, 7, 6,
    12, 13, 14, 6, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n2 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 0, 2, 0, 0, 3, 4, 3, 4, 10, 10, 10, 10, 7, 7, 12,
    13, 14, 7, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n3 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 2, 1, 3, 1, 1, 4, 5, 4, 5, 10, 10, 10, 10, 8, 7, 12,
    13, 14, 7, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n4 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 3, 2, 4, 2, 2, 5, 6, 5, 6, 10, 10, 10, 10, 8, 7, 12,
    13, 14, 7, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n5 = t(
  [
    14, 21, 22, 23, 24, 25, 13, 26, 27, 28, 29, 21, 14, 22, 14, 14, 23, 24, 23, 24, 26,
    26, 26, 26, 26, 25, 12, 13, 14, 25, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n6 = t(
  [
    14, 21, 22, 23, 24, 25, 13, 26, 27, 28, 29, 22, 21, 23, 21, 21, 24, 25, 24, 25, 27,
    27, 27, 27, 26, 13, 12, 13, 14, 13, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n7 = t(
  [
    14, 21, 22, 23, 24, 25, 13, 26, 27, 28, 29, 23, 22, 30, 22, 22, 25, 13, 25, 13, 28,
    28, 28, 28, 27, 26, 12, 13, 14, 26, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n8 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 10, 9, 31, 9, 9, 8, 7, 8, 7, 0, 0, 0, 0, 5, 4, 32,
    13, 14, 7, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n9 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 9, 8, 10, 8, 8, 7, 6, 7, 6, 0, 0, 0, 0, 4, 4, 32,
    13, 14, 6, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n10 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 8, 7, 9, 7, 7, 6, 5, 6, 5, 0, 0, 0, 0, 3, 4, 32, 13,
    14, 4, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n11 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 7, 6, 8, 6, 6, 5, 4, 5, 4, 0, 0, 0, 0, 1, 3, 32, 13,
    14, 3, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n12 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 11, 11, 11, 2, 2, 2, 2, 10, 10, 10, 10, 7,
    6, 12, 13, 14, 6, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n13 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 0, 0, 0, 0, 3, 3, 3, 3, 10, 10, 10, 10, 7, 6, 12,
    13, 14, 6, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n14 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 1, 1, 1, 1, 4, 4, 4, 4, 10, 10, 10, 10, 7, 7, 12,
    13, 14, 7, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n15 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 2, 2, 2, 2, 2, 5, 5, 5, 5, 10, 10, 10, 10, 8, 7, 12,
    13, 14, 7, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n16 = t(
  [
    39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 40, 39, 50, 39, 39, 42, 43, 42, 43, 46,
    46, 46, 46, 46, 44, 12, 13, 14, 44, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n17 = t(
  [
    39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 41, 40, 51, 40, 40, 43, 44, 43, 44, 47,
    47, 47, 47, 47, 45, 12, 13, 14, 45, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n18 = t(
  [
    39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 42, 41, 52, 41, 41, 44, 45, 44, 45, 48,
    48, 48, 48, 48, 46, 12, 13, 14, 46, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n19 = t(
  [
    53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 54, 53, 64, 53, 53, 56, 57, 56, 57, 60,
    60, 60, 60, 60, 60, 12, 13, 14, 60, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n20 = t(
  [
    53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 55, 54, 56, 54, 54, 57, 58, 57, 58, 61,
    61, 61, 61, 61, 60, 12, 13, 14, 60, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n21 = t(
  [
    53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 56, 55, 57, 55, 55, 58, 59, 58, 59, 62,
    62, 62, 62, 61, 60, 12, 13, 14, 60, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n22 = t(
  [
    65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 66, 65, 67, 65, 65, 68, 69, 68, 69, 72,
    72, 72, 72, 72, 72, 12, 13, 14, 72, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n23 = t(
  [
    65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 67, 66, 68, 66, 66, 69, 70, 69, 70, 73,
    73, 73, 73, 73, 72, 12, 13, 14, 72, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n24 = t(
  [
    65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 68, 67, 69, 67, 67, 70, 71, 70, 71, 74,
    74, 74, 74, 73, 72, 12, 13, 14, 72, 15, 16, 12, 17, 18, 19, 20,
  ],
  'light'
)
const n25 = t(
  [
    29, 28, 27, 26, 13, 25, 24, 23, 22, 21, 14, 28, 27, 29, 27, 27, 26, 13, 26, 13, 22,
    22, 22, 22, 23, 24, 32, 13, 14, 24, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n26 = t(
  [
    29, 28, 27, 26, 13, 25, 24, 23, 22, 21, 14, 27, 26, 28, 26, 26, 13, 25, 13, 25, 21,
    21, 21, 21, 23, 24, 32, 13, 14, 24, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n27 = t(
  [
    29, 28, 27, 26, 13, 25, 24, 23, 22, 21, 14, 26, 13, 27, 13, 13, 25, 24, 25, 24, 14,
    14, 14, 14, 22, 23, 32, 13, 14, 23, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n28 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 9, 9, 9, 9, 9, 8, 8, 8, 8, 0, 0, 0, 0, 4, 4, 32, 13,
    14, 6, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n29 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 8, 8, 8, 8, 8, 7, 7, 7, 7, 0, 0, 0, 0, 3, 4, 32, 13,
    14, 4, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n30 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 7, 7, 7, 7, 7, 6, 6, 6, 6, 0, 0, 0, 0, 1, 3, 32, 13,
    14, 3, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n31 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 6, 6, 6, 6, 6, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 32, 13,
    14, 0, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n32 = t(
  [
    49, 48, 47, 46, 45, 44, 43, 42, 41, 40, 39, 48, 47, 49, 47, 47, 46, 45, 46, 45, 41,
    41, 41, 41, 42, 43, 32, 13, 14, 43, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n33 = t(
  [
    49, 48, 47, 46, 45, 44, 43, 42, 41, 40, 39, 47, 46, 48, 46, 46, 45, 44, 45, 44, 40,
    40, 40, 40, 41, 42, 32, 13, 14, 42, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n34 = t(
  [
    49, 48, 47, 46, 45, 44, 43, 42, 41, 40, 39, 46, 45, 47, 45, 45, 44, 43, 44, 43, 39,
    39, 39, 39, 40, 42, 32, 13, 14, 42, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n35 = t(
  [
    63, 62, 61, 60, 59, 58, 57, 56, 55, 54, 53, 62, 61, 63, 61, 61, 60, 59, 60, 59, 55,
    55, 55, 55, 58, 58, 32, 13, 14, 58, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n36 = t(
  [
    63, 62, 61, 60, 59, 58, 57, 56, 55, 54, 53, 61, 60, 62, 60, 60, 59, 58, 59, 58, 54,
    54, 54, 54, 56, 58, 32, 13, 14, 58, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n37 = t(
  [
    63, 62, 61, 60, 59, 58, 57, 56, 55, 54, 53, 60, 59, 61, 59, 59, 58, 57, 58, 57, 53,
    53, 53, 53, 54, 57, 32, 13, 14, 57, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n38 = t(
  [
    75, 74, 73, 72, 71, 70, 69, 68, 67, 66, 65, 74, 73, 75, 73, 73, 72, 71, 72, 71, 67,
    67, 67, 67, 69, 70, 32, 13, 14, 70, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n39 = t(
  [
    75, 74, 73, 72, 71, 70, 69, 68, 67, 66, 65, 73, 72, 74, 72, 72, 71, 70, 71, 70, 66,
    66, 66, 66, 68, 70, 32, 13, 14, 70, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)
const n40 = t(
  [
    75, 74, 73, 72, 71, 70, 69, 68, 67, 66, 65, 72, 71, 73, 71, 71, 70, 69, 70, 69, 65,
    65, 65, 65, 66, 68, 32, 13, 14, 68, 33, 34, 32, 35, 36, 37, 38,
  ],
  'dark'
)

export type ThemeNames =
  | 'light'
  | 'light_white'
  | 'dark_brand'
  | 'dark_inverse'
  | 'dark_white'
  | 'light_level2'
  | 'light_white_level2'
  | 'dark_brand_level2'
  | 'dark_inverse_level2'
  | 'dark_white_level2'
  | 'light_level2_level2'
  | 'light_level3'
  | 'light_white_level2_level2'
  | 'light_white_level3'
  | 'dark_brand_level2_level2'
  | 'dark_brand_level3'
  | 'dark_inverse_level2_level2'
  | 'dark_inverse_level3'
  | 'dark_white_level2_level2'
  | 'dark_white_level3'
  | 'light_level2_level2_level2'
  | 'light_level2_level2_level3'
  | 'light_level2_level2_level4'
  | 'light_level2_level3'
  | 'light_level2_level4'
  | 'light_level3_level2'
  | 'light_level3_level3'
  | 'light_level3_level4'
  | 'light_level4'
  | 'light_white_level2_level2_level2'
  | 'light_white_level2_level2_level3'
  | 'light_white_level2_level2_level4'
  | 'light_white_level2_level3'
  | 'light_white_level2_level4'
  | 'light_white_level3_level2'
  | 'light_white_level3_level3'
  | 'light_white_level3_level4'
  | 'light_white_level4'
  | 'dark_brand_level2_level2_level2'
  | 'dark_brand_level2_level2_level3'
  | 'dark_brand_level2_level2_level4'
  | 'dark_brand_level2_level3'
  | 'dark_brand_level2_level4'
  | 'dark_brand_level3_level2'
  | 'dark_brand_level3_level3'
  | 'dark_brand_level3_level4'
  | 'dark_brand_level4'
  | 'dark_inverse_level2_level2_level2'
  | 'dark_inverse_level2_level2_level3'
  | 'dark_inverse_level2_level2_level4'
  | 'dark_inverse_level2_level3'
  | 'dark_inverse_level2_level4'
  | 'dark_inverse_level3_level2'
  | 'dark_inverse_level3_level3'
  | 'dark_inverse_level3_level4'
  | 'dark_inverse_level4'
  | 'dark_white_level2_level2_level2'
  | 'dark_white_level2_level2_level3'
  | 'dark_white_level2_level2_level4'
  | 'dark_white_level2_level3'
  | 'dark_white_level2_level4'
  | 'dark_white_level3_level2'
  | 'dark_white_level3_level3'
  | 'dark_white_level3_level4'
  | 'dark_white_level4'
  | 'light_accent'
  | 'light_accent_level2'
  | 'light_accent_level2_level2'
  | 'light_accent_level2_level3'
  | 'light_accent_level2_level4'
  | 'light_accent_level3'
  | 'light_accent_level4'
  | 'light_brand'
  | 'light_inverse'
  | 'light_black'
  | 'dark'
  | 'dark_black'
  | 'light_brand_level2'
  | 'light_inverse_level2'
  | 'light_black_level2'
  | 'dark_level2'
  | 'dark_black_level2'
  | 'light_brand_level2_level2'
  | 'light_brand_level3'
  | 'light_inverse_level2_level2'
  | 'light_inverse_level3'
  | 'light_black_level2_level2'
  | 'light_black_level3'
  | 'dark_level2_level2'
  | 'dark_level3'
  | 'dark_black_level2_level2'
  | 'dark_black_level3'
  | 'light_brand_level2_level2_level2'
  | 'light_brand_level2_level2_level3'
  | 'light_brand_level2_level2_level4'
  | 'light_brand_level2_level3'
  | 'light_brand_level2_level4'
  | 'light_brand_level3_level2'
  | 'light_brand_level3_level3'
  | 'light_brand_level3_level4'
  | 'light_brand_level4'
  | 'light_inverse_level2_level2_level2'
  | 'light_inverse_level2_level2_level3'
  | 'light_inverse_level2_level2_level4'
  | 'light_inverse_level2_level3'
  | 'light_inverse_level2_level4'
  | 'light_inverse_level3_level2'
  | 'light_inverse_level3_level3'
  | 'light_inverse_level3_level4'
  | 'light_inverse_level4'
  | 'light_black_level2_level2_level2'
  | 'light_black_level2_level2_level3'
  | 'light_black_level2_level2_level4'
  | 'light_black_level2_level3'
  | 'light_black_level2_level4'
  | 'light_black_level3_level2'
  | 'light_black_level3_level3'
  | 'light_black_level3_level4'
  | 'light_black_level4'
  | 'dark_level2_level2_level2'
  | 'dark_level2_level2_level3'
  | 'dark_level2_level2_level4'
  | 'dark_level2_level3'
  | 'dark_level2_level4'
  | 'dark_level3_level2'
  | 'dark_level3_level3'
  | 'dark_level3_level4'
  | 'dark_level4'
  | 'dark_black_level2_level2_level2'
  | 'dark_black_level2_level2_level3'
  | 'dark_black_level2_level2_level4'
  | 'dark_black_level2_level3'
  | 'dark_black_level2_level4'
  | 'dark_black_level3_level2'
  | 'dark_black_level3_level3'
  | 'dark_black_level3_level4'
  | 'dark_black_level4'
  | 'light_active'
  | 'light_active_level2'
  | 'light_active_level2_level2'
  | 'light_active_level3'
  | 'light_active_level2_level2_level2'
  | 'light_active_level2_level2_level3'
  | 'light_active_level2_level2_level4'
  | 'light_active_level2_level3'
  | 'light_active_level2_level4'
  | 'light_active_level3_level2'
  | 'light_active_level3_level3'
  | 'light_active_level3_level4'
  | 'light_active_level4'
  | 'light_red'
  | 'light_red_level2'
  | 'light_red_level2_level2'
  | 'light_red_level2_level3'
  | 'light_red_level2_level4'
  | 'light_red_level3'
  | 'light_red_level4'
  | 'light_yellow'
  | 'light_yellow_level2'
  | 'light_yellow_level2_level2'
  | 'light_yellow_level2_level3'
  | 'light_yellow_level2_level4'
  | 'light_yellow_level3'
  | 'light_yellow_level4'
  | 'light_green'
  | 'light_green_level2'
  | 'light_green_level2_level2'
  | 'light_green_level2_level3'
  | 'light_green_level2_level4'
  | 'light_green_level3'
  | 'light_green_level4'
  | 'dark_accent'
  | 'dark_accent_level2'
  | 'dark_accent_level2_level2'
  | 'dark_accent_level2_level3'
  | 'dark_accent_level2_level4'
  | 'dark_accent_level3'
  | 'dark_accent_level4'
  | 'dark_active'
  | 'dark_active_level2'
  | 'dark_active_level2_level2'
  | 'dark_active_level3'
  | 'dark_active_level2_level2_level2'
  | 'dark_active_level2_level2_level3'
  | 'dark_active_level2_level2_level4'
  | 'dark_active_level2_level3'
  | 'dark_active_level2_level4'
  | 'dark_active_level3_level2'
  | 'dark_active_level3_level3'
  | 'dark_active_level3_level4'
  | 'dark_active_level4'
  | 'dark_red'
  | 'dark_red_level2'
  | 'dark_red_level2_level2'
  | 'dark_red_level2_level3'
  | 'dark_red_level2_level4'
  | 'dark_red_level3'
  | 'dark_red_level4'
  | 'dark_yellow'
  | 'dark_yellow_level2'
  | 'dark_yellow_level2_level2'
  | 'dark_yellow_level2_level3'
  | 'dark_yellow_level2_level4'
  | 'dark_yellow_level3'
  | 'dark_yellow_level4'
  | 'dark_green'
  | 'dark_green_level2'
  | 'dark_green_level2_level2'
  | 'dark_green_level2_level3'
  | 'dark_green_level2_level4'
  | 'dark_green_level3'
  | 'dark_green_level4'

export type Themes = Record<ThemeNames, Theme>

export const themes: Themes = {
  light: n1,
  light_white: n1,
  dark_brand: n1,
  dark_inverse: n1,
  dark_white: n1,
  light_level2: n2,
  light_white_level2: n2,
  dark_brand_level2: n2,
  dark_inverse_level2: n2,
  dark_white_level2: n2,
  light_level2_level2: n3,
  light_level3: n3,
  light_white_level2_level2: n3,
  light_white_level3: n3,
  dark_brand_level2_level2: n3,
  dark_brand_level3: n3,
  dark_inverse_level2_level2: n3,
  dark_inverse_level3: n3,
  dark_white_level2_level2: n3,
  dark_white_level3: n3,
  light_level2_level2_level2: n4,
  light_level2_level2_level3: n4,
  light_level2_level2_level4: n4,
  light_level2_level3: n4,
  light_level2_level4: n4,
  light_level3_level2: n4,
  light_level3_level3: n4,
  light_level3_level4: n4,
  light_level4: n4,
  light_white_level2_level2_level2: n4,
  light_white_level2_level2_level3: n4,
  light_white_level2_level2_level4: n4,
  light_white_level2_level3: n4,
  light_white_level2_level4: n4,
  light_white_level3_level2: n4,
  light_white_level3_level3: n4,
  light_white_level3_level4: n4,
  light_white_level4: n4,
  dark_brand_level2_level2_level2: n4,
  dark_brand_level2_level2_level3: n4,
  dark_brand_level2_level2_level4: n4,
  dark_brand_level2_level3: n4,
  dark_brand_level2_level4: n4,
  dark_brand_level3_level2: n4,
  dark_brand_level3_level3: n4,
  dark_brand_level3_level4: n4,
  dark_brand_level4: n4,
  dark_inverse_level2_level2_level2: n4,
  dark_inverse_level2_level2_level3: n4,
  dark_inverse_level2_level2_level4: n4,
  dark_inverse_level2_level3: n4,
  dark_inverse_level2_level4: n4,
  dark_inverse_level3_level2: n4,
  dark_inverse_level3_level3: n4,
  dark_inverse_level3_level4: n4,
  dark_inverse_level4: n4,
  dark_white_level2_level2_level2: n4,
  dark_white_level2_level2_level3: n4,
  dark_white_level2_level2_level4: n4,
  dark_white_level2_level3: n4,
  dark_white_level2_level4: n4,
  dark_white_level3_level2: n4,
  dark_white_level3_level3: n4,
  dark_white_level3_level4: n4,
  dark_white_level4: n4,
  light_accent: n5,
  light_accent_level2: n6,
  light_accent_level2_level2: n7,
  light_accent_level2_level3: n7,
  light_accent_level2_level4: n7,
  light_accent_level3: n7,
  light_accent_level4: n7,
  light_brand: n8,
  light_inverse: n8,
  light_black: n8,
  dark: n8,
  dark_black: n8,
  light_brand_level2: n9,
  light_inverse_level2: n9,
  light_black_level2: n9,
  dark_level2: n9,
  dark_black_level2: n9,
  light_brand_level2_level2: n10,
  light_brand_level3: n10,
  light_inverse_level2_level2: n10,
  light_inverse_level3: n10,
  light_black_level2_level2: n10,
  light_black_level3: n10,
  dark_level2_level2: n10,
  dark_level3: n10,
  dark_black_level2_level2: n10,
  dark_black_level3: n10,
  light_brand_level2_level2_level2: n11,
  light_brand_level2_level2_level3: n11,
  light_brand_level2_level2_level4: n11,
  light_brand_level2_level3: n11,
  light_brand_level2_level4: n11,
  light_brand_level3_level2: n11,
  light_brand_level3_level3: n11,
  light_brand_level3_level4: n11,
  light_brand_level4: n11,
  light_inverse_level2_level2_level2: n11,
  light_inverse_level2_level2_level3: n11,
  light_inverse_level2_level2_level4: n11,
  light_inverse_level2_level3: n11,
  light_inverse_level2_level4: n11,
  light_inverse_level3_level2: n11,
  light_inverse_level3_level3: n11,
  light_inverse_level3_level4: n11,
  light_inverse_level4: n11,
  light_black_level2_level2_level2: n11,
  light_black_level2_level2_level3: n11,
  light_black_level2_level2_level4: n11,
  light_black_level2_level3: n11,
  light_black_level2_level4: n11,
  light_black_level3_level2: n11,
  light_black_level3_level3: n11,
  light_black_level3_level4: n11,
  light_black_level4: n11,
  dark_level2_level2_level2: n11,
  dark_level2_level2_level3: n11,
  dark_level2_level2_level4: n11,
  dark_level2_level3: n11,
  dark_level2_level4: n11,
  dark_level3_level2: n11,
  dark_level3_level3: n11,
  dark_level3_level4: n11,
  dark_level4: n11,
  dark_black_level2_level2_level2: n11,
  dark_black_level2_level2_level3: n11,
  dark_black_level2_level2_level4: n11,
  dark_black_level2_level3: n11,
  dark_black_level2_level4: n11,
  dark_black_level3_level2: n11,
  dark_black_level3_level3: n11,
  dark_black_level3_level4: n11,
  dark_black_level4: n11,
  light_active: n12,
  light_active_level2: n13,
  light_active_level2_level2: n14,
  light_active_level3: n14,
  light_active_level2_level2_level2: n15,
  light_active_level2_level2_level3: n15,
  light_active_level2_level2_level4: n15,
  light_active_level2_level3: n15,
  light_active_level2_level4: n15,
  light_active_level3_level2: n15,
  light_active_level3_level3: n15,
  light_active_level3_level4: n15,
  light_active_level4: n15,
  light_red: n16,
  light_red_level2: n17,
  light_red_level2_level2: n18,
  light_red_level2_level3: n18,
  light_red_level2_level4: n18,
  light_red_level3: n18,
  light_red_level4: n18,
  light_yellow: n19,
  light_yellow_level2: n20,
  light_yellow_level2_level2: n21,
  light_yellow_level2_level3: n21,
  light_yellow_level2_level4: n21,
  light_yellow_level3: n21,
  light_yellow_level4: n21,
  light_green: n22,
  light_green_level2: n23,
  light_green_level2_level2: n24,
  light_green_level2_level3: n24,
  light_green_level2_level4: n24,
  light_green_level3: n24,
  light_green_level4: n24,
  dark_accent: n25,
  dark_accent_level2: n26,
  dark_accent_level2_level2: n27,
  dark_accent_level2_level3: n27,
  dark_accent_level2_level4: n27,
  dark_accent_level3: n27,
  dark_accent_level4: n27,
  dark_active: n28,
  dark_active_level2: n29,
  dark_active_level2_level2: n30,
  dark_active_level3: n30,
  dark_active_level2_level2_level2: n31,
  dark_active_level2_level2_level3: n31,
  dark_active_level2_level2_level4: n31,
  dark_active_level2_level3: n31,
  dark_active_level2_level4: n31,
  dark_active_level3_level2: n31,
  dark_active_level3_level3: n31,
  dark_active_level3_level4: n31,
  dark_active_level4: n31,
  dark_red: n32,
  dark_red_level2: n33,
  dark_red_level2_level2: n34,
  dark_red_level2_level3: n34,
  dark_red_level2_level4: n34,
  dark_red_level3: n34,
  dark_red_level4: n34,
  dark_yellow: n35,
  dark_yellow_level2: n36,
  dark_yellow_level2_level2: n37,
  dark_yellow_level2_level3: n37,
  dark_yellow_level2_level4: n37,
  dark_yellow_level3: n37,
  dark_yellow_level4: n37,
  dark_green: n38,
  dark_green_level2: n39,
  dark_green_level2_level2: n40,
  dark_green_level2_level3: n40,
  dark_green_level2_level4: n40,
  dark_green_level3: n40,
  dark_green_level4: n40,
}
