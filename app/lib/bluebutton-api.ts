import axios from 'axios'

class BlueButtonAPI {
  private baseURL: string
  private clientId: string
  private clientSecret: string
  private redirectUri: string
  private accessToken: string | null = null
  private codeVerifier: string | null = null
  private static instance: BlueButtonAPI | null = null

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_BLUE_BUTTON_BASE_URL || 'https://sandbox.bluebutton.cms.gov'
    this.clientId = process.env.NEXT_PUBLIC_BLUE_BUTTON_CLIENT_ID || ''
    this.clientSecret = process.env.NEXT_PUBLIC_BLUE_BUTTON_CLIENT_SECRET || ''
    this.redirectUri = process.env.NEXT_PUBLIC_BLUE_BUTTON_REDIRECT_URI || 'http://localhost:3000/callback'

    console.log('BlueButtonAPI constructor - Environment check:', {
      baseURL: this.baseURL,
      clientId: this.clientId ? 'present' : 'missing',
      clientSecret: this.clientSecret ? 'present' : 'missing',
      redirectUri: this.redirectUri,
      hasClientId: !!this.clientId,
      hasClientSecret: !!this.clientSecret
    })
  }

  static getInstance(): BlueButtonAPI {
    if (!BlueButtonAPI.instance) {
      BlueButtonAPI.instance = new BlueButtonAPI()
    }
    return BlueButtonAPI.instance
  }

  setAccessToken(token: string) {
    this.accessToken = token
  }

  getAccessToken() {
    return this.accessToken
  }

  clearAccessToken() {
    this.accessToken = null
    this.codeVerifier = null

    // Clean up stored code verifier
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('bluebutton_code_verifier')
      document.cookie = 'bluebutton_code_verifier=; max-age=0; path=/'
    }
  }

  // PKCE utility methods
  private generateCodeVerifier(): string {
    const array = new Uint8Array(32)
    crypto.getRandomValues(array)
    return btoa(String.fromCharCode.apply(null, Array.from(array)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
  }

  private async generateCodeChallenge(verifier: string): Promise<string> {
    const encoder = new TextEncoder()
    const data = encoder.encode(verifier)
    const digest = await crypto.subtle.digest('SHA-256', data)
    return btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(digest))))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
  }

  async getAuthorizationUrl(state: string): Promise<string> {
    // Generate PKCE parameters
    this.codeVerifier = this.generateCodeVerifier()
    const codeChallenge = await this.generateCodeChallenge(this.codeVerifier)

    // Store code verifier in both sessionStorage and cookies for reliability
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('bluebutton_code_verifier', this.codeVerifier)
      // Also store in cookies as backup (expires in 10 minutes)
      document.cookie = `bluebutton_code_verifier=${this.codeVerifier}; max-age=600; path=/`
    }

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      state: state,
      scope: 'patient/Patient.read patient/ExplanationOfBenefit.read patient/Coverage.read',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    })

    console.log('BlueButtonAPI getAuthorizationUrl:', {
      baseURL: this.baseURL,
      clientId: this.clientId,
      redirectUri: this.redirectUri,
      state: state,
      stateLength: state.length,
      codeChallenge: codeChallenge,
      codeVerifier: this.codeVerifier,
      storedInSessionStorage: typeof window !== 'undefined' ? !!sessionStorage.getItem('bluebutton_code_verifier') : false,
      fullUrl: `${this.baseURL}/v2/o/authorize/?${params.toString()}`
    });

    return `${this.baseURL}/v2/o/authorize/?${params.toString()}`
  }

  async exchangeCodeForToken(code: string): Promise<string> {
    // Retrieve code verifier from sessionStorage or cookies if not already set
    if (!this.codeVerifier && typeof window !== 'undefined') {
      this.codeVerifier = sessionStorage.getItem('bluebutton_code_verifier')

      // If not found in sessionStorage, try cookies as fallback
      if (!this.codeVerifier) {
        const cookies = document.cookie.split(';')
        for (let cookie of cookies) {
          const [name, value] = cookie.trim().split('=')
          if (name === 'bluebutton_code_verifier') {
            this.codeVerifier = value
            break
          }
        }
      }
    }

    console.log('BlueButtonAPI exchangeCodeForToken - Code verifier check:', {
      hasCodeVerifier: !!this.codeVerifier,
      fromSessionStorage: typeof window !== 'undefined' ? !!sessionStorage.getItem('bluebutton_code_verifier') : false,
      fromCookies: typeof window !== 'undefined' ? document.cookie.includes('bluebutton_code_verifier') : false
    })

    if (!this.codeVerifier) {
      throw new Error('Code verifier not found. Please restart the authorization flow.')
    }

    console.log('BlueButtonAPI exchangeCodeForToken - Making token request:', {
      url: `${this.baseURL}/v2/o/token/`,
      grant_type: 'authorization_code',
      code: code ? 'present' : 'missing',
      redirect_uri: this.redirectUri,
      client_id: this.clientId ? 'present' : 'missing',
      client_secret: this.clientSecret ? 'present' : 'missing',
      code_verifier: this.codeVerifier ? 'present' : 'missing'
    })

    const response = await axios.post(`${this.baseURL}/v2/o/token/`, {
      grant_type: 'authorization_code',
      code: code,
      redirect_uri: this.redirectUri,
      client_id: this.clientId,
      client_secret: this.clientSecret,
      code_verifier: this.codeVerifier,
    }, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })

    console.log('BlueButtonAPI exchangeCodeForToken - Token response:', {
      status: response.status,
      hasAccessToken: !!response.data.access_token,
      tokenType: response.data.token_type,
      expiresIn: response.data.expires_in,
      scope: response.data.scope,
      responseKeys: Object.keys(response.data)
    })

    // Clean up the code verifier after successful exchange
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('bluebutton_code_verifier')
      // Also remove from cookies
      document.cookie = 'bluebutton_code_verifier=; max-age=0; path=/'
    }
    this.codeVerifier = null

    const accessToken = response.data.access_token
    if (!accessToken) {
      throw new Error('No access token received from Blue Button API')
    }

    console.log('BlueButtonAPI exchangeCodeForToken - Returning token:', {
      tokenLength: accessToken.length,
      tokenPreview: accessToken.substring(0, 20) + '...'
    })

    return accessToken
  }

  private async makeRequest(endpoint: string) {
    if (!this.accessToken) {
      throw new Error('No access token available')
    }

    console.log('BlueButtonAPI makeRequest:', {
      endpoint: endpoint,
      hasToken: !!this.accessToken,
      tokenPreview: this.accessToken.substring(0, 20) + '...',
      fullUrl: `${this.baseURL}${endpoint}`
    });

    const response = await axios.get(`${this.baseURL}${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Accept': 'application/fhir+json',
      },
    })

    return response.data
  }

  async getPatientData() {
    return await this.makeRequest('/v2/fhir/Patient')
  }

  async getExplanationOfBenefits() {
    return await this.makeRequest('/v2/fhir/ExplanationOfBenefit')
  }

  async getCoverage() {
    return await this.makeRequest('/v2/fhir/Coverage')
  }

  async getPatientById(patientId: string) {
    return await this.makeRequest(`/v2/fhir/Patient/${patientId}`)
  }

  async getEOBById(eobId: string) {
    return await this.makeRequest(`/v2/fhir/ExplanationOfBenefit/${eobId}`)
  }

  async searchPatients(params: Record<string, string>) {
    const queryString = new URLSearchParams(params).toString()
    return await this.makeRequest(`/v2/fhir/Patient?${queryString}`)
  }

  async searchEOBs(params: Record<string, string>) {
    const queryString = new URLSearchParams(params).toString()
    return await this.makeRequest(`/v2/fhir/ExplanationOfBenefit?${queryString}`)
  }
}

export { BlueButtonAPI }
