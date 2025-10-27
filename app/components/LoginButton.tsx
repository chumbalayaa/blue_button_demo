'use client'

import { useAuth } from '../providers/AuthProvider'

export default function LoginButton() {
  const { login } = useAuth()

  return (
    <div className="space-y-4">
      <button
        onClick={login}
        className="bg-blue-button-600 hover:bg-blue-button-700 text-white px-8 py-4 rounded-lg text-lg font-semibold transition-colors shadow-lg hover:shadow-xl"
      >
        Connect to Blue Button API
      </button>
      
      <div className="text-sm text-gray-500 max-w-md mx-auto">
        <p>
          This will redirect you to the Blue Button authorization page where you can 
          grant permission to access your Medicare claims data.
        </p>
      </div>
    </div>
  )
}
