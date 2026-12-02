
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from functools import lru_cache
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
import json

FRANKFURTER_API = "https://api.frankfurter.dev/v2"

SUPPORTED_CURRENCIES = {
    "INR", "USD", "EUR", "GBP", "JPY",
    "AUD", "CAD", "CHF", "SGD"
}


def _normalize_date(value):
    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        return date.fromisoformat(value[:10])

    raise ValueError("Invalid date. Use YYYY-MM-DD.")


def _request_json(url):
    request = Request(
        url,
        headers={
            "User-Agent": "CapTax-AI/1.0",
            "Accept": "application/json"
        }
    )

    try:
        with urlopen(request, timeout=15) as response:
            return json.loads(response.read().decode("utf-8"))

    except HTTPError as exc:
        if exc.code in (404, 422):
            return None
        raise RuntimeError(
            f"Exchange-rate provider returned HTTP {exc.code}."
        ) from exc

    except (URLError, TimeoutError, OSError) as exc:
        raise RuntimeError(
            "Unable to connect to the exchange-rate provider."
        ) from exc

    except json.JSONDecodeError as exc:
        raise RuntimeError(
            "Exchange-rate provider returned invalid data."
        ) from exc


@lru_cache(maxsize=1024)
def get_historical_rate(base_currency, quote_currency, target_date):
    base = str(base_currency).upper().strip()
    quote = str(quote_currency).upper().strip()

    if base not in SUPPORTED_CURRENCIES:
        raise ValueError(f"Unsupported currency: {base}")

    if quote not in SUPPORTED_CURRENCIES:
        raise ValueError(f"Unsupported currency: {quote}")

    requested_date = _normalize_date(target_date)

    if requested_date > date.today():
        raise ValueError("Future exchange-rate dates are not supported.")

    if base == quote:
        return {
            "base": base,
            "quote": quote,
            "rate": 1.0,
            "date": requested_date.isoformat(),
            "source": "Same currency"
        }

    last_error = None

    # Try the requested date and the previous 7 calendar days.
    # This handles weekends and provider holidays.
    for days_back in range(8):
        lookup_date = requested_date - timedelta(days=days_back)

        url = (
            f"{FRANKFURTER_API}/rate/"
            f"{base}/{quote}?date={lookup_date.isoformat()}"
        )

        try:
            data = _request_json(url)

            if not data:
                continue

            raw_rate = data.get("rate")

            if raw_rate is None:
                continue

            rate = Decimal(str(raw_rate))

            if not rate.is_finite() or rate <= 0:
                continue

            actual_date = data.get("date", lookup_date.isoformat())

            return {
                "base": base,
                "quote": quote,
                "rate": float(rate),
                "date": str(actual_date),
                "source": "Frankfurter"
            }

        except RuntimeError as exc:
            last_error = exc
            break

        except (InvalidOperation, TypeError, ValueError):
            continue

    if last_error:
        raise last_error

    raise ValueError(
        f"No exchange rate found for {base}/{quote} "
        f"on or before {requested_date.isoformat()}."
    )


def convert_to_inr(amount, currency, transaction_date=None, *, target_date=None):
    if transaction_date is None:
        transaction_date = target_date
    elif target_date is not None:
        raise ValueError("Pass either transaction_date or target_date, not both.")

    currency = str(currency).upper().strip()

    try:
        amount_decimal = Decimal(str(amount))
    except (InvalidOperation, TypeError, ValueError) as exc:
        raise ValueError("Invalid amount.") from exc

    if not amount_decimal.is_finite():
        raise ValueError("Amount must be a valid finite number.")

    if currency == "INR":
        return {
            "original_amount": float(amount_decimal),
            "original_currency": "INR",
            "converted_amount": float(
                amount_decimal.quantize(Decimal("0.01"))
            ),
            "inr_amount": float(
                amount_decimal.quantize(Decimal("0.01"))
            ),
            "currency": "INR",
            "exchange_rate": 1.0,
            "rate": 1.0,
            "rate_date": _normalize_date(transaction_date).isoformat(),
            "source": "Same currency"
        }

    rate_data = get_historical_rate(
        currency,
        "INR",
        _normalize_date(transaction_date).isoformat()
    )

    rate = Decimal(str(rate_data["rate"]))
    converted = (amount_decimal * rate).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )

    return {
        "original_amount": float(amount_decimal),
        "original_currency": currency,
        "converted_amount": float(converted),
        "inr_amount": float(converted),
        "currency": "INR",
        "exchange_rate": float(rate),
        "rate": float(rate),
        "rate_date": rate_data["date"],
        "source": rate_data["source"]
    }
