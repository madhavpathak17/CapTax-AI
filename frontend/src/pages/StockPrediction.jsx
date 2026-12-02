
import { useEffect, useRef, useState } from 'react'
import {
  BrainCircuit,
  TrendingUp,
  Activity,
  BarChart3,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Database,
  CalendarDays,
  CheckCircle2,
  FileUp,
  Upload,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import api, { getApiErrorMessage } from '../services/api'

function StockPrediction() {
  const [stocks, setStocks] = useState([])
  const [selectedSymbol, setSelectedSymbol] = useState('TCS')
  const [mode, setMode] = useState('dataset')
  const [selectedFile, setSelectedFile] = useState(null)
  const [result, setResult] = useState(null)
  const [loadingStocks, setLoadingStocks] = useState(true)
  const [loadingPrediction, setLoadingPrediction] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  // Load available stocks from backend
  useEffect(() => {
    const fetchStocks = async () => {
      try {
        const response = await api.get('/ml/stocks')

        const availableStocks = response.data.stocks || []
        setStocks(availableStocks)

        if (
          availableStocks.length > 0 &&
          !availableStocks.some(stock => stock.symbol === 'TCS')
        ) {
          setSelectedSymbol(availableStocks[0].symbol)
        }
      } catch (err) {
        setError(getApiErrorMessage(
          err,
          'Unable to load available stocks. Check your backend.',
        ))
      } finally {
        setLoadingStocks(false)
      }
    }

    fetchStocks()
  }, [])

  // Generate prediction for selected stock
  const handlePredict = async () => {
    if (!selectedSymbol) {
      setError('Please select a stock first.')
      return
    }

    setLoadingPrediction(true)
    setError('')
    setResult(null)

    try {
      const response = await api.post(
        `/ml/predict/${encodeURIComponent(selectedSymbol)}`
      )

      setResult(response.data)
    } catch (err) {
      setError(getApiErrorMessage(
        err,
        'Unable to generate prediction. Please try again.',
      ))
    } finally {
      setLoadingPrediction(false)
    }
  }

  const handleUploadPredict = async () => {
    if (!selectedFile) {
      setError('Choose a stock CSV file to continue.')
      return
    }

    setLoadingPrediction(true)
    setError('')
    setResult(null)

    try {
      const historicalChart = parseStockCsv(await selectedFile.text())
      const formData = new FormData()
      formData.append('file', selectedFile)

      const response = await api.post('/ml/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      setResult({
        ...response.data,
        symbol: selectedFile.name.replace(/\.csv$/i, ''),
        historical_chart: historicalChart,
      })
    } catch (err) {
      setError(getApiErrorMessage(
        err,
        err.message || 'Unable to process the uploaded file.',
      ))
    } finally {
      setLoadingPrediction(false)
    }
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    setResult(null)
    setError('')

    if (!file) {
      setSelectedFile(null)
      return
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setSelectedFile(null)
      setError('Please choose a CSV file.')
      event.target.value = ''
      return
    }

    if (file.size > 20 * 1024 * 1024) {
      setSelectedFile(null)
      setError('The CSV file must be 20 MB or smaller.')
      event.target.value = ''
      return
    }

    setSelectedFile(file)
  }

  const handleStockChange = (event) => {
    setSelectedSymbol(event.target.value)
    setResult(null)
    setError('')
  }

  const handleRetrain = () => (
    mode === 'upload' ? handleUploadPredict() : handlePredict()
  )

  const isOutdated = result?.data_status === 'outdated'

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-clip bg-[var(--bg-primary)] px-4 py-8 text-[var(--text-primary)] sm:px-6 sm:py-10 lg:px-10">
      <div className="mx-auto w-full min-w-0 max-w-7xl">

        {/* Page Heading */}

        <div className="mb-8">
          <p className="text-sm font-medium text-[var(--accent)]">
            Machine Learning
          </p>

          <h1 className="mt-2 text-3xl font-semibold">
            Stock Price Prediction
          </h1>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Analyze historical NSE stock data and predict the next
            trading day's closing price using Random Forest Regression.
          </p>
        </div>

        {/* Model Information */}

        <div className="grid gap-4 md:grid-cols-3">

          <InfoCard
            icon={<BrainCircuit size={24} />}
            title="ML Algorithm"
            value="Random Forest Regression"
          />

          <InfoCard
            icon={<Activity size={24} />}
            title="Number of Trees"
            value="150"
          />

          <InfoCard
            icon={<BarChart3 size={24} />}
            title="Model Evaluation"
            value="MAE and RMSE"
          />

        </div>

        {/* Stock Selection */}

        <div className="mt-8 min-w-0 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-4 sm:p-6">

          <div className="flex items-center gap-2">
            <Database size={21} className="text-[var(--accent)]" />

            <h2 className="text-lg font-semibold">
              Choose prediction data
            </h2>
          </div>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Use a built-in NSE dataset or upload your own historical stock CSV.
          </p>

          <div className="mt-5 inline-flex max-w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-1" role="tablist" aria-label="Prediction data source">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'dataset'}
              onClick={() => { setMode('dataset'); setResult(null); setError('') }}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition sm:px-4 ${
                mode === 'dataset' ? 'bg-[var(--surface-primary)] text-[var(--accent)] shadow-sm' : 'text-[var(--text-secondary)]'
              }`}
            >
              NSE datasets
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'upload'}
              onClick={() => { setMode('upload'); setResult(null); setError('') }}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition sm:px-4 ${
                mode === 'upload' ? 'bg-[var(--surface-primary)] text-[var(--accent)] shadow-sm' : 'text-[var(--text-secondary)]'
              }`}
            >
              Upload CSV
            </button>
          </div>

          {mode === 'dataset' ? (
            <div className="mt-5 grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div className="min-w-0">
                <label htmlFor="stock-selector" className="mb-2 block text-sm font-medium">
                  Available Stocks ({stocks.length})
                </label>
                <select
                  id="stock-selector"
                  value={selectedSymbol}
                  onChange={handleStockChange}
                  disabled={loadingStocks || stocks.length === 0}
                  className="w-full min-w-0 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] px-4 py-3 text-sm outline-none focus:border-[var(--accent)] disabled:opacity-50"
                >
                  {loadingStocks && <option value="">Loading stocks...</option>}
                  {stocks.map((stock) => (
                    <option key={stock.symbol} value={stock.symbol}>{stock.symbol}</option>
                  ))}
                </select>
                <p className="mt-3 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <CheckCircle2 size={15} className="shrink-0 text-[var(--accent)]" />
                  Historical datasets are loaded automatically from the backend.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePredict}
                disabled={loadingPrediction || loadingStocks || !selectedSymbol}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {loadingPrediction ? <LoaderCircle size={17} className="animate-spin" /> : <TrendingUp size={17} />}
                {loadingPrediction ? 'Training Model...' : 'Train Model & Predict'}
              </button>
            </div>
          ) : (
            <div className="mt-5 min-w-0 rounded-xl border border-dashed border-[var(--border-primary)] bg-[var(--bg-primary)] p-4 sm:p-6">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Choose stock CSV file"
              />
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <FileUp size={21} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">Upload historical prices</p>
                    <p className="mt-1 break-words text-sm text-[var(--text-secondary)]">
                      CSV up to 20 MB with Date, Open, High, Low, Close, and Volume columns.
                    </p>
                    {selectedFile && (
                      <p className="mt-2 truncate text-sm font-medium text-[var(--accent)]">
                        {selectedFile.name} · {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-primary)] px-4 py-3 text-sm font-medium transition hover:bg-[var(--surface-hover)]"
                  >
                    <Upload size={16} />
                    Choose CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleUploadPredict}
                    disabled={loadingPrediction || !selectedFile}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loadingPrediction ? <LoaderCircle size={17} className="animate-spin" /> : <TrendingUp size={17} />}
                    {loadingPrediction ? 'Training Model...' : 'Train & Predict'}
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Error Message */}

        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-600">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {/* Loading */}

        {loadingPrediction && (
          <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-10">
            <LoaderCircle
              size={36}
              className="animate-spin text-[var(--accent)]"
            />

            <p className="mt-4 font-medium">
              Training Random Forest Model
            </p>

            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Processing {mode === 'upload' ? selectedFile?.name || 'uploaded data' : `${selectedSymbol} historical data`}...
            </p>
          </div>
        )}

        {/* Prediction Results */}

        {result && !loadingPrediction && (
          <div className="mt-8">

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-[var(--text-secondary)]">
                  Prediction Results
                </p>

                <h2 className="mt-1 text-2xl font-semibold">
                  {result.symbol || selectedSymbol}
                </h2>
              </div>

              <button
                onClick={handleRetrain}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-primary)] px-4 py-2 text-sm transition hover:bg-[var(--bg-primary)]"
              >
                <RefreshCw size={16} />
                Retrain Model
              </button>
            </div>

            {/* Dataset Freshness Warning */}

            {isOutdated && (
              <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm">
                <AlertCircle
                  size={20}
                  className="shrink-0 text-amber-600"
                />

                <div>
                  <p className="font-semibold text-amber-700">
                    Historical dataset is outdated
                  </p>

                  <p className="mt-1 text-[var(--text-secondary)]">
                    The latest available record is{' '}
                    {result.dataset_latest_date || result.latest_date}.
                    This prediction is based on historical data and
                    should not be treated as a current market forecast.
                  </p>
                </div>
              </div>
            )}

            {/* Price Cards */}

            <div className="grid gap-4 md:grid-cols-3">

              <ResultCard
                title="Latest Closing Price"
                value={formatNumber(result.latest_close)}
                icon={<Activity size={20} />}
              />

              <ResultCard
                title="Predicted Next Closing Price"
                value={formatNumber(result.predicted_next_close)}
                icon={<TrendingUp size={20} />}
                highlight
              />

              <ResultCard
                title="Predicted Change"
                value={`${result.predicted_change_percent}%`}
                icon={<BarChart3 size={20} />}
              />

            </div>

            {/* Historical Chart */}

            {result.historical_chart?.length > 1 && (
              <div className="mt-6 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6">

                <div className="mb-5">
                  <h3 className="font-semibold">
                    Price history & next-session estimate
                  </h3>

                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Historical closing prices with the model's next-session estimate
                  </p>
                </div>

                <PriceChart
                  data={result.historical_chart}
                  predictedPrice={result.predicted_next_close}
                />

                <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>
                    {result.historical_chart[0].date}
                  </span>

                  <span>
                    {result.historical_chart[result.historical_chart.length - 1].date}
                  </span>
                </div>

              </div>
            )}

            {/* Model Performance */}

            <div className="mt-6 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6">

              <h3 className="font-semibold">
                Model Performance
              </h3>

              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

                <Metric label="MAE" value={formatNumber(result.mae)} />

                <Metric label="RMSE" value={formatNumber(result.rmse)} />

                <Metric
                  label="Training Records"
                  value={result.training_records}
                />

                <Metric
                  label="Testing Records"
                  value={result.testing_records}
                />

              </div>

              <div className="mt-6 grid gap-3 border-t border-[var(--border-primary)] pt-5 text-sm text-[var(--text-secondary)] sm:grid-cols-2">

                <div className="flex items-center gap-2">
                  <CalendarDays size={16} />
                  Latest data: {result.dataset_latest_date || result.latest_date}
                </div>

                <div>
                  Model: {result.model}
                </div>

                <div>
                  Training split: 80%
                </div>

                <div>
                  Testing split: 20%
                </div>

              </div>

            </div>

            {/* Disclaimer */}

            <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-[var(--text-secondary)]">
              <strong>Disclaimer:</strong>{' '}
              {result.disclaimer || 'Experimental ML prediction, not financial advice.'}
              Model predictions are estimates and do not guarantee future stock prices.
            </div>

          </div>
        )}

      </div>
    </div>
  )
}


