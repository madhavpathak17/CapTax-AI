import unittest
from unittest.mock import patch

from app.services.capital_gains_service import calculate_user_capital_gains
from app.services.fx_service import convert_to_inr


class ConvertToINRTests(unittest.TestCase):
    def test_accepts_transaction_date_and_returns_legacy_conversion_fields(self):
        rate_data = {
            "rate": 83.5,
            "date": "2025-01-02",
            "source": "test",
        }

        with patch(
            "app.services.fx_service.get_historical_rate",
            return_value=rate_data,
        ):
            result = convert_to_inr(
                10,
                "USD",
                transaction_date="2025-01-02",
            )

        self.assertEqual(result["inr_amount"], 835.0)
        self.assertEqual(result["rate"], 83.5)
        self.assertEqual(result["rate_date"], "2025-01-02")

    def test_inr_conversion_uses_same_currency_rate(self):
        result = convert_to_inr(
            42,
            "INR",
            transaction_date="2025-01-02",
        )

        self.assertEqual(result["inr_amount"], 42.0)
        self.assertEqual(result["rate"], 1.0)
        self.assertEqual(result["source"], "Same currency")

    def test_preserves_target_date_keyword_compatibility(self):
        result = convert_to_inr(
            42,
            "INR",
            target_date="2025-01-02",
        )

        self.assertEqual(result["rate_date"], "2025-01-02")

    def test_capital_gains_uses_historical_fx_contract(self):
        match = {
            "symbol": "TEST",
            "buy_date": "2025-01-01",
            "sell_date": "2025-01-02",
            "quantity": 2,
            "buy_price": 10,
            "sell_price": 15,
            "gain_loss": 10,
            "currency": "INR",
            "buy_currency": "INR",
            "sell_currency": "INR",
            "holding_days": 1,
            "classification": "SHORT_TERM",
        }

        with (
            patch(
                "app.services.capital_gains_service.get_user_transactions",
                return_value=[],
            ),
            patch(
                "app.services.capital_gains_service.calculate_fifo",
                return_value={
                    "matches": [match],
                    "remaining_holdings": [],
                },
            ),
        ):
            result = calculate_user_capital_gains("user-1")

        self.assertEqual(result["net_gain_loss_inr"], 10.0)
        self.assertEqual(result["matches"][0]["buy_fx_rate"], 1.0)
        self.assertEqual(result["matches"][0]["sell_fx_rate"], 1.0)


if __name__ == "__main__":
    unittest.main()
