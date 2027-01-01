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
    Object.defineProperty(res, Symbol.for('thestralui.theme.scheme'), {
      value: scheme,
      enumerable: true,
    })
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
  '#929096',
  'rgba(0, 0, 0, 0.1)',
  '#155dfc',
  '#eff6ff',
  'rgba(0, 0, 0, 0.03)',
  'rgba(0, 0, 0, 0.06)',
  'rgba(0, 0, 0, 0.17)',
  'rgba(0, 0, 0, 0.26)',
  'rgba(0, 0, 0, 0.36)',
  'rgba(0, 0, 0, 0.5)',
  '#88868d',
  '#7f7c85',
  '#74727b',
  '#dbeafe',
  '#bedbff',
  '#8ec5ff',
  '#51a2ff',
  '#2b7fff',
  '#1447e6',
  '#193cb8',
  '#1c398e',
  '#162456',
  '#4c81f2',
  '#3a77e1',
  '#68afff',
  '#2564d4',
  '#000000',
  '#68656e',
  'rgba(0, 0, 0, 0.33)',
  'rgba(0, 0, 0, 0.15)',
  'rgba(0, 0, 0, 0.23)',
  'rgba(0, 0, 0, 0.45)',
  'rgba(0, 0, 0, 0.65)',
  'rgba(0, 0, 0, 0.8)',
  'rgba(0, 0, 0, 0.9)',
  '#85848c',
  '#a2a0aa',
  '#74727d',
  '#c0bfc6',
  '#96949a',
  '#929097',
  '#88868f',
  '#7e7c85',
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
  '#e2565a',
  '#ffa7a7',
  '#da4047',
  '#ff8d8e',
  '#c52329',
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
  '#bf8309',
  '#b87d00',
  '#ad7305',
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
  '#23a156',
  '#039a4d',
  '#078e3d',
  '#5c85f1',
  '#6294fd',
  '#78aeff',
  '#86848a',
  '#a2a0a7',
  '#c1bfc6',
  '#cfced4',
  '#e1666a',
  '#f37479',
  '#e2000b',
  '#fd9498',
  '#c38f2c',
  '#dba22d',
  '#aa6300',
  '#f4c43a',
  '#3ba867',
  '#3fbf6e',
  '#008537',
  '#6be099',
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
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 11, 1, 11, 11, 12, 3, 2, 3, 10, 10, 10, 10, 7, 6,
    13, 14, 15, 6, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n2 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 0, 2, 0, 0, 22, 4, 3, 4, 10, 10, 10, 10, 7, 7,
    13, 14, 15, 7, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n3 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 2, 1, 3, 1, 1, 23, 5, 4, 5, 10, 10, 10, 10, 8, 7,
    13, 14, 15, 7, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n4 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 3, 2, 4, 2, 2, 24, 6, 5, 6, 10, 10, 10, 10, 8, 7,
    13, 14, 15, 7, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n5 = t(
  [
    15, 25, 26, 27, 28, 29, 14, 30, 31, 32, 33, 25, 15, 26, 15, 15, 34, 28, 27, 28, 30,
    30, 30, 30, 30, 29, 13, 14, 15, 29, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n6 = t(
  [
    15, 25, 26, 27, 28, 29, 14, 30, 31, 32, 33, 26, 25, 27, 25, 25, 35, 29, 28, 29, 31,
    31, 31, 31, 30, 14, 13, 14, 15, 14, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n7 = t(
  [
    15, 25, 26, 27, 28, 29, 14, 30, 31, 32, 33, 27, 26, 36, 26, 26, 37, 14, 29, 14, 32,
    32, 32, 32, 31, 30, 13, 14, 15, 30, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n8 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 10, 9, 38, 9, 9, 39, 7, 8, 7, 0, 0, 0, 0, 5, 4, 40,
    14, 15, 7, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n9 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 9, 8, 10, 8, 8, 47, 6, 7, 6, 0, 0, 0, 0, 4, 4, 40,
    14, 15, 6, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n10 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 8, 7, 9, 7, 7, 48, 5, 6, 5, 0, 0, 0, 0, 3, 4, 40,
    14, 15, 4, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n11 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 7, 49, 8, 49, 49, 50, 4, 5, 4, 0, 0, 0, 0, 1, 3, 40,
    14, 15, 3, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n12 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 11, 11, 11, 51, 51, 51, 51, 10, 10, 10, 10,
    7, 6, 13, 14, 15, 6, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n13 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 0, 0, 0, 0, 52, 52, 52, 52, 10, 10, 10, 10, 7, 6,
    13, 14, 15, 6, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n14 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 1, 1, 1, 1, 53, 53, 53, 53, 10, 10, 10, 10, 7, 7,
    13, 14, 15, 7, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n15 = t(
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 2, 2, 2, 2, 2, 54, 54, 54, 54, 10, 10, 10, 10, 8, 7,
    13, 14, 15, 7, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n16 = t(
  [
    55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 56, 55, 66, 55, 55, 67, 59, 58, 59, 62,
    62, 62, 62, 62, 60, 13, 14, 15, 60, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n17 = t(
  [
    55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 57, 56, 68, 56, 56, 69, 60, 59, 60, 63,
    63, 63, 63, 63, 61, 13, 14, 15, 61, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n18 = t(
  [
    55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 58, 57, 70, 57, 57, 71, 61, 60, 61, 64,
    64, 64, 64, 64, 62, 13, 14, 15, 62, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n19 = t(
  [
    72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 73, 72, 83, 72, 72, 84, 76, 75, 76, 79,
    79, 79, 79, 79, 79, 13, 14, 15, 79, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n20 = t(
  [
    72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 74, 73, 75, 73, 73, 85, 77, 76, 77, 80,
    80, 80, 80, 80, 79, 13, 14, 15, 79, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n21 = t(
  [
    72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 75, 74, 76, 74, 74, 86, 78, 77, 78, 81,
    81, 81, 81, 80, 79, 13, 14, 15, 79, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n22 = t(
  [
    87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 88, 87, 89, 87, 87, 98, 91, 90, 91, 94,
    94, 94, 94, 94, 94, 13, 14, 15, 94, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n23 = t(
  [
    87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 89, 88, 90, 88, 88, 99, 92, 91, 92, 95,
    95, 95, 95, 95, 94, 13, 14, 15, 94, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n24 = t(
  [
    87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 90, 89, 91, 89, 89, 100, 93, 92, 93, 96,
    96, 96, 96, 95, 94, 13, 14, 15, 94, 16, 17, 13, 18, 19, 20, 21,
  ],
  'light'
)
const n25 = t(
  [
    33, 32, 31, 30, 14, 29, 28, 27, 26, 25, 15, 32, 31, 33, 31, 31, 101, 14, 30, 14, 26,
    26, 26, 26, 27, 28, 40, 14, 15, 28, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n26 = t(
  [
    33, 32, 31, 30, 14, 29, 28, 27, 26, 25, 15, 31, 30, 32, 30, 30, 102, 29, 14, 29, 25,
    25, 25, 25, 27, 28, 40, 14, 15, 28, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n27 = t(
  [
    33, 32, 31, 30, 14, 29, 28, 27, 26, 25, 15, 30, 14, 31, 14, 14, 103, 28, 29, 28, 15,
    15, 15, 15, 26, 27, 40, 14, 15, 27, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n28 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 9, 9, 9, 9, 9, 104, 104, 104, 104, 0, 0, 0, 0, 4, 4,
    40, 14, 15, 6, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n29 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 8, 8, 8, 8, 8, 105, 105, 105, 105, 0, 0, 0, 0, 3, 4,
    40, 14, 15, 4, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n30 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 7, 7, 7, 7, 7, 106, 106, 106, 106, 0, 0, 0, 0, 1, 3,
    40, 14, 15, 3, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n31 = t(
  [
    10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 49, 49, 49, 49, 49, 107, 107, 107, 107, 0, 0, 0, 0,
    0, 0, 40, 14, 15, 0, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n32 = t(
  [
    65, 64, 63, 62, 61, 60, 59, 58, 57, 56, 55, 64, 63, 65, 63, 63, 108, 61, 62, 61, 57,
    57, 57, 57, 58, 59, 40, 14, 15, 59, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n33 = t(
  [
    65, 64, 63, 62, 61, 60, 59, 58, 57, 56, 55, 63, 62, 64, 62, 62, 109, 60, 61, 60, 56,
    56, 56, 56, 57, 58, 40, 14, 15, 58, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n34 = t(
  [
    65, 64, 63, 62, 61, 60, 59, 58, 57, 56, 55, 62, 110, 63, 110, 110, 111, 59, 60, 59,
    55, 55, 55, 55, 56, 58, 40, 14, 15, 58, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n35 = t(
  [
    82, 81, 80, 79, 78, 77, 76, 75, 74, 73, 72, 81, 80, 82, 80, 80, 112, 78, 79, 78, 74,
    74, 74, 74, 77, 77, 40, 14, 15, 77, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n36 = t(
  [
    82, 81, 80, 79, 78, 77, 76, 75, 74, 73, 72, 80, 79, 81, 79, 79, 113, 77, 78, 77, 73,
    73, 73, 73, 75, 77, 40, 14, 15, 77, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n37 = t(
  [
    82, 81, 80, 79, 78, 77, 76, 75, 74, 73, 72, 79, 114, 80, 114, 114, 115, 76, 77, 76,
    72, 72, 72, 72, 73, 76, 40, 14, 15, 76, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n38 = t(
  [
    97, 96, 95, 94, 93, 92, 91, 90, 89, 88, 87, 96, 95, 97, 95, 95, 116, 93, 94, 93, 89,
    89, 89, 89, 91, 92, 40, 14, 15, 92, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n39 = t(
  [
    97, 96, 95, 94, 93, 92, 91, 90, 89, 88, 87, 95, 94, 96, 94, 94, 117, 92, 93, 92, 88,
    88, 88, 88, 90, 92, 40, 14, 15, 92, 41, 42, 40, 43, 44, 45, 46,
  ],
  'dark'
)
const n40 = t(
  [
    97, 96, 95, 94, 93, 92, 91, 90, 89, 88, 87, 94, 118, 95, 118, 118, 119, 91, 92, 91,
    87, 87, 87, 87, 88, 90, 40, 14, 15, 90, 41, 42, 40, 43, 44, 45, 46,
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
