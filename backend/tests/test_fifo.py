import unittest
from datetime import datetime

from app.algorithms.fifo import calculate_fifo


def transaction(transaction_id, date, transaction_type, quantity, price):
    return {
        "id": transaction_id,
        "date": datetime.fromisoformat(date),
        "symbol": "TEST",
        "transaction_type": transaction_type,
        "quantity": quantity,
        "price": price,
        "currency": "INR",
        "broker": "sample",
    }


class FifoTests(unittest.TestCase):
    def test_matches_oldest_lots_first_and_preserves_partial_lot(self):
        result = calculate_fifo([
            transaction("newer-buy", "2025-01-02", "BUY", 4, 10),
            transaction("older-buy", "2025-01-01", "BUY", 3, 12),
            transaction("sell", "2025-01-03", "SELL", 5, 20),
        ])

        self.assertEqual(
            [match["buy_transaction_id"] for match in result["matches"]],
            ["older-buy", "newer-buy"],
        )
        self.assertEqual(
            [match["quantity"] for match in result["matches"]],
            [3, 2],
        )
        self.assertEqual(
            [match["gain_loss"] for match in result["matches"]],
            [24, 20],
        )
        self.assertEqual(result["remaining_holdings"][0]["quantity"], 2)
        self.assertEqual(result["remaining_holdings"][0]["cost_basis"], 20)

    def test_unmatched_sale_quantity_is_not_reported_as_realized_gain(self):
        result = calculate_fifo([
            transaction("buy", "2025-01-01", "BUY", 2, 10),
            transaction("sell", "2025-01-02", "SELL", 3, 20),
        ])

        self.assertEqual(
            [match["classification"] for match in result["matches"]],
            ["SHORT_TERM", "UNMATCHED"],
        )
        self.assertEqual(result["matches"][-1]["quantity"], 1)
        self.assertEqual(result["matches"][-1]["gain_loss"], 0)
        self.assertEqual(result["remaining_holdings"], [])

    def test_does_not_match_lots_across_different_currencies(self):
        buy = transaction("buy-usd", "2025-01-01", "BUY", 1, 10)
        sell = transaction("sell-inr", "2025-01-02", "SELL", 1, 20)
        sell["currency"] = "INR"
        buy["currency"] = "USD"

        result = calculate_fifo([buy, sell])

        self.assertEqual(result["matches"][0]["classification"], "UNMATCHED")
        self.assertEqual(result["remaining_holdings"][0]["quantity"], 1)


if __name__ == "__main__":
    unittest.main()
