'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '../providers/AuthProvider'
import LoadingSpinner from './LoadingSpinner'

export default function ClaimsList() {
  const { api, isAuthenticated, isLoading: authLoading } = useAuth()
  const [claimsData, setClaimsData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchClaimsData = async () => {
    if (!isAuthenticated) {
      setError('Not authenticated')
      return
    }

    setIsLoading(true)
    setError(null)
    try {
      const data = await api.getExplanationOfBenefits()
      setClaimsData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch claims data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchClaimsData()
    }
  }, [authLoading, isAuthenticated])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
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
          <p className="text-gray-500">Please authenticate to view claims data</p>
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
            onClick={fetchClaimsData}
            className="mt-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!claimsData) {
    return (
      <div className="p-6">
        <p className="text-gray-500">No claims data available</p>
      </div>
    )
  }

  const claims = claimsData.entry || []

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold">Claims & Explanation of Benefits</h3>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            {claims.length} claim{claims.length !== 1 ? 's' : ''} found
          </span>
          <button
            onClick={fetchClaimsData}
            className="bg-blue-button-600 hover:bg-blue-button-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            Refresh
          </button>
        </div>
      </div>

      {claims.length > 0 ? (
        <div className="space-y-4">
          {claims.map((entry: any, index: number) => {
            const claim = entry.resource
            const total = claim.total?.[0]?.amount?.value || 0
            const status = claim.status

            return (
              <div key={claim.id || index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Claim #{claim.id || `Claim ${index + 1}`}
                    </h4>
                    <p className="text-sm text-gray-600">
                      Service Period: {formatDate(claim.billablePeriod?.start || '')} - {formatDate(claim.billablePeriod?.end || '')}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}>
                      {status}
                    </span>
                    <p className="text-lg font-semibold text-gray-900 mt-1">
                      {formatCurrency(total)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                  <div>
                    <span className="text-sm text-gray-600">Insurer:</span>
                    <p className="font-medium">{claim.insurer?.display || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Provider:</span>
                    <p className="font-medium">{claim.provider?.display || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Created:</span>
                    <p className="font-medium">{formatDate(claim.created)}</p>
                  </div>
                </div>

                {claim.item && claim.item.length > 0 && (
                  <div className="mt-4">
                    <h5 className="font-medium text-gray-800 mb-2">Services:</h5>
                    <div className="space-y-2">
                      {claim.item.slice(0, 3).map((item: any, itemIndex: number) => (
                        <div key={itemIndex} className="bg-gray-50 rounded p-2 text-sm">
                          <div className="flex justify-between">
                            <span>{item.productOrService?.coding?.[0]?.display || 'Service'}</span>
                            <span className="font-medium">
                              {formatCurrency(item.adjudication?.[0]?.amount?.value || 0)}
                            </span>
                          </div>
                        </div>
                      ))}
                      {claim.item.length > 3 && (
                        <p className="text-sm text-gray-600">
                          ... and {claim.item.length - 3} more services
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <details className="mt-4">
                  <summary className="cursor-pointer text-sm text-blue-button-600 hover:text-blue-button-700">
                    View Raw FHIR Data
                  </summary>
                  <pre className="mt-2 bg-gray-100 border rounded p-3 text-xs overflow-auto max-h-64">
                    {JSON.stringify(claim, null, 2)}
                  </pre>
                </details>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500">No claims data found</p>
        </div>
      )}
    </div>
  )
}
