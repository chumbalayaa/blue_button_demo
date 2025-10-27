'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '../providers/AuthProvider'
import LoadingSpinner from '../components/LoadingSpinner'

export default function CallbackPage() {
  const router = useRouter()
  const { handleCallback } = useAuth()
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    const handleAuthCallback = async () => {
      if (isProcessing) {
        console.log('Callback already processing, skipping...')
        return
      }
      
      setIsProcessing(true)
      
      try {
        const urlParams = new URLSearchParams(window.location.search)
        const code = urlParams.get('code')
        const state = urlParams.get('state')
        const error = urlParams.get('error')
        const errorDescription = urlParams.get('error_description')
        
        console.log('Callback page - URL params:', {
          code: code ? 'present' : 'missing',
          state: state ? 'present' : 'missing',
          error: error,
          errorDescription: errorDescription,
          fullUrl: window.location.href
        })
        
        // Check for OAuth errors first
        if (error) {
          console.error('OAuth error received:', error, errorDescription)
          router.push(`/?error=oauth_error&description=${encodeURIComponent(errorDescription || error)}`)
          return
        }
        
        if (code) {
          console.log('Callback page - attempting token exchange...')
          await handleCallback(code, state)
          console.log('Callback page - token exchange successful, redirecting...')
          router.push('/')
        } else {
          console.error('No authorization code received')
          router.push('/?error=no_code')
        }
      } catch (error) {
        console.error('Callback error details:', error)
        console.error('Error message:', error instanceof Error ? error.message : 'Unknown error')
        console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace')
        router.push(`/?error=callback_failed&message=${encodeURIComponent(error instanceof Error ? error.message : 'Unknown error')}`)
      }
    }

    handleAuthCallback()
  }, [handleCallback, router, isProcessing])

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <LoadingSpinner />
        <p className="mt-4 text-gray-600">Completing authentication...</p>
      </div>
    </div>
  )
}
