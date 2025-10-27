'use client'

import { useState, useEffect } from 'react'
import { useAuth } from './providers/AuthProvider'
import LoginButton from './components/LoginButton'
import PatientDashboard from './components/PatientDashboard'
import LoadingSpinner from './components/LoadingSpinner'

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth()

  // Check for error parameters in URL
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const error = urlParams.get('error')
    const description = urlParams.get('description')
    const message = urlParams.get('message')

    if (error) {
      let errorText = ''
      switch (error) {
        case 'oauth_error':
          errorText = `OAuth Error: ${description || 'Unknown OAuth error'}`
          break
        case 'callback_failed':
          errorText = `Callback Failed: ${message || 'Unknown error during authentication'}`
          break
        case 'no_code':
          errorText = 'No authorization code received from Blue Button'
          break
        default:
          errorText = `Authentication Error: ${error}`
      }
      setErrorMessage(errorText)
      
      // Clean up URL parameters
      window.history.replaceState({}, document.title, window.location.pathname)
    }
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Authentication Error
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{errorMessage}</p>
              </div>
              <div className="mt-3">
                <button
                  onClick={() => setErrorMessage(null)}
                  className="bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded text-sm"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {!isAuthenticated ? (
        <div className="text-center py-12">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Blue Button API Demo
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              Test the Blue Button developer API with real-time claims data
            </p>
            <div className="bg-blue-button-50 border border-blue-button-200 rounded-lg p-6 mb-8">
              <h2 className="text-lg font-semibold text-blue-button-800 mb-2">
                What is Blue Button?
              </h2>
              <p className="text-blue-button-700">
                Blue Button is a CMS initiative that enables Medicare beneficiaries to access and share their health data 
                with third-party applications. This demo allows you to test the API with sample patient data.
              </p>
            </div>
          </div>
          <LoginButton />
        </div>
      ) : (
        <PatientDashboard />
      )}
    </div>
  )
}
