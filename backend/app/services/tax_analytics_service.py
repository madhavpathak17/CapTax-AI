
from decimal import Decimal, ROUND_HALF_UP

from app.database.connection import get_database
from app.services.capital_gains_service import (
    calculate_user_capital_gains,
)


def _money(value):
    return Decimal(str(value)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )


def calculate_tax_analytics(user_id):
    """
    Calculate tax analytics using the shared Capital Gains service.

    This ensures that Dashboard, Capital Gains and Tax Analytics
    use the same FIFO matching and historical INR calculations.
    """

    # Shared FIFO + historical FX calculation
    capital_gains = calculate_user_capital_gains(user_id)

    # Map shared capital-gains matches to the Tax Analytics response.
    detailed_matches = []

    for match in capital_gains["matches"]:
        detailed_matches.append(
            {
                "symbol": match["symbol"],
                "buy_date": (
                    match["buy_date"].date().isoformat()
                    if hasattr(match["buy_date"], "date")
                    else str(match["buy_date"])[:10]
                ),
                "sell_date": (
                    match["sell_date"].date().isoformat()
                    if hasattr(match["sell_date"], "date")
                    else str(match["sell_date"])[:10]
                ),
                "quantity": match["quantity"],

                "currency": match["currency"],
                "buy_currency": match["buy_currency"],
                "sell_currency": match["sell_currency"],

                "buy_price": match["buy_price"],
                "sell_price": match["sell_price"],

                "buy_amount": match["cost_basis"],
                "sell_amount": match["sale_value"],

                "buy_fx_rate": match["buy_fx_rate"],
                "buy_fx_date": match["buy_fx_date"],
                "buy_fx_source": match["buy_fx_source"],

                "sell_fx_rate": match["sell_fx_rate"],
                "sell_fx_date": match["sell_fx_date"],
                "sell_fx_source": match["sell_fx_source"],

                "cost_basis_inr": match["cost_basis_inr"],
                "sale_value_inr": match["sale_value_inr"],
                "gain_loss_inr": match["gain_loss_inr"],

                "holding_days": match["holding_days"],
                "classification": match["classification"],
            }
        )

    # Preserve existing foreign-dividend and foreign-tax aggregation.
    database = get_database()

    foreign_asset_summary = list(
        database["foreign_assets"].aggregate(
            [
                {"$match": {"user_id": user_id}},
                {
                    "$group": {
                        "_id": {
                            "$toUpper": {
                                "$ifNull": ["$currency", "USD"]
                            }
                        },
                        "dividend_income": {
                            "$sum": {
                                "$ifNull": ["$dividend_income", 0]
                            }
                        },
                        "foreign_tax_paid": {
                            "$sum": {
                                "$ifNull": ["$foreign_tax_paid", 0]
                            }
                        },
                    }
                },
                {"$sort": {"_id": 1}},
            ]
        )
    )

    foreign_currency_totals = [
        {
            "currency": item["_id"],
            "dividend_income": float(
                _money(item.get("dividend_income", 0))
            ),
            "foreign_tax_paid": float(
                _money(item.get("foreign_tax_paid", 0))
            ),
        }
        for item in foreign_asset_summary
    ]

    # Legacy fields are meaningful only when exactly one currency exists.
    single_currency = (
        foreign_currency_totals[0]
        if len(foreign_currency_totals) == 1
        else None
    )

    dividend_income = (
        Decimal(str(single_currency["dividend_income"]))
        if single_currency
        else Decimal("0")
    )

    foreign_tax_paid = (
        Decimal(str(single_currency["foreign_tax_paid"]))
        if single_currency
        else Decimal("0")
    )

    total_gains_inr = _money(
        capital_gains["total_gain_inr"]
    )

    total_losses_inr = _money(
        capital_gains["total_loss_inr"]
    )

    net_gain_loss_inr = _money(
        total_gains_inr - total_losses_inr
    )

    return {
        "total_cost_basis_inr": float(
            _money(capital_gains["total_cost_basis_inr"])
        ),
        "total_sale_value_inr": float(
            _money(capital_gains["total_sale_value_inr"])
        ),

        "net_gain_loss_inr": float(net_gain_loss_inr),

        "total_gains_inr": float(total_gains_inr),
        "total_losses_inr": float(total_losses_inr),

        "short_term_gain_inr": float(
            _money(capital_gains["short_term_gain_inr"])
        ),
        "short_term_loss_inr": float(
            _money(capital_gains["short_term_loss_inr"])
        ),

        "long_term_gain_inr": float(
            _money(capital_gains["long_term_gain_inr"])
        ),
        "long_term_loss_inr": float(
            _money(capital_gains["long_term_loss_inr"])
        ),

        "foreign_dividend_income": float(dividend_income),
        "foreign_tax_paid": float(foreign_tax_paid),
        "foreign_currency_totals": foreign_currency_totals,

        "matched_transactions": len(detailed_matches),
        "matches": detailed_matches,

        "notes": [
            "Capital gains are converted to INR using historical FX rates for the respective buy and sell dates.",
            "FIFO matching is performed using the shared Capital Gains service.",
            "Inventory is maintained separately for each symbol and transaction currency.",
            "Unmatched sell quantities are excluded from realized capital gains.",
            "Holding-period classification currently uses a 365-day academic threshold.",
            "This module provides tax-analysis assistance and does not constitute professional tax, legal, or financial advice.",
        ],
    }
