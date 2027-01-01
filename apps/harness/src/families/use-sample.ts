import { useEffect, useState } from 'react'

export function useSample(path: string, _asset: number) {
  const [uri, setUri] = useState<string | null>(null)
  useEffect(() => {
    let url: string | undefined
    let cancelled = false
    fetch(path)
      .then((response) => response.blob())
      .then((blob) => {
        if (!cancelled) {
          url = URL.createObjectURL(blob)
          setUri(url)
        }
      })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [path])
  return uri
}
