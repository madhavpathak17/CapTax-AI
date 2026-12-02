
from decimal import Decimal, ROUND_HALF_UP

from bson import ObjectId

from app.algorithms.fifo import calculate_fifo
from app.services.fx_service import convert_to_inr
from app.services.transaction_service import get_user_transactions


def _money(value):
    return Decimal(str(value)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )


def calculate_user_capital_gains(
    user_id: ObjectId,
    long_term_days: int = 365,
):
    """
    Calculate capital gains using the shared FIFO algorithm.

    Original transaction-currency values are preserved.
    Historical INR values use separate buy-date and sell-date FX rates.

    Unmatched SELL quantities are not included in realized gains.
    """

    transactions = get_user_transactions(user_id)

    fifo_result = calculate_fifo(
        transactions=transactions,
        long_term_days=long_term_days,
    )

    matches = fifo_result["matches"]

    detailed_matches = []

    total_gain_inr = Decimal("0")
    total_loss_inr = Decimal("0")

    short_term_gain_inr = Decimal("0")
    short_term_loss_inr = Decimal("0")

    long_term_gain_inr = Decimal("0")
    long_term_loss_inr = Decimal("0")

    total_cost_basis_inr = Decimal("0")
    total_sale_value_inr = Decimal("0")

    for match in matches:

        # Unmatched sales do not have a valid purchase cost basis.
        # They must not be counted as realized capital gains.
        if match.get("classification") == "UNMATCHED":
            continue

        quantity = Decimal(str(match["quantity"]))
        buy_price = Decimal(str(match["buy_price"]))
        sell_price = Decimal(str(match["sell_price"]))

        buy_currency = str(
            match.get("buy_currency") or match["currency"]
        ).upper()

        sell_currency = str(
            match.get("sell_currency") or match["currency"]
        ).upper()

        buy_amount = _money(quantity * buy_price)
        sell_amount = _money(quantity * sell_price)

        # Convert purchase cost using the historical purchase-date rate.
        buy_fx = convert_to_inr(
            amount=float(buy_amount),
            currency=buy_currency,
            transaction_date=match["buy_date"],
        )

        # Convert sale proceeds using the historical sale-date rate.
        sell_fx = convert_to_inr(
            amount=float(sell_amount),
            currency=sell_currency,
            transaction_date=match["sell_date"],
        )

        cost_basis_inr = _money(buy_fx["inr_amount"])
        sale_value_inr = _money(sell_fx["inr_amount"])

        gain_loss_inr = _money(
            sale_value_inr - cost_basis_inr
        )

        total_cost_basis_inr += cost_basis_inr
        total_sale_value_inr += sale_value_inr

        if gain_loss_inr >= 0:
            total_gain_inr += gain_loss_inr

            if match["classification"] == "LONG_TERM":
                long_term_gain_inr += gain_loss_inr
            else:
                short_term_gain_inr += gain_loss_inr

        else:
            loss_amount = abs(gain_loss_inr)
            total_loss_inr += loss_amount

            if match["classification"] == "LONG_TERM":
                long_term_loss_inr += loss_amount
            else:
                short_term_loss_inr += loss_amount

        detailed_matches.append({
            # Original FIFO transaction information
            "symbol": match["symbol"],
            "buy_date": match["buy_date"],
            "sell_date": match["sell_date"],
            "quantity": float(quantity),

            "buy_price": float(buy_price),
            "sell_price": float(sell_price),

            "currency": sell_currency,
            "buy_currency": buy_currency,
            "sell_currency": sell_currency,

            "cost_basis": float(buy_amount),
            "sale_value": float(sell_amount),
            "gain_loss": float(
                _money(sell_amount - buy_amount)
            ),

            # Historical FX information
            "buy_fx_rate": float(buy_fx["rate"]),
            "buy_fx_date": buy_fx["rate_date"],
            "buy_fx_source": buy_fx["source"],

            "sell_fx_rate": float(sell_fx["rate"]),
            "sell_fx_date": sell_fx["rate_date"],
            "sell_fx_source": sell_fx["source"],

            # Historical INR tax calculation
            "cost_basis_inr": float(cost_basis_inr),
            "sale_value_inr": float(sale_value_inr),
            "gain_loss_inr": float(gain_loss_inr),

            # FIFO classification
            "holding_days": match["holding_days"],
            "classification": match["classification"],

            "buy_transaction_id": match.get(
                "buy_transaction_id"
            ),
            "sell_transaction_id": match.get(
                "sell_transaction_id"
            ),
        })

    net_gain_loss_inr = _money(
        total_gain_inr - total_loss_inr
    )

    return {
        # Historical INR summary
        "total_cost_basis_inr": float(
            _money(total_cost_basis_inr)
        ),
        "total_sale_value_inr": float(
            _money(total_sale_value_inr)
        ),
        "total_gain_inr": float(
            _money(total_gain_inr)
        ),
        "total_loss_inr": float(
            _money(total_loss_inr)
        ),
        "net_gain_loss_inr": float(net_gain_loss_inr),

        "short_term_gain_inr": float(
            _money(short_term_gain_inr)
        ),
        "short_term_loss_inr": float(
            _money(short_term_loss_inr)
        ),
        "long_term_gain_inr": float(
            _money(long_term_gain_inr)
        ),
        "long_term_loss_inr": float(
            _money(long_term_loss_inr)
        ),

        # Existing response fields retained for compatibility.
        # These are original-currency match values, not INR totals.
        "total_gain": float(
            _money(
                sum(
                    Decimal(str(match["gain_loss"]))
                    for match in matches
                    if match.get("classification") != "UNMATCHED"
                    and Decimal(str(match["gain_loss"])) >= 0
                )
            )
        ),
        "total_loss": float(
            _money(
                sum(
                    abs(Decimal(str(match["gain_loss"])))
                    for match in matches
                    if match.get("classification") != "UNMATCHED"
                    and Decimal(str(match["gain_loss"])) < 0
                )
            )
        ),
        "net_gain_loss": float(
            _money(
                sum(
                    Decimal(str(match["gain_loss"]))
                    for match in matches
                    if match.get("classification") != "UNMATCHED"
                )
            )
        ),

        "short_term_gain": float(_money(
            sum(
                Decimal(str(match["gain_loss"]))
                for match in matches
                if match.get("classification") == "SHORT_TERM"
                and Decimal(str(match["gain_loss"])) >= 0
            )
        )),
        "short_term_loss": float(_money(
            sum(
                abs(Decimal(str(match["gain_loss"])))
                for match in matches
                if match.get("classification") == "SHORT_TERM"
                and Decimal(str(match["gain_loss"])) < 0
            )
        )),
        "long_term_gain": float(_money(
            sum(
                Decimal(str(match["gain_loss"]))
                for match in matches
                if match.get("classification") == "LONG_TERM"
                and Decimal(str(match["gain_loss"])) >= 0
            )
        )),
        "long_term_loss": float(_money(
            sum(
                abs(Decimal(str(match["gain_loss"])))
                for match in matches
                if match.get("classification") == "LONG_TERM"
                and Decimal(str(match["gain_loss"])) < 0
            )
        )),

        "matched_transactions": len(detailed_matches),
        "matches": detailed_matches,

        "remaining_holdings": fifo_result[
            "remaining_holdings"
        ],
    }
