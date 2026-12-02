
import { useEffect, useState } from 'react'

import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  Globe2,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  WalletCards,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { useNavigate } from 'react-router-dom'

import api, { getApiErrorMessage } from '../services/api'
import { useCurrency } from '../context/CurrencyContext'


function Dashboard() {
  const { format } = useCurrency()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/dashboard/summary')

      setData(response.data)

    } catch (error) {
      console.error(
        'Failed to load dashboard:',
        error
      )

      setError(getApiErrorMessage(error, 'Unable to load dashboard data.'))

    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  if (loading && !data) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <div className="text-center">
          <RefreshCw size={24} className="mx-auto animate-spin text-[var(--accent)]" />
          <p className="mt-4 text-sm text-[var(--text-secondary)]">Preparing your tax overview...</p>
        </div>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-10 text-[var(--text-primary)] lg:px-10">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-500/20 bg-[var(--surface-primary)] p-8 text-center shadow-sm sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-300">
            <BarChart3 size={22} />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">Your overview is temporarily unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
            We couldn’t load your portfolio and tax summary. No figures are shown so an unavailable report isn’t mistaken for a zero balance.
          </p>
          <p className="mt-3 rounded-xl bg-[var(--surface-secondary)] px-4 py-3 text-left text-xs leading-5 text-[var(--text-muted)]">
            {error}
          </p>
          <button
            type="button"
            onClick={loadDashboard}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105 dark:text-[#062116]"
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      </div>
    )
  }

  const gainByTerm = [
    { term: 'Short-term', amount: Number(data?.short_term_gain ?? 0) },
    { term: 'Long-term', amount: Number(data?.long_term_gain ?? 0) },
  ]
  const activityMix = [
    { name: 'Buy orders', value: Number(data?.buy_transactions ?? 0) },
    { name: 'Sell orders', value: Number(data?.sell_transactions ?? 0) },
  ].filter((item) => item.value > 0)
  const totalActivity = activityMix.reduce((total, item) => total + item.value, 0)

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-10 text-[var(--text-primary)] transition-colors duration-200 lg:px-10">

      <div className="mx-auto max-w-7xl">

        {/* Header */}

        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">

          <div>

            <p className="text-sm font-medium text-[var(--accent)]">
              Overview
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              Dashboard
            </h1>

            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Monitor your portfolio, capital gains and foreign assets.
            </p>

          </div>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-4 py-3 text-sm text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)] disabled:opacity-60"
          >

            <RefreshCw
              size={15}
              className={loading ? 'animate-spin' : ''}
            />

            Refresh

          </button>

        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 px-5 py-4 text-sm text-red-500 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Primary Statistics */}

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">

          <StatCard
            label="Total Transactions"
            value={data?.total_transactions ?? 0}
            icon={<FileSpreadsheet size={18} />}
          />

          <StatCard
            label="Net Capital Gain"
            value={format(data?.net_gain_loss ?? 0)}
            icon={
              data?.net_gain_loss >= 0
                ? <TrendingUp size={18} />
                : <TrendingDown size={18} />
            }
            accent={
              data?.net_gain_loss >= 0
                ? 'positive'
                : 'negative'
            }
          />

          <StatCard
            label="Foreign Assets"
            value={data?.foreign_asset_count ?? 0}
            icon={<Globe2 size={18} />}
          />

          <StatCard
            label="Remaining Holdings"
            value={data?.remaining_holdings ?? 0}
            icon={<WalletCards size={18} />}
          />

        </div>

        {/* Secondary Statistics */}

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">

          <MiniCard
            label="Buy Orders"
            value={data?.buy_transactions ?? 0}
          />

          <MiniCard
            label="Sell Orders"
            value={data?.sell_transactions ?? 0}
          />

          <MiniCard
            label="Total Gains"
            value={format(data?.total_gain ?? 0)}
            positive
          />

          <MiniCard
            label="Total Losses"
            value={format(data?.total_loss ?? 0)}
            negative
          />

        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-2">
          <section className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">Realized gains by holding period</h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">FIFO-calculated gains, displayed in your selected currency.</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <TrendingUp size={18} />
              </span>
            </div>
            {gainByTerm.some((item) => item.amount > 0) ? (
              <div className="mt-5 h-[260px]" role="img" aria-label="Bar chart comparing short-term and long-term realized gains">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gainByTerm} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                    <CartesianGrid vertical={false} stroke="var(--border-secondary)" strokeDasharray="4 4" />
                    <XAxis dataKey="term" tickLine={false} axisLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <YAxis
                      width={58}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                      tickFormatter={(value) => new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--surface-hover)' }}
                      formatter={(value) => [format(Number(value)), 'Realized gain']}
                      contentStyle={{ backgroundColor: 'var(--surface-primary)', borderColor: 'var(--border-primary)', borderRadius: 12 }}
                    />
                    <Bar dataKey="amount" name="Realized gain" fill="var(--accent)" radius={[7, 7, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <ChartEmptyState message="Realized gains will appear after a sale is matched to a purchase lot." />
            )}
          </section>

          <section className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">Transaction activity</h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">Buy and sell mix across imported transactions.</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <FileSpreadsheet size={18} />
              </span>
            </div>
            {totalActivity > 0 ? (
              <div className="relative mt-3 h-[280px]" role="img" aria-label="Donut chart showing buy and sell transaction counts">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activityMix}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={66}
                      outerRadius={94}
                      paddingAngle={4}
                      stroke="none"
                    >
                      <Cell fill="#059669" />
                      <Cell fill="#60a5fa" />
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [value, name]}
                      contentStyle={{ backgroundColor: 'var(--surface-primary)', borderColor: 'var(--border-primary)', borderRadius: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-semibold">{totalActivity}</span>
                  <span className="text-xs text-[var(--text-muted)]">transactions</span>
                </div>
                <div className="absolute bottom-1 left-0 right-0 flex justify-center gap-5 text-xs text-[var(--text-secondary)]">
                  {activityMix.map((item) => (
                    <span key={item.name} className="inline-flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${item.name === 'Buy orders' ? 'bg-emerald-600' : 'bg-blue-400'}`} />
                      {item.name} · {item.value}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <ChartEmptyState message="Your imported buy and sell transactions will be summarized here." />
            )}
          </section>
        </div>

        {/* Analytics */}

        <div className="mt-8 grid gap-6 lg:grid-cols-2">

          {/* Capital Gains */}

          <section className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 shadow-sm transition-colors duration-200">

            <div className="flex items-start justify-between">

              <div>

                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Capital Gains
                </p>

                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Current FIFO-based gain distribution.
                </p>

              </div>

              <BarChart3
                size={19}
                className="text-[var(--accent)]"
              />

            </div>

            <div className="mt-7 space-y-5">

              <ProgressRow
                format={format}
                label="Short-Term Gains"
                value={data?.short_term_gain ?? 0}
                total={data?.total_gain ?? 0}
              />

              <ProgressRow
                format={format}
                label="Long-Term Gains"
                value={data?.long_term_gain ?? 0}
                total={data?.total_gain ?? 0}
              />

            </div>

            <button
              onClick={() => navigate('/capital-gains')}
              className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] transition hover:text-[var(--accent-light)]"
            >

              View Capital Gains

              <ArrowRight size={15} />

            </button>

          </section>

          {/* Foreign Asset Exposure */}

          <section className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 shadow-sm transition-colors duration-200">

            <div className="flex items-start justify-between">

              <div>

                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Foreign Asset Exposure
                </p>

                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Values converted into the selected display currency.
                </p>

              </div>

              <Globe2
                size={19}
                className="text-[var(--accent)]"
              />

            </div>

            <div className="mt-7 grid grid-cols-2 gap-5">

              <Metric
                label="Current Value"
                value={formatForeignCurrencyBreakdown(
                  data,
                  'current_value',
                  format
                )}
              />

              <Metric
                label="Peak Value"
                value={formatForeignCurrencyBreakdown(
                  data,
                  'peak_value',
                  format
                )}
              />

              <Metric
                label="Dividends"
                value={formatForeignCurrencyBreakdown(
                  data,
                  'dividend_income',
                  format
                )}
              />

              <Metric
                label="Foreign Tax Paid"
                value={formatForeignCurrencyBreakdown(
                  data,
                  'foreign_tax_paid',
                  format
                )}
              />

            </div>

            <button
              onClick={() => navigate('/foreign-assets')}
              className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] transition hover:text-[var(--accent-light)]"
            >

              Manage Foreign Assets

              <ArrowRight size={15} />

            </button>

          </section>

        </div>

        {/* Quick Actions */}

        <section className="mt-8 rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 shadow-sm transition-colors duration-200">

          <div>

            <p className="font-semibold text-[var(--text-primary)]">
              Quick Actions
            </p>

            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Continue managing your CapTax AI workspace.
            </p>

          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-3">

            <ActionButton
              icon={<FileSpreadsheet size={17} />}
              title="Transactions"
              description="Upload and review broker transactions."
              onClick={() => navigate('/transactions')}
            />

            <ActionButton
              icon={<TrendingUp size={17} />}
              title="Capital Gains"
              description="Review FIFO matching and realized gains."
              onClick={() => navigate('/capital-gains')}
            />

            <ActionButton
              icon={<Globe2 size={17} />}
              title="Foreign Assets"
              description="Manage foreign investment disclosures."
              onClick={() => navigate('/foreign-assets')}
            />

          </div>

        </section>

      </div>

    </div>
  )
}

