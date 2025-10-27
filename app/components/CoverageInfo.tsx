'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '../providers/AuthProvider'
import LoadingSpinner from './LoadingSpinner'

export default function CoverageInfo() {
  const { api, isAuthenticated, isLoading: authLoading } = useAuth()
  const [coverageData, setCoverageData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchCoverageData = async () => {
    if (!isAuthenticated) {
      setError('Not authenticated')
      return
    }

    setIsLoading(true)
    setError(null)
    try {
      const data = await api.getCoverage()
      setCoverageData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch coverage data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchCoverageData()
    }
  }, [authLoading, isAuthenticated])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const getStatusColor = (status: string) => {
    const statusColors: Record<string, string> = {
      'active': 'bg-green-100 text-green-800',
      'cancelled': 'bg-red-100 text-red-800',
      'draft': 'bg-yellow-100 text-yellow-800',
      'entered-in-error': 'bg-red-100 text-red-800',
    }
    return statusColors[status] || 'bg-gray-100 text-gray-800'
  }

  if (authLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner />
          <p className="ml-2 text-gray-600">Checking authentication...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="p-6">
        <div className="text-center py-8">
          <p className="text-gray-500">Please authenticate to view coverage information</p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
          <button
            onClick={fetchCoverageData}
            className="mt-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!coverageData) {
    return (
      <div className="p-6">
        <p className="text-gray-500">No coverage data available</p>
      </div>
    )
  }

  const coverages = coverageData.entry || []

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold">Medicare Coverage Information</h3>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            {coverages.length} coverage plan{coverages.length !== 1 ? 's' : ''} found
          </span>
          <button
            onClick={fetchCoverageData}
            className="bg-blue-button-600 hover:bg-blue-button-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            Refresh
          </button>
        </div>
      </div>

      {coverages.length > 0 ? (
        <div className="space-y-4">
          {coverages.map((entry: any, index: number) => {
            const coverage = entry.resource
            const status = coverage.status

            return (
              <div key={coverage.id || index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      {coverage.class?.[0]?.name || `Coverage Plan ${index + 1}`}
                    </h4>
                    <p className="text-sm text-gray-600">
                      Period: {formatDate(coverage.period?.start || '')} - {formatDate(coverage.period?.end || '')}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}>
                    {status}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                  <div>
                    <span className="text-sm text-gray-600">Subscriber:</span>
                    <p className="font-medium">{coverage.subscriber?.display || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Beneficiary:</span>
                    <p className="font-medium">{coverage.beneficiary?.display || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Payor:</span>
                    <p className="font-medium">{coverage.payor?.[0]?.display || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Type:</span>
                    <p className="font-medium">{coverage.type?.coding?.[0]?.display || 'N/A'}</p>
                  </div>
                </div>

                {coverage.class && coverage.class.length > 0 && (
                  <div className="mt-4">
                    <h5 className="font-medium text-gray-800 mb-2">Coverage Classes:</h5>
                    <div className="space-y-2">
                      {coverage.class.map((cls: any, classIndex: number) => (
                        <div key={classIndex} className="bg-gray-50 rounded p-2 text-sm">
                          <div className="flex justify-between">
                            <span>{cls.name}</span>
                            <span className="text-gray-600">{cls.value}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <details className="mt-4">
                  <summary className="cursor-pointer text-sm text-blue-button-600 hover:text-blue-button-700">
                    View Raw FHIR Data
                  </summary>
                  <pre className="mt-2 bg-gray-100 border rounded p-3 text-xs overflow-auto max-h-64">
                    {JSON.stringify(coverage, null, 2)}
                  </pre>
                </details>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500">No coverage data found</p>
        </div>
      )}
    </div>
  )
}
