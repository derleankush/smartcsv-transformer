import os
from dotenv import load_dotenv

load_dotenv()

DB_HOST = os.getenv("DATABASE_HOST")
DB_USER = os.getenv("DATABASE_USER")
DB_PASSWORD = os.getenv("DATABASE_PASSWORD")
DB_NAME = os.getenv("DATABASE_NAME")


if not all([DB_HOST, DB_USER, DB_PASSWORD, DB_NAME]):
    raise ValueError("One or more database environment variables are not set. Please check your .env file.")