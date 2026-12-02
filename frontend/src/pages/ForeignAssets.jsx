
import { useEffect, useMemo, useState } from 'react'

import {
  ArrowLeft,
  Building2,
  Globe2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react'

import { useNavigate } from 'react-router-dom'

import api, { getApiErrorMessage } from '../services/api'
import { useCurrency } from '../context/CurrencyContext'

const initialForm = {
  asset_name: '',
  asset_type: 'FOREIGN STOCK',
  country: 'United States',
  institution: '',
  currency: 'USD',
  acquisition_date: '',
  peak_value: '',
  current_value: '',
  dividend_income: '',
  foreign_tax_paid: '',
}

function ForeignAssets() {
  const navigate = useNavigate()

  const {
    currency: displayCurrency,
    rates,
    format,
    ratesLoading,
  } = useCurrency()

  const [assets, setAssets] = useState([])
  const [summary, setSummary] = useState(null)

  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // Load foreign assets from backend
  const loadAssets = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/foreign-assets/summary')

      setAssets(response.data.assets || [])
      setSummary(response.data)

    } catch (error) {
      console.error('Failed to load foreign assets:', error)

      setError(getApiErrorMessage(error, 'Unable to load foreign assets.'))

    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAssets()
  }, [])

  // Convert individual asset amounts into selected display currency.
  const convertedAssets = useMemo(() => {
    return assets.map(asset => {
      const sourceCurrency = String(
        asset.currency || 'USD'
      ).toUpperCase()

      const rate =
        sourceCurrency === displayCurrency
          ? 1
          : rates[sourceCurrency]

      const validRate =
        Number.isFinite(Number(rate)) &&
        Number(rate) > 0

      return {
        ...asset,
        converted: validRate,
        currentValueDisplay: validRate
          ? Number(asset.current_value || 0) * Number(rate)
          : null,
        peakValueDisplay: validRate
          ? Number(asset.peak_value || 0) * Number(rate)
          : null,
        dividendDisplay: validRate
          ? Number(asset.dividend_income || 0) * Number(rate)
          : null,
        foreignTaxDisplay: validRate
          ? Number(asset.foreign_tax_paid || 0) * Number(rate)
          : null,
      }
    })
  }, [assets, displayCurrency, rates])

  // Aggregate only after converting each asset separately.
  const totals = useMemo(() => {
    const complete = convertedAssets.every(
      asset => asset.converted
    )

    if (!complete) {
      return {
        complete: false,
        currentValue: null,
        peakValue: null,
        dividendIncome: null,
        foreignTax: null,
      }
    }

    return {
      complete: true,

      currentValue: convertedAssets.reduce(
        (total, asset) =>
          total + asset.currentValueDisplay,
        0
      ),

      peakValue: convertedAssets.reduce(
        (total, asset) =>
          total + asset.peakValueDisplay,
        0
      ),

      dividendIncome: convertedAssets.reduce(
        (total, asset) =>
          total + asset.dividendDisplay,
        0
      ),

      foreignTax: convertedAssets.reduce(
        (total, asset) =>
          total + asset.foreignTaxDisplay,
        0
      ),
    }
  }, [convertedAssets])

  // Handle form input
  const handleChange = event => {
    const { name, value } = event.target

    setForm(current => ({
      ...current,
      [name]: value,
    }))
  }

  // Reset add/edit form
  const resetForm = () => {
    setForm(initialForm)
    setEditingId(null)
    setShowForm(false)
  }

  // Add or update foreign asset
  const handleSubmit = async event => {
    event.preventDefault()

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const payload = {
        asset_name: form.asset_name,
        asset_type: form.asset_type,
        country: form.country,
        institution: form.institution,
        currency: form.currency.toUpperCase(),

        acquisition_date: form.acquisition_date,

        peak_value: Number(form.peak_value),
        current_value: Number(form.current_value),

        dividend_income: Number(
          form.dividend_income || 0
        ),

        foreign_tax_paid: Number(
          form.foreign_tax_paid || 0
        ),
      }

      if (editingId) {
        await api.put(
          `/foreign-assets/${editingId}`,
          payload
        )

        setMessage('Foreign asset updated successfully.')

      } else {
        await api.post(
          '/foreign-assets/',
          payload
        )

        setMessage('Foreign asset added successfully.')
      }

      resetForm()
      await loadAssets()

    } catch (error) {
      console.error('Failed to save foreign asset:', error)

      setError(getApiErrorMessage(error, 'Unable to save foreign asset.'))

    } finally {
      setSaving(false)
    }
  }

  // Edit existing asset
  const handleEdit = asset => {
    setEditingId(asset.id)

    setForm({
      asset_name: asset.asset_name || '',
      asset_type: asset.asset_type || 'FOREIGN STOCK',
      country: asset.country || '',
      institution: asset.institution || '',
      currency: asset.currency || 'USD',

      acquisition_date: asset.acquisition_date
        ? asset.acquisition_date.slice(0, 10)
        : '',

      peak_value: String(asset.peak_value ?? 0),
      current_value: String(asset.current_value ?? 0),
      dividend_income: String(asset.dividend_income ?? 0),
      foreign_tax_paid: String(asset.foreign_tax_paid ?? 0),
    })

    setShowForm(true)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  // Delete asset
  const handleDelete = async assetId => {
    const confirmed = window.confirm(
      'Delete this foreign asset?'
    )

    if (!confirmed) return

    try {
      setError('')
      setMessage('')

      await api.delete(`/foreign-assets/${assetId}`)

      setMessage('Foreign asset deleted successfully.')

      await loadAssets()

    } catch (error) {
      setError(getApiErrorMessage(error, 'Unable to delete foreign asset.'))
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-10 text-[var(--text-primary)] transition-colors duration-200 lg:px-10">

      <div className="mx-auto max-w-7xl">

        {/* Header */}

        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">

          <div>

            <button
              onClick={() => navigate('/dashboard')}
              className="mb-5 inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>

            <p className="text-sm font-medium text-[var(--accent)]">
              Compliance
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              Foreign Assets
            </h1>

            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Track foreign investments and disclosure-related information.
            </p>

            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Display currency: {displayCurrency}
              {ratesLoading ? ' · Loading exchange rates...' : ''}
            </p>

          </div>

          <button
            onClick={() => {
              setEditingId(null)
              setForm(initialForm)
              setShowForm(true)
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--text-primary)] px-5 py-3 text-sm font-semibold text-[var(--bg-primary)] transition hover:opacity-85"
          >
            <Plus size={16} />
            Add Foreign Asset
          </button>

        </div>

        {/* Messages */}

        {message && (
          <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-5 py-4 text-sm text-emerald-600 dark:text-emerald-300">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-600 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Add / Edit Form */}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-8 rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 shadow-sm transition-colors duration-200"
          >

            <div>
              <h2 className="font-semibold text-[var(--text-primary)]">
                {editingId ? 'Edit Foreign Asset' : 'Add Foreign Asset'}
              </h2>

              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Enter the asset information used for your compliance analysis.
              </p>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">

              <Input
                label="Asset Name"
                name="asset_name"
                value={form.asset_name}
                onChange={handleChange}
                placeholder="Apple Inc."
                required
              />

              <Select
                label="Asset Type"
                name="asset_type"
                value={form.asset_type}
                onChange={handleChange}
                options={[
                  'FOREIGN STOCK',
                  'RSU',
                  'FOREIGN BANK ACCOUNT',
                  'FOREIGN BROKERAGE',
                  'FOREIGN MUTUAL FUND',
                  'OTHER',
                ]}
              />

              <Input
                label="Country"
                name="country"
                value={form.country}
                onChange={handleChange}
                placeholder="United States"
                required
              />

              <Input
                label="Institution / Broker"
                name="institution"
                value={form.institution}
                onChange={handleChange}
                placeholder="Interactive Brokers"
                required
              />

              <Input
                label="Currency"
                name="currency"
                value={form.currency}
                onChange={handleChange}
                placeholder="USD"
                required
              />

              <Input
                label="Acquisition Date"
                name="acquisition_date"
                type="date"
                value={form.acquisition_date}
                onChange={handleChange}
                required
              />

              <Input
                label="Peak Value"
                name="peak_value"
                type="number"
                min="0"
                step="0.01"
                value={form.peak_value}
                onChange={handleChange}
                placeholder="5000"
                required
              />

              <Input
                label="Current Value"
                name="current_value"
                type="number"
                min="0"
                step="0.01"
                value={form.current_value}
                onChange={handleChange}
                placeholder="4500"
                required
              />

              <Input
                label="Dividend Income"
                name="dividend_income"
                type="number"
                min="0"
                step="0.01"
                value={form.dividend_income}
                onChange={handleChange}
                placeholder="120"
              />

              <Input
                label="Foreign Tax Paid"
                name="foreign_tax_paid"
                type="number"
                min="0"
                step="0.01"
                value={form.foreign_tax_paid}
                onChange={handleChange}
                placeholder="18"
              />

            </div>

            <div className="mt-6 flex justify-end gap-3">

              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-[var(--border-primary)] px-4 py-2.5 text-sm text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)]"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[var(--text-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--bg-primary)] transition hover:opacity-85 disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Asset'
                    : 'Save Asset'}
              </button>

            </div>

          </form>
        )}

        {/* Summary */}

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">

          <SummaryCard
            label="Foreign Assets"
            value={assets.length}
            isCount
          />

          <SummaryCard
            label={`Current Value (${displayCurrency})`}
            value={
              totals.complete
                ? format(totals.currentValue, displayCurrency)
                : 'Rate unavailable'
            }
          />

          <SummaryCard
            label={`Peak Value (${displayCurrency})`}
            value={
              totals.complete
                ? format(totals.peakValue, displayCurrency)
                : 'Rate unavailable'
            }
          />

          <SummaryCard
            label={`Dividend Income (${displayCurrency})`}
            value={
              totals.complete
                ? format(totals.dividendIncome, displayCurrency)
                : 'Rate unavailable'
            }
          />

        </div>

        {!totals.complete && assets.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/10 px-5 py-4 text-sm text-amber-700 dark:text-amber-300">
            One or more currency rates are unavailable. Aggregate totals are hidden rather than mixing currencies incorrectly.
          </div>
        )}

        {/* Asset Register */}

        <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] shadow-sm transition-colors duration-200">

          <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-6 py-5">

            <div>
              <h2 className="font-semibold text-[var(--text-primary)]">
                Foreign Asset Register
              </h2>

              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Asset values are displayed in {displayCurrency}; original currencies are retained.
              </p>
            </div>

            <button
              onClick={loadAssets}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-3 py-2 text-sm text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)] disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                className={loading ? 'animate-spin' : ''}
              />
              Refresh
            </button>

          </div>

          {loading ? (

            <div className="px-6 py-20 text-center">
              <RefreshCw
                size={22}
                className="mx-auto animate-spin text-[var(--text-muted)]"
              />

              <p className="mt-3 text-sm text-[var(--text-muted)]">
                Loading foreign assets...
              </p>
            </div>

          ) : assets.length === 0 ? (

            <div className="px-6 py-20 text-center">
              <Globe2
                size={34}
                className="mx-auto text-[var(--text-muted)]"
              />

              <p className="mt-4 text-[var(--text-secondary)]">
                No foreign assets recorded.
              </p>

              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Add a foreign investment or account to begin.
              </p>
            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[1250px] text-left text-sm">

                <thead className="border-b border-[var(--border-primary)] bg-[var(--surface-secondary)]">

                  <tr className="text-xs uppercase tracking-wider text-[var(--text-muted)]">

                    <th className="px-6 py-4">Asset</th>
                    <th className="px-6 py-4">Type</th>
                    <th className="px-6 py-4">Country</th>
                    <th className="px-6 py-4">Institution</th>
                    <th className="px-6 py-4">Currency</th>
                    <th className="px-6 py-4">Current Value</th>
                    <th className="px-6 py-4">Peak Value</th>
                    <th className="px-6 py-4">Dividend</th>
                    <th className="px-6 py-4">Tax Paid</th>
                    <th className="px-6 py-4">Actions</th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-[var(--border-secondary)]">

                  {convertedAssets.map(asset => (

                    <tr
                      key={asset.id}
                      className="transition hover:bg-[var(--surface-hover)]"
                    >

                      <td className="px-6 py-4">

                        <div className="flex items-center gap-3">

                          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-primary)] bg-[var(--surface-secondary)]">
                            <Building2
                              size={16}
                              className="text-[var(--accent)]"
                            />
                          </div>

                          <span className="font-semibold text-[var(--text-primary)]">
                            {asset.asset_name}
                          </span>

                        </div>

                      </td>

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {asset.asset_type}
                      </td>

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {asset.country}
                      </td>

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {asset.institution}
                      </td>

                      {/* Original currency is intentionally preserved */}

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {asset.currency}
                      </td>

                      <td className="px-6 py-4 font-medium text-[var(--text-primary)]">
                        {asset.converted
                          ? format(asset.currentValueDisplay, displayCurrency)
                          : `Rate unavailable (${asset.currency} → ${displayCurrency})`}
                      </td>

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {asset.converted
                          ? format(asset.peakValueDisplay, displayCurrency)
                          : `Rate unavailable (${asset.currency} → ${displayCurrency})`}
                      </td>

                      <td className="px-6 py-4 text-emerald-600 dark:text-emerald-400">
                        {asset.converted
                          ? format(asset.dividendDisplay, displayCurrency)
                          : `Rate unavailable (${asset.currency} → ${displayCurrency})`}
                      </td>

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {asset.converted
                          ? format(asset.foreignTaxDisplay, displayCurrency)
                          : `Rate unavailable (${asset.currency} → ${displayCurrency})`}
                      </td>

                      <td className="px-6 py-4">

                        <div className="flex items-center gap-2">

                          <button
                            onClick={() => handleEdit(asset)}
                            className="rounded-lg border border-[var(--border-primary)] p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            onClick={() => handleDelete(asset.id)}
                            className="rounded-lg border border-red-500/10 p-2 text-red-500 transition hover:bg-red-500/10"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>

                        </div>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </div>

      </div>

    </div>
  )
}

function Input({ label, ...props }) {
  return (
    <label className="block">

      <span className="mb-2 block text-sm text-[var(--text-secondary)]">
        {label}
      </span>

      <input
        {...props}
        className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]/50"
      />

    </label>
  )
}

function Select({ label, options, ...props }) {
  return (
    <label className="block">

      <span className="mb-2 block text-sm text-[var(--text-secondary)]">
        {label}
      </span>

      <select
        {...props}
        className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]/50"
      >

        {options.map(option => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}

      </select>

    </label>
  )
}

function SummaryCard({ label, value, isCount = false }) {
  return (
    <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5 shadow-sm transition-colors duration-200">

      <p className="text-sm text-[var(--text-muted)]">
        {label}
      </p>

      <p className="mt-3 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
        {isCount ? value : value ?? '—'}
      </p>

    </div>
  )
}

export default ForeignAssets
