import os

from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import PyMongoError

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL")
DATABASE_NAME = os.getenv("DATABASE_NAME", "captax_ai")

client = None
database = None


def connect_to_database():
    global client, database

    if not MONGODB_URL:
        raise ValueError("MONGODB_URL is not set in .env")

    new_client = MongoClient(
        MONGODB_URL,
        serverSelectionTimeoutMS=5000
    )

    try:
        new_client.admin.command("ping")
    except Exception:
        new_client.close()
        raise

    if client is not None:
        client.close()

    client = new_client
    database = new_client[DATABASE_NAME]


def close_database_connection():
    global client, database

    if client is not None:
        client.close()

    client = None
    database = None


def get_database():
    return database


def check_database_connection():
    try:
        if client is None:
            return False

        client.admin.command("ping")
        return True

    except PyMongoError:
        return False