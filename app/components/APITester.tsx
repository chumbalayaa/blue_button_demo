'use client'

import { useState } from 'react'
import { useAuth } from '../providers/AuthProvider'
import LoadingSpinner from './LoadingSpinner'

export default function APITester() {
  const { api, isAuthenticated } = useAuth()
  const [selectedEndpoint, setSelectedEndpoint] = useState('patient')
  const [customParams, setCustomParams] = useState('')
  const [response, setResponse] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const endpoints = [
    { id: 'patient', label: 'Patient Data', description: 'Get patient information' },
    { id: 'claims', label: 'Explanation of Benefits', description: 'Get claims data' },
    { id: 'coverage', label: 'Coverage Information', description: 'Get coverage details' },
    { id: 'search-patients', label: 'Search Patients', description: 'Search patients with parameters' },
    { id: 'search-eobs', label: 'Search EOBs', description: 'Search claims with parameters' },
  ]

  const handleTestAPI = async () => {
    if (!isAuthenticated) {
      setError('Not authenticated. Please login first.')
      return
    }

    setIsLoading(true)
    setError(null)
    setResponse(null)

    try {
      let result

      switch (selectedEndpoint) {
        case 'patient':
          result = await api.getPatientData()
          break
        case 'claims':
          result = await api.getExplanationOfBenefits()
          break
        case 'coverage':
          result = await api.getCoverage()
          break
        case 'search-patients':
          const patientParams = parseParams(customParams)
          result = await api.searchPatients(patientParams)
          break
        case 'search-eobs':
          const eobParams = parseParams(customParams)
          result = await api.searchEOBs(eobParams)
          break
        default:
          throw new Error('Invalid endpoint selected')
      }

      setResponse(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'API call failed')
    } finally {
      setIsLoading(false)
    }
  }

  const parseParams = (paramString: string): Record<string, string> => {
    const params: Record<string, string> = {}
    if (paramString.trim()) {
      paramString.split('&').forEach(param => {
        const [key, value] = param.split('=')
        if (key && value) {
          params[key.trim()] = value.trim()
        }
      })
    }
    return params
  }

  const getEndpointDescription = () => {
    const endpoint = endpoints.find(e => e.id === selectedEndpoint)
    return endpoint?.description || ''
  }

  const getSampleParams = () => {
    switch (selectedEndpoint) {
      case 'search-patients':
        return 'family=Smith&given=John'
      case 'search-eobs':
        return 'patient=12345&status=active'
      default:
        return ''
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <p className="text-gray-500">Please authenticate to use the API testing playground</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <h3 className="text-lg font-semibold mb-6">API Testing Playground</h3>

      <div className="space-y-6">
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="font-medium text-gray-800 mb-3">Select Endpoint</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {endpoints.map((endpoint) => (
              <button
                key={endpoint.id}
                onClick={() => setSelectedEndpoint(endpoint.id)}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  selectedEndpoint === endpoint.id
                    ? 'border-blue-button-500 bg-blue-button-50 text-blue-button-700'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="font-medium">{endpoint.label}</div>
                <div className="text-sm text-gray-600">{endpoint.description}</div>
              </button>
            ))}
          </div>
        </div>

        {(selectedEndpoint === 'search-patients' || selectedEndpoint === 'search-eobs') && (
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-800 mb-3">Search Parameters</h4>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Parameters (key=value&key2=value2)
                </label>
                <input
                  type="text"
                  value={customParams}
                  onChange={(e) => setCustomParams(e.target.value)}
                  placeholder={getSampleParams()}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-button-500 focus:border-blue-button-500"
                />
              </div>
              <div className="text-sm text-gray-600">
                <p>Example: {getSampleParams()}</p>
                <p>Leave empty for default parameters</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="font-medium text-gray-800 mb-3">Test API Call</h4>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-gray-600 mb-2">
                Endpoint: <span className="font-mono">{selectedEndpoint}</span>
              </p>
              <p className="text-sm text-gray-600">
                Description: {getEndpointDescription()}
              </p>
            </div>
            <button
              onClick={handleTestAPI}
              disabled={isLoading}
              className="bg-blue-button-600 hover:bg-blue-button-700 disabled:bg-gray-400 text-white px-6 py-2 rounded-lg font-medium transition-colors"
            >
              {isLoading ? <LoadingSpinner /> : 'Test API Call'}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h4 className="font-medium text-red-800 mb-2">Error</h4>
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {response && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="font-medium text-green-800 mb-3">API Response</h4>
            <div className="bg-white border rounded p-3">
              <pre className="text-xs overflow-auto max-h-96">
                {JSON.stringify(response, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
