'use client'

import { useState } from 'react'
import { useAuth } from '../providers/AuthProvider'
import LoadingSpinner from './LoadingSpinner'
import PatientInfo from './PatientInfo'
import ClaimsList from './ClaimsList'
import CoverageInfo from './CoverageInfo'
import APITester from './APITester'

export default function PatientDashboard() {
  const { patientData, fetchPatientData } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFetchData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      await fetchPatientData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data')
    } finally {
      setIsLoading(false)
    }
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'patient', label: 'Patient Info', icon: '👤' },
    { id: 'claims', label: 'Claims', icon: '📋' },
    { id: 'coverage', label: 'Coverage', icon: '🛡️' },
    { id: 'api', label: 'API Tester', icon: '🔧' },
  ]

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">Patient Dashboard</h2>
          <button
            onClick={handleFetchData}
            disabled={isLoading}
            className="bg-blue-button-600 hover:bg-blue-button-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            {isLoading ? <LoadingSpinner /> : 'Refresh Data'}
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-button-500 text-blue-button-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border">
        {activeTab === 'overview' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-4">Welcome to your Blue Button Dashboard</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-button-50 border border-blue-button-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-button-800 mb-2">Patient Data</h4>
                <p className="text-blue-button-700 text-sm">
                  View your personal information and demographics
                </p>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-semibold text-green-800 mb-2">Claims History</h4>
                <p className="text-green-700 text-sm">
                  Explore your Medicare claims and Explanation of Benefits
                </p>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <h4 className="font-semibold text-purple-800 mb-2">Coverage Info</h4>
                <p className="text-purple-700 text-sm">
                  Check your Medicare coverage details
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'patient' && <PatientInfo />}
        {activeTab === 'claims' && <ClaimsList />}
        {activeTab === 'coverage' && <CoverageInfo />}
        {activeTab === 'api' && <APITester />}
      </div>
    </div>
  )
}