// Information Card

function InfoCard({ icon, title, value }) {
  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5">
      <div className="mb-3 text-[var(--accent)]">
        {icon}
      </div>

      <p className="text-sm text-[var(--text-secondary)]">
        {title}
      </p>

      <h3 className="mt-1 font-semibold">
        {value}
      </h3>
    </div>
  )
}


// Prediction Result Card

function ResultCard({ title, value, icon, highlight }) {
  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5">

      <div className="flex items-center justify-between">
        <p className="text-sm text-[var(--text-secondary)]">
          {title}
        </p>

        {icon}
      </div>

      <h3
        className={`mt-4 text-2xl font-semibold ${
          highlight ? 'text-[var(--accent)]' : ''
        }`}
      >
        {value}
      </h3>

    </div>
  )
}


// Model Metric

function Metric({ label, value }) {
  return (
    <div>
      <p className="text-sm text-[var(--text-secondary)]">
        {label}
      </p>

      <p className="mt-2 text-xl font-semibold">
        {value ?? 'N/A'}
      </p>
    </div>
  )
}


// Format numeric values

function formatNumber(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return 'N/A'
  }

  return Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}


function PriceChart({ data, predictedPrice }) {
  const chartData = data.map((item) => ({
    date: item.date,
    close: Number(item.close),
    forecast: null,
  }))
  const lastPoint = chartData[chartData.length - 1]
  const forecastValue = Number(predictedPrice)

  if (lastPoint && Number.isFinite(forecastValue)) {
    lastPoint.forecast = lastPoint.close
    chartData.push({
      date: 'Next session',
      close: null,
      forecast: forecastValue,
    })
  }

  return (
    <div className="h-[280px] w-full min-w-0 sm:h-[340px]" role="img" aria-label="Stock closing price history and next-session prediction chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
          <defs>
            <linearGradient id="stockPriceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity={0.24} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border-secondary)" strokeDasharray="4 5" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(value) => String(value).slice(5)}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={(value) => formatCompact(value)}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={64}
            domain={['auto', 'auto']}
          />
          <Tooltip
            formatter={(value, name) => [
              formatNumber(value),
              name === 'forecast' ? 'Model estimate' : 'Closing price',
            ]}
            contentStyle={{
              borderRadius: 12,
              border: '1px solid var(--border-primary)',
              background: 'var(--surface-primary)',
              color: 'var(--text-primary)',
            }}
            labelStyle={{ color: 'var(--text-secondary)' }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
          <Area
            type="monotone"
            dataKey="close"
            name="Historical close"
            stroke="#10b981"
            strokeWidth={2.5}
            fill="url(#stockPriceFill)"
            activeDot={{ r: 4 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="forecast"
            name="Model estimate"
            stroke="#f59e0b"
            strokeWidth={2.5}
            strokeDasharray="6 5"
            dot={false}
            activeDot={{ r: 5 }}
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

function formatCompact(value) {
  return new Intl.NumberFormat('en-IN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value))
}

function parseStockCsv(text) {
  const rows = parseCsvRows(text.replace(/^\uFEFF/, ''))
  const headers = rows[0]?.map((value) => value.trim()) || []
  const requiredColumns = ['Date', 'Open', 'High', 'Low', 'Close', 'Volume']
  const missingColumns = requiredColumns.filter((column) => !headers.includes(column))

  if (missingColumns.length) {
    throw new Error(`Missing required columns: ${missingColumns.join(', ')}`)
  }

  const dateIndex = headers.indexOf('Date')
  const closeIndex = headers.indexOf('Close')
  const history = rows.slice(1)
    .map((row) => ({
      date: row[dateIndex]?.trim(),
      close: row[closeIndex]?.trim() ? Number(row[closeIndex].trim()) : Number.NaN,
    }))
    .filter((item) => item.date && Number.isFinite(Date.parse(item.date)) && Number.isFinite(item.close))

  if (history.length < 2) {
    throw new Error('The CSV must contain at least two valid Date and Close records.')
  }

  return history
    .sort((left, right) => Date.parse(left.date) - Date.parse(right.date))
    .slice(-90)
}

function parseCsvRows(text) {
  const rows = []
  let row = []
  let value = ''
  let inQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]

    if (character === '"') {
      if (inQuotes && text[index + 1] === '"') {
        value += '"'
        index += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (character === ',' && !inQuotes) {
      row.push(value)
      value = ''
    } else if ((character === '\n' || character === '\r') && !inQuotes) {
      if (character === '\r' && text[index + 1] === '\n') index += 1
      row.push(value)
      if (row.some((cell) => cell.trim())) rows.push(row)
      row = []
      value = ''
    } else {
      value += character
    }
  }

  if (inQuotes) {
    throw new Error('The CSV contains an unterminated quoted field.')
  }
  if (value.length || row.length) {
    row.push(value)
    if (row.some((cell) => cell.trim())) rows.push(row)
  }

  return rows
}

export default StockPrediction