function ChartEmptyState({ message }) {
  return (
    <div className="mt-5 flex h-[260px] items-center justify-center rounded-xl border border-dashed border-[var(--border-primary)] bg-[var(--surface-secondary)] px-6 text-center text-sm text-[var(--text-muted)]">
      {message}
    </div>
  )
}


function StatCard({
  label,
  value,
  icon,
  accent,
}) {

  let valueClass = 'text-[var(--text-primary)]'

  if (accent === 'positive') {
    valueClass = 'text-emerald-600 dark:text-emerald-400'
  }

  if (accent === 'negative') {
    valueClass = 'text-red-600 dark:text-red-400'
  }

  return (
    <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5 shadow-sm transition-colors duration-200">

      <div className="flex items-center justify-between">

        <p className="text-sm text-[var(--text-muted)]">
          {label}
        </p>

        <div className="text-[var(--text-muted)]">
          {icon}
        </div>

      </div>

      <p className={`mt-4 text-3xl font-semibold tracking-tight ${valueClass}`}>
        {value}
      </p>

    </div>
  )
}


function MiniCard({
  label,
  value,
  positive,
  negative,
}) {

  let valueClass = 'text-[var(--text-primary)]'

  if (positive) {
    valueClass = 'text-emerald-600 dark:text-emerald-400'
  }

  if (negative) {
    valueClass = 'text-red-600 dark:text-red-400'
  }

  return (
    <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5 shadow-sm transition-colors duration-200">

      <p className="text-sm text-[var(--text-muted)]">
        {label}
      </p>

      <p className={`mt-3 text-2xl font-semibold ${valueClass}`}>
        {value}
      </p>

    </div>
  )
}


