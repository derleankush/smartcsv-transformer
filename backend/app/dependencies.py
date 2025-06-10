from fastapi import HTTPException, status
from . import db_utils # Our new db_utils

def get_db_cursor_context():
    connection = None
    cursor = None
    try:
        connection = db_utils.get_db_connection()
        if connection is None: # Should not happen if DB is initialized
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Database connection failed.")
        cursor = connection.cursor()
        yield cursor
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.commit() # Commit any changes made during the request
            connection.close()