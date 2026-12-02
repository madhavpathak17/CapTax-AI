
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import api from '../services/api'

const CurrencyContext = createContext(null)

export const CURRENCIES = [
  { code: 'INR', label: 'India — INR ₹', country: 'IN' },
  { code: 'USD', label: 'United States — USD $', country: 'US' },
  { code: 'GBP', label: 'United Kingdom — GBP £', country: 'GB' },
  { code: 'EUR', label: 'Eurozone — EUR €', country: 'DE' },
  { code: 'CAD', label: 'Canada — CAD', country: 'CA' },
  { code: 'AUD', label: 'Australia — AUD', country: 'AU' },
  { code: 'SGD', label: 'Singapore — SGD', country: 'SG' },
  { code: 'CHF', label: 'Switzerland — CHF', country: 'CH' },
  { code: 'JPY', label: 'Japan — JPY ¥', country: 'JP' },
]

const SUPPORTED_CODES = CURRENCIES.map(item => item.code)

function getLocalISODate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(
    localStorage.getItem('captax_currency') || 'INR'
  )

  const [jurisdiction, setJurisdiction] = useState(
    localStorage.getItem('captax_jurisdiction') || 'IN'
  )

  const [rates, setRates] = useState({ INR: 1 })
  const [rateInfo, setRateInfo] = useState('')
  const [rateErrors, setRateErrors] = useState([])
  const [ratesLoading, setRatesLoading] = useState(false)

  // Track login/logout changes in the same browser tab.
  const [authVersion, setAuthVersion] = useState(0)

  useEffect(() => {
    const handleAuthChange = () => {
      setAuthVersion(version => version + 1)
    }

    window.addEventListener('captax:auth-changed', handleAuthChange)
    window.addEventListener('captax:session-expired', handleAuthChange)

    return () => {
      window.removeEventListener('captax:auth-changed', handleAuthChange)
      window.removeEventListener('captax:session-expired', handleAuthChange)
    }
  }, [])

  // Load saved preferences after login.
  useEffect(() => {
    let active = true

    const loadPreferences = async () => {
      const token = localStorage.getItem('captax_token')

      if (!token) return

      try {
        const { data } = await api.get('/preferences')

        if (!active) return

        const savedCurrency = SUPPORTED_CODES.includes(
          data.display_currency
        )
          ? data.display_currency
          : 'INR'

        const savedJurisdiction = data.tax_jurisdiction || 'IN'

        setCurrency(savedCurrency)
        setJurisdiction(savedJurisdiction)

        localStorage.setItem('captax_currency', savedCurrency)
        localStorage.setItem(
          'captax_jurisdiction',
          savedJurisdiction
        )
      } catch (error) {
        console.error(
          'Unable to load currency preferences:',
          error.response?.data || error.message
        )
      }
    }

    loadPreferences()

    return () => {
      active = false
    }
  }, [authVersion])

  // Fetch exchange rates whenever currency or authentication changes.
  useEffect(() => {
    let active = true

    const loadRates = async () => {
      const token = localStorage.getItem('captax_token')

      if (!token) {
        setRates(currency === 'INR' ? { INR: 1 } : {})
        setRateErrors([])
        setRateInfo('Please log in to load exchange rates')
        setRatesLoading(false)
        return
      }

      setRatesLoading(true)
      setRateErrors([])
      setRateInfo('Loading exchange rates...')

      const updatedRates = { [currency]: 1 }
      const targetDate = getLocalISODate()

      try {
        const requests = SUPPORTED_CODES
          .filter(code => code !== currency)
          .map(async sourceCurrency => {
            try {
              const response = await api.get('/fx/rate', {
                params: {
                  base: sourceCurrency,
                  quote: currency,
                  target_date: targetDate,
                },
              })

              const rate = Number(response.data?.rate)

              if (!Number.isFinite(rate) || rate <= 0) {
                throw new Error('Invalid exchange rate received')
              }

              return {
                currency: sourceCurrency,
                rate,
                error: false,
              }
            } catch (error) {
              console.error(
                `FX request failed: ${sourceCurrency} → ${currency}`,
                {
                  status: error.response?.status,
                  response: error.response?.data,
                  message: error.message,
                }
              )

              return {
                currency: sourceCurrency,
                rate: null,
                error: true,
              }
            }
          })

        const results = await Promise.all(requests)

        if (!active) return

        const failedCurrencies = []

        results.forEach(result => {
          if (result.error) {
            failedCurrencies.push(result.currency)
          } else {
            updatedRates[result.currency] = result.rate
          }
        })

        setRates(updatedRates)
        setRateErrors(failedCurrencies)

        const availableCount = Object.keys(updatedRates).length

        setRateInfo(
          failedCurrencies.length === 0
            ? `All ${availableCount} currency rates loaded`
            : `${availableCount}/${SUPPORTED_CODES.length} rates loaded. Failed: ${failedCurrencies.join(', ')}`
        )
      } catch (error) {
        console.error('Exchange rate loading failed:', error)

        if (active) {
          setRateErrors(
            SUPPORTED_CODES.filter(code => code !== currency)
          )
          setRateInfo('Unable to load exchange rates')
        }
      } finally {
        if (active) {
          setRatesLoading(false)
        }
      }
    }

    loadRates()

    return () => {
      active = false
    }
  }, [currency, authVersion])

  // Update user preferences.
  const updatePreferences = useCallback(
    async (nextCurrency, nextJurisdiction) => {
      const nextC = nextCurrency || currency
      const nextJ = nextJurisdiction || jurisdiction

      if (!SUPPORTED_CODES.includes(nextC)) {
        console.error('Unsupported display currency:', nextC)
        return
      }

      setCurrency(nextC)
      setJurisdiction(nextJ)

      localStorage.setItem('captax_currency', nextC)
      localStorage.setItem('captax_jurisdiction', nextJ)

      if (localStorage.getItem('captax_token')) {
        try {
          await api.put('/preferences', {
            display_currency: nextC,
            tax_jurisdiction: nextJ,
          })
        } catch (error) {
          console.error(
            'Unable to save preferences:',
            error.response?.data || error.message
          )
        }
      }

      window.dispatchEvent(
        new Event('captax:preferences-changed')
      )
    },
    [currency, jurisdiction]
  )

  // Convert original transaction currency into selected display currency.
  const format = useCallback(
    (value, sourceCurrency = 'INR') => {
      const amount = Number(value ?? 0)

      if (!Number.isFinite(amount)) return '—'

      const source = String(sourceCurrency || 'INR').toUpperCase()

      let convertedAmount = amount

      if (source !== currency) {
        const conversionRate = rates[source]

        if (
          conversionRate == null ||
          !Number.isFinite(conversionRate) ||
          conversionRate <= 0
        ) {
          return `Rate unavailable (${source} → ${currency})`
        }

        convertedAmount = amount * conversionRate
      }

      try {
        return new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency,
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(convertedAmount)
      } catch {
        return `${currency} ${convertedAmount.toFixed(2)}`
      }
    },
    [currency, rates]
  )

  const value = useMemo(
    () => ({
      currency,
      jurisdiction,
      rates,
      rate: rates.INR ?? null,
      rateInfo,
      rateErrors,
      ratesLoading,
      updatePreferences,
      format,
    }),
    [
      currency,
      jurisdiction,
      rates,
      rateInfo,
      rateErrors,
      ratesLoading,
      updatePreferences,
      format,
    ]
  )

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  )
}

export function useCurrency() {
  const value = useContext(CurrencyContext)

  if (!value) {
    throw new Error(
      'useCurrency must be used within CurrencyProvider'
    )
  }

  return value
}
