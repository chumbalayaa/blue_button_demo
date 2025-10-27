'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import Cookies from 'js-cookie'
import { BlueButtonAPI } from '../lib/bluebutton-api'

interface AuthContextType {
  isAuthenticated: boolean
  isLoading: boolean
  accessToken: string | null
  patientData: any | null
  api: BlueButtonAPI
  login: () => void
  logout: () => void
  handleCallback: (code: string, state?: string | null) => Promise<void>
  fetchPatientData: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [patientData, setPatientData] = useState<any | null>(null)

  const api = BlueButtonAPI.getInstance()

  useEffect(() => {
    // Check if user is already authenticated
    const token = Cookies.get('bluebutton_access_token')
    console.log('AuthProvider useEffect - checking token:', {
      found: !!token,
      tokenLength: token ? token.length : 0,
      tokenPreview: token ? token.substring(0, 20) + '...' : 'none'
    })
    if (token) {
      console.log('AuthProvider useEffect - setting token in API client...')
      api.setAccessToken(token)
      console.log('AuthProvider useEffect - updating auth state...')
      setAccessToken(token)
      setIsAuthenticated(true)
      console.log('AuthProvider useEffect - authentication restored:', {
        apiHasToken: !!api.getAccessToken(),
        stateAuthenticated: true
      })
    }
    setIsLoading(false)
  }, [])

  const login = async () => {
    // Generate a state parameter with at least 16 characters
    // Using crypto.randomUUID() if available, otherwise fallback to a longer random string
    const state = typeof crypto !== 'undefined' && crypto.randomUUID 
      ? crypto.randomUUID()
      : Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2)
    
    Cookies.set('bluebutton_state', state)
    
    const authUrl = await api.getAuthorizationUrl(state)
    window.location.href = authUrl
  }

  const logout = () => {
    Cookies.remove('bluebutton_access_token')
    Cookies.remove('bluebutton_state')
    setAccessToken(null)
    setIsAuthenticated(false)
    setPatientData(null)
    api.clearAccessToken()
  }

  const handleCallback = async (code: string, state?: string | null) => {
    try {
      const storedState = Cookies.get('bluebutton_state')
      console.log('handleCallback - stored state:', storedState, 'received state:', state)
      if (state && state !== storedState) {
        throw new Error('Invalid state parameter')
      }

      console.log('handleCallback - exchanging code for token...')
      const token = await api.exchangeCodeForToken(code)
      console.log('handleCallback - token received:', {
        success: !!token,
        tokenLength: token ? token.length : 0,
        tokenPreview: token ? token.substring(0, 20) + '...' : 'none'
      })
      
      if (!token) {
        throw new Error('No token received from API')
      }
      
      console.log('handleCallback - storing token in cookies...')
      Cookies.set('bluebutton_access_token', token, { expires: 1 })
      
      console.log('handleCallback - setting token in API client...')
      api.setAccessToken(token)
      
      console.log('handleCallback - updating auth state...')
      setAccessToken(token)
      setIsAuthenticated(true)
      
      console.log('handleCallback - authentication complete, token stored:', {
        cookieSet: !!Cookies.get('bluebutton_access_token'),
        apiHasToken: !!api.getAccessToken()
      })
    } catch (error) {
      console.error('Token exchange failed:', error)
      throw error
    }
  }

  const fetchPatientData = async () => {
    try {
      const data = await api.getPatientData()
      setPatientData(data)
    } catch (error) {
      console.error('Failed to fetch patient data:', error)
      throw error
    }
  }

  const value = {
    isAuthenticated,
    isLoading,
    accessToken,
    patientData,
    api,
    login,
    logout,
    handleCallback,
    fetchPatientData,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
