declare module 'pixelmatch' {
  export default function pixelmatch(
    first: Uint8Array,
    second: Uint8Array,
    diff: Uint8Array,
    width: number,
    height: number,
    options?: { threshold?: number; diffMask?: boolean }
  ): number
}
