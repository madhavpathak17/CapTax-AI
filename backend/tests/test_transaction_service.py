import unittest
from types import SimpleNamespace
from unittest.mock import patch

import pandas as pd

from app.services.transaction_service import save_transactions


class FakeTransactions:
    def __init__(self):
        self.inserted = []

    def insert_many(self, documents):
        self.inserted = documents
        return SimpleNamespace(inserted_ids=list(range(len(documents))))


class FakeDatabase:
    def __init__(self, collection):
        self.collection = collection

    def __getitem__(self, name):
        if name != "transactions":
            raise KeyError(name)
        return self.collection


class TransactionValidationTests(unittest.TestCase):
    def test_non_finite_quantities_are_skipped_before_database_insert(self):
        collection = FakeTransactions()
        dataframe = pd.DataFrame([
            {
                "date": "2025-01-01",
                "symbol": "TEST",
                "asset_type": "EQUITY",
                "transaction_type": "BUY",
                "quantity": 2,
                "price": 10,
                "currency": "INR",
                "broker": "sample",
            },
            {
                "date": "2025-01-02",
                "symbol": "TEST",
                "asset_type": "EQUITY",
                "transaction_type": "BUY",
                "quantity": float("nan"),
                "price": 10,
                "currency": "INR",
                "broker": "sample",
            },
        ])

        with patch(
            "app.services.transaction_service.get_database",
            return_value=FakeDatabase(collection),
        ):
            inserted, skipped = save_transactions(dataframe, "user-1")

        self.assertEqual(inserted, 1)
        self.assertEqual(skipped, 1)
        self.assertEqual(collection.inserted[0]["quantity"], 2)


if __name__ == "__main__":
    unittest.main()
