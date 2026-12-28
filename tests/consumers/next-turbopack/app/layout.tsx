import { ThestralUIProvider } from './provider'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ThestralUIProvider>{children}</ThestralUIProvider>
      </body>
    </html>
  )
}
