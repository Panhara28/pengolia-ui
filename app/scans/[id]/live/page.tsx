'use client'

import { useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'

export default function LiveScanRedirect() {
  const router = useRouter()
  const params = useParams()

  useEffect(() => {
    router.replace(`/scans/${params.id}`)
  }, [router, params.id])

  return null
}
