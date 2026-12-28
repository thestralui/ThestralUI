import '@thestralui/core/reset.css'
import '@starter/design/styles.css'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = { title: 'Field notes' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="t_light">
      <body>{children}</body>
    </html>
  )
}
