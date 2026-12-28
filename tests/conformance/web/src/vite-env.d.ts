/// <reference types="vite/client" />

declare module '@tailwindcss/vite' {
  export default function tailwindcss(): import('vite').Plugin[]
}
