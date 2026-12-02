
import { useEffect, useState } from 'react'

import {
  ArrowLeft,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'

import { useNavigate } from 'react-router-dom'
import api, { getApiErrorMessage } from '../services/api'

function CapitalGains() {
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadCapitalGains = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/capital-gains/summary')
      setData(response.data)
    } catch (error) {
      console.error('Failed to load capital gains:', error)

      setError(getApiErrorMessage(error, 'Unable to calculate capital gains.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCapitalGains()
  }, [])

  // All tax summary values come directly from historical INR calculations.
  const summary = {
    net: data?.net_gain_loss_inr ?? 0,
    gains: data?.total_gain_inr ?? 0,
    losses: data?.total_loss_inr ?? 0,
    shortGain: data?.short_term_gain_inr ?? 0,
    shortLoss: data?.short_term_loss_inr ?? 0,
    longGain: data?.long_term_gain_inr ?? 0,
    longLoss: data?.long_term_loss_inr ?? 0,
  }

  const matches = Array.isArray(data?.matches) ? data.matches : []
  const remainingHoldings = Array.isArray(data?.remaining_holdings)
    ? data.remaining_holdings
    : []

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-10 text-[var(--text-primary)] lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex min-h-[70vh] items-center justify-center">
            <div className="text-center">
              <RefreshCw
                size={24}
                className="mx-auto animate-spin text-[var(--text-muted)]"
              />
              <p className="mt-4 text-sm text-[var(--text-muted)]">
                Calculating capital gains...
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-10 text-[var(--text-primary)] lg:px-10">
        <div className="mx-auto max-w-7xl">
          <button
            onClick={() => navigate('/dashboard')}
            className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>

          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-6 py-5 text-red-600 dark:text-red-300">
            {error}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-10 text-[var(--text-primary)] lg:px-10">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <button
              onClick={() => navigate('/dashboard')}
              className="mb-5 inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>

            <p className="text-sm font-medium text-[var(--accent)]">
              Tax Intelligence
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              Capital Gains
            </h1>

            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              FIFO-based capital gains analysis from your imported transactions.
            </p>

            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Tax calculation currency: INR · Historical transaction-date exchange rates
            </p>
          </div>

          <button
            onClick={loadCapitalGains}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-4 py-3 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
          >
            <RefreshCw size={15} />
            Recalculate
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Net Gain / Loss"
            value={formatINR(summary.net)}
            positive={summary.net >= 0}
          />

          <SummaryCard
            label="Total Gains"
            value={formatINR(summary.gains)}
            positive
          />

          <SummaryCard
            label="Total Losses"
            value={formatINR(summary.losses)}
            positive={false}
          />

          <SummaryCard
            label="Matched Transactions"
            value={data?.matched_transactions ?? matches.length}
            isCount
          />
        </div>

        {/* Historical INR Breakdown */}
        <div className="mt-5 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] px-5 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">
                Historical INR Tax Calculation
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Purchase cost and sale proceeds are converted using their respective transaction-date exchange rates.
              </p>
            </div>

            <div className="text-sm sm:text-right">
              <p className="text-xs text-[var(--text-muted)]">
                Net Realized Gain
              </p>
              <p className="mt-1 text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                {formatINR(summary.net)}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 border-t border-[var(--border-primary)] pt-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-[var(--text-muted)]">
                Historical INR Cost Basis
              </p>
              <p className="mt-1 font-semibold">
                {formatINR(data?.total_cost_basis_inr)}
              </p>
            </div>

            <div>
              <p className="text-xs text-[var(--text-muted)]">
                Historical INR Sale Value
              </p>
              <p className="mt-1 font-semibold">
                {formatINR(data?.total_sale_value_inr)}
              </p>
            </div>
          </div>
        </div>

        {/* Short-Term / Long-Term */}
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <GainCard
            title="Short-Term"
            gain={formatINR(summary.shortGain)}
            loss={formatINR(summary.shortLoss)}
          />

          <GainCard
            title="Long-Term"
            gain={formatINR(summary.longGain)}
            loss={formatINR(summary.longLoss)}
          />
        </div>

        {/* FIFO Matches */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] shadow-sm">
          <div className="border-b border-[var(--border-primary)] px-6 py-5">
            <h2 className="font-semibold">
              FIFO Matching Results
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Each sale is matched against the earliest available purchase lot.
            </p>
          </div>

          {matches.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <p className="text-[var(--text-secondary)]">
                No completed sales found.
              </p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Upload BUY and SELL transactions to calculate capital gains.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1550px] text-left text-sm">
                <thead className="border-b border-[var(--border-primary)] bg-[var(--surface-secondary)]">
                  <tr className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-5 py-4">Symbol</th>
                    <th className="px-5 py-4">Buy Date</th>
                    <th className="px-5 py-4">Sell Date</th>
                    <th className="px-5 py-4">Quantity</th>
                    <th className="px-5 py-4">Original Cost</th>
                    <th className="px-5 py-4">Original Sale</th>
                    <th className="px-5 py-4">Original Gain</th>
                    <th className="px-5 py-4">INR Cost Basis</th>
                    <th className="px-5 py-4">INR Sale Value</th>
                    <th className="px-5 py-4">INR Gain / Loss</th>
                    <th className="px-5 py-4">Holding</th>
                    <th className="px-5 py-4">Classification</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[var(--border-secondary)]">
                  {matches.map((match, index) => (
                    <tr
                      key={`${match.sell_transaction_id}-${index}`}
                      className="transition hover:bg-[var(--surface-hover)]"
                    >
                      <td className="px-5 py-4 font-semibold">
                        {match.symbol}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-secondary)]">
                        {formatDate(match.buy_date)}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-secondary)]">
                        {formatDate(match.sell_date)}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-secondary)]">
                        {match.quantity}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-secondary)]">
                        {formatMoney(match.cost_basis, match.buy_currency || match.currency)}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-secondary)]">
                        {formatMoney(match.sale_value, match.sell_currency || match.currency)}
                      </td>

                      <td
                        className={
                          match.gain_loss >= 0
                            ? 'px-5 py-4 font-semibold text-emerald-600 dark:text-emerald-400'
                            : 'px-5 py-4 font-semibold text-red-600 dark:text-red-400'
                        }
                      >
                        {formatMoney(match.gain_loss, match.currency)}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-secondary)]">
                        {formatINR(match.cost_basis_inr)}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-secondary)]">
                        {formatINR(match.sale_value_inr)}
                      </td>

                      <td
                        className={
                          match.gain_loss_inr >= 0
                            ? 'px-5 py-4 font-semibold text-emerald-600 dark:text-emerald-400'
                            : 'px-5 py-4 font-semibold text-red-600 dark:text-red-400'
                        }
                      >
                        {formatINR(match.gain_loss_inr)}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-secondary)]">
                        {match.holding_days} days
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={
                            match.classification === 'LONG_TERM'
                              ? 'rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-300'
                              : 'rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-600 dark:text-blue-300'
                          }
                        >
                          {formatClassification(match.classification)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Remaining Holdings */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] shadow-sm">
          <div className="border-b border-[var(--border-primary)] px-6 py-5">
            <h2 className="font-semibold">
              Remaining Holdings
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Unmatched BUY lots remaining after FIFO processing.
            </p>
          </div>

          {remainingHoldings.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[var(--text-muted)]">
              No remaining holdings.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="border-b border-[var(--border-primary)] bg-[var(--surface-secondary)]">
                  <tr className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-6 py-4">Symbol</th>
                    <th className="px-6 py-4">Buy Date</th>
                    <th className="px-6 py-4">Quantity</th>
                    <th className="px-6 py-4">Buy Price</th>
                    <th className="px-6 py-4">Original Currency</th>
                    <th className="px-6 py-4">Cost Basis</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[var(--border-secondary)]">
                  {remainingHoldings.map((holding, index) => (
                    <tr
                      key={`${holding.transaction_id}-${index}`}
                      className="transition hover:bg-[var(--surface-hover)]"
                    >
                      <td className="px-6 py-4 font-semibold">
                        {holding.symbol}
                      </td>

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {formatDate(holding.buy_date)}
                      </td>

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {holding.quantity}
                      </td>

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {formatMoney(holding.buy_price, holding.currency)}
                      </td>

                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        {holding.currency}
                      </td>

                      <td className="px-6 py-4 font-medium">
                        {formatMoney(holding.cost_basis, holding.currency)}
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

function SummaryCard({ label, value, positive, isCount = false }) {
  return (
    <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5 shadow-sm">
      <p className="text-sm text-[var(--text-muted)]">
        {label}
      </p>

      <div className="mt-3 flex items-center gap-2">
        {positive !== undefined && !isCount && (
          positive
            ? <TrendingUp size={18} className="text-emerald-600 dark:text-emerald-400" />
            : <TrendingDown size={18} className="text-red-600 dark:text-red-400" />
        )}

        <p
          className={
            isCount
              ? 'text-3xl font-semibold tracking-tight text-[var(--text-primary)]'
              : positive
                ? 'text-2xl font-semibold tracking-tight text-emerald-600 dark:text-emerald-400'
                : 'text-2xl font-semibold tracking-tight text-red-600 dark:text-red-400'
          }
        >
          {isCount ? value : value ?? '—'}
        </p>
      </div>
    </div>
  )
}

function GainCard({ title, gain, loss }) {
  return (
    <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 shadow-sm">
      <p className="text-sm font-medium">
        {title}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-5">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Gains
          </p>
          <p className="mt-2 text-lg font-semibold text-emerald-600 dark:text-emerald-400">
            {gain}
          </p>
        </div>

        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Losses
          </p>
          <p className="mt-2 text-lg font-semibold text-red-600 dark:text-red-400">
            {loss}
          </p>
        </div>
      </div>
    </div>
  )
}

function formatINR(value) {
  return formatMoney(value, 'INR')
}

function formatMoney(value, currency = 'INR') {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return '—'
  }

  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: String(currency).toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value))
  } catch {
    return `${currency} ${Number(value).toFixed(2)}`
  }
}

function formatDate(date) {
  if (!date) return '—'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return date

  return parsedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatClassification(classification) {
  if (classification === 'LONG_TERM') return 'Long Term'
  if (classification === 'SHORT_TERM') return 'Short Term'
  return classification || '—'
}

export default CapitalGains
