import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from app.services.auth_service import create_access_token, update_user_profile


class FakeUsersCollection:
    def __init__(self):
        self.documents = [
            {
                "_id": "user-1",
                "name": "Old Name",
                "username": "old_name",
                "mobile": "1234567890",
                "email": "one@example.com",
            },
            {
                "_id": "user-2",
                "name": "Other User",
                "username": "taken_name",
                "mobile": "0987654321",
                "email": "two@example.com",
            },
        ]

    def create_index(self, *args, **kwargs):
        return None

    def find_one(self, query):
        if "username" in query:
            excluded_id = query["_id"]["$ne"]
            return next(
                (
                    doc for doc in self.documents
                    if doc["username"] == query["username"]
                    and doc["_id"] != excluded_id
                ),
                None,
            )

        return next(
            (doc for doc in self.documents if doc["_id"] == query["_id"]),
            None,
        )

    def update_one(self, query, update):
        document = self.find_one(query)
        if not document:
            return SimpleNamespace(matched_count=0)

        document.update(update["$set"])
        return SimpleNamespace(matched_count=1)


class FakeDatabase:
    def __init__(self, users):
        self.users = users

    def __getitem__(self, name):
        if name != "users":
            raise KeyError(name)
        return self.users


class UpdateUserProfileTests(unittest.TestCase):
    def setUp(self):
        self.users = FakeUsersCollection()
        self.database = FakeDatabase(self.users)

    def test_updates_profile_and_normalizes_username(self):
        with patch(
            "app.services.auth_service.get_database",
            return_value=self.database,
        ):
            result = update_user_profile(
                "user-1",
                " Updated Name ",
                "New_Name",
                "1112223333",
            )

        self.assertEqual(result["name"], "Updated Name")
        self.assertEqual(result["username"], "new_name")
        self.assertEqual(result["mobile"], "1112223333")
        self.assertEqual(result["email"], "one@example.com")

    def test_rejects_an_existing_username(self):
        with patch(
            "app.services.auth_service.get_database",
            return_value=self.database,
        ):
            result = update_user_profile(
                "user-1",
                "Updated Name",
                "taken_name",
                "1112223333",
            )

        self.assertEqual(result, {"duplicate_username": True})


class AccessTokenTests(unittest.TestCase):
    def test_refuses_missing_or_weak_jwt_secrets(self):
        for secret in ("", "too-short"):
            with self.subTest(secret_length=len(secret)):
                with patch.dict(os.environ, {"JWT_SECRET_KEY": secret}):
                    with self.assertRaises(RuntimeError):
                        create_access_token("user-1")


if __name__ == "__main__":
    unittest.main()
