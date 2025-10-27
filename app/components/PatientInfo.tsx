'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '../providers/AuthProvider'
import LoadingSpinner from './LoadingSpinner'

export default function PatientInfo() {
  const { api, isAuthenticated, isLoading: authLoading } = useAuth()
  const [patientData, setPatientData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchPatientData = async () => {
    if (!isAuthenticated) {
      setError('Not authenticated')
      return
    }

    setIsLoading(true)
    setError(null)
    try {
      const data = await api.getPatientData()
      setPatientData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch patient data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchPatientData()
    }
  }, [authLoading, isAuthenticated])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const getGenderDisplay = (gender: string) => {
    const genderMap: Record<string, string> = {
      'male': 'Male',
      'female': 'Female',
      'other': 'Other',
      'unknown': 'Unknown'
    }
    return genderMap[gender] || gender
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
          <p className="text-gray-500">Please authenticate to view patient information</p>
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
            onClick={fetchPatientData}
            className="mt-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!patientData) {
    return (
      <div className="p-6">
        <p className="text-gray-500">No patient data available</p>
      </div>
    )
  }

  const patient = patientData.entry?.[0]?.resource

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold">Patient Information</h3>
        <button
          onClick={fetchPatientData}
          className="bg-blue-button-600 hover:bg-blue-button-700 text-white px-4 py-2 rounded-lg text-sm"
        >
          Refresh
        </button>
      </div>

      {patient ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-3">Basic Information</h4>
              <div className="space-y-2">
                <div>
                  <span className="text-sm text-gray-600">Name:</span>
                  <p className="font-medium">
                    {patient.name?.[0]?.given?.join(' ')} {patient.name?.[0]?.family}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Date of Birth:</span>
                  <p className="font-medium">{formatDate(patient.birthDate)}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Gender:</span>
                  <p className="font-medium">{getGenderDisplay(patient.gender)}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Patient ID:</span>
                  <p className="font-medium font-mono text-sm">{patient.id}</p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-3">Contact Information</h4>
              <div className="space-y-2">
                {patient.address?.[0] && (
                  <div>
                    <span className="text-sm text-gray-600">Address:</span>
                    <p className="font-medium">
                      {patient.address[0].line?.join(', ')}<br />
                      {patient.address[0].city}, {patient.address[0].state} {patient.address[0].postalCode}
                    </p>
                  </div>
                )}
                {patient.telecom?.find((t: any) => t.system === 'phone') && (
                  <div>
                    <span className="text-sm text-gray-600">Phone:</span>
                    <p className="font-medium">
                      {patient.telecom.find((t: any) => t.system === 'phone')?.value}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-semibold text-gray-800 mb-3">Raw FHIR Data</h4>
            <pre className="bg-white border rounded p-4 text-xs overflow-auto max-h-96">
              {JSON.stringify(patient, null, 2)}
            </pre>
          </div>
        </div>
      ) : (
        <p className="text-gray-500">No patient data found</p>
      )}
    </div>
  )
}
