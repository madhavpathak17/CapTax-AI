
from pydantic import BaseModel, Field
from typing import List


class DashboardForeignCurrencyTotal(BaseModel):
    currency: str
    current_value: float
    peak_value: float
    dividend_income: float
    foreign_tax_paid: float


class DashboardSummary(BaseModel):
    total_transactions: int

    buy_transactions: int
    sell_transactions: int

    net_gain_loss: float

    total_gain: float
    total_loss: float

    short_term_gain: float
    long_term_gain: float

    foreign_asset_count: int

    foreign_current_value: float
    foreign_peak_value: float

    foreign_dividend_income: float
    foreign_tax_paid: float

    # Foreign asset values grouped by their original currency
    foreign_currency_totals: List[DashboardForeignCurrencyTotal] = Field(
        default_factory=list
    )

    remaining_holdings: int
