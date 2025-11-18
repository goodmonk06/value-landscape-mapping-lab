import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Value Landscape Mapping Lab',
  description: 'Visualize member values in 2D/3D space',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
