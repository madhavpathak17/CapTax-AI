
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class CapitalGainMatch(BaseModel):
    symbol: str

    buy_date: Optional[datetime] = None
    sell_date: Optional[datetime] = None

    quantity: float

    buy_price: float
    sell_price: float

    # Original transaction currencies
    currency: str
    buy_currency: Optional[str] = None
    sell_currency: Optional[str] = None

    # Original transaction-currency amounts
    cost_basis: float
    sale_value: float
    gain_loss: float

    # Historical FX details
    buy_fx_rate: float
    buy_fx_date: str
    buy_fx_source: str

    sell_fx_rate: float
    sell_fx_date: str
    sell_fx_source: str

    # Historical INR tax calculations
    cost_basis_inr: float
    sale_value_inr: float
    gain_loss_inr: float

    holding_days: int
    classification: str

    buy_transaction_id: Optional[str] = None
    sell_transaction_id: Optional[str] = None


class RemainingHolding(BaseModel):
    symbol: str

    buy_date: datetime

    quantity: float
    buy_price: float

    currency: str
    broker: str

    cost_basis: float

    transaction_id: str


class CapitalGainsResponse(BaseModel):
    # Original currency totals (compatibility fields)
    total_gain: float
    total_loss: float
    net_gain_loss: float

    short_term_gain: float
    short_term_loss: float

    long_term_gain: float
    long_term_loss: float

    # Historical INR totals
    total_cost_basis_inr: float
    total_sale_value_inr: float

    total_gain_inr: float
    total_loss_inr: float
    net_gain_loss_inr: float

    short_term_gain_inr: float
    short_term_loss_inr: float

    long_term_gain_inr: float
    long_term_loss_inr: float

    matched_transactions: int

    matches: list[CapitalGainMatch]
    remaining_holdings: list[RemainingHolding]
    