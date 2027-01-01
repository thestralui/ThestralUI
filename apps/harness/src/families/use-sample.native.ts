import { Asset } from 'expo-asset'
import { useEffect, useState } from 'react'

export function useSample(_path: string, asset: number) {
  const [uri, setUri] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    Asset.fromModule(asset)
      .downloadAsync()
      .then((file) => {
        if (!cancelled) setUri(file.localUri)
      })
    return () => {
      cancelled = true
    }
  }, [asset])
  return uri
}