function ProgressRow({
  label,
  value,
  total,
  format = (value) => String(value),
}) {

  const percentage =
    total > 0
      ? Math.min(
          100,
          Math.max(0, (value / total) * 100)
        )
      : 0

  return (
    <div>

      <div className="flex items-center justify-between">

        <span className="text-sm text-[var(--text-secondary)]">
          {label}
        </span>

        <span className="text-sm font-medium text-[var(--text-primary)]">
          {format(value)}
        </span>

      </div>

      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/[0.06]">

        <div
          className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
          style={{
            width: `${percentage}%`,
          }}
        />

      </div>

    </div>
  )
}


function Metric({
  label,
  value,
}) {

  return (
    <div>

      <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </p>

      <p className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
        {value}
      </p>

    </div>
  )
}


function ActionButton({
  icon,
  title,
  description,
  onClick,
}) {

  return (
    <button
      onClick={onClick}
      className="group flex items-start gap-4 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-secondary)] p-4 text-left transition hover:border-[var(--border-primary)] hover:bg-[var(--surface-hover)]"
    >

      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-primary)] bg-[var(--surface-hover)] text-[var(--accent)]">
        {icon}
      </div>

      <div>

        <p className="text-sm font-medium text-[var(--text-primary)]">
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
          {description}
        </p>

      </div>

    </button>
  )
}


// Convert each foreign currency group into the selected display currency.
// Original currency information remains stored in the backend.

function formatForeignCurrencyBreakdown(data, field, format) {
  const totals = data?.foreign_currency_totals || []

  if (totals.length === 0) {
    return '—'
  }

  return totals.map((item) => {
    const amount = Number(item[field] ?? 0)

    return format(amount, item.currency)
  }).join(' · ')
}


export default Dashboard
