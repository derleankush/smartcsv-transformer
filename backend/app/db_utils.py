import mysql.connector
from mysql.connector import errorcode
from fastapi import HTTPException
from . import db_config # Import our new config

def get_db_connection(database_name: str | None = db_config.DB_NAME):
    """Gets a database connection. Connects to a specific DB if name provided."""
    try:
        connection_params = {
            "host": db_config.DB_HOST,
            "user": db_config.DB_USER,
            "password": db_config.DB_PASSWORD,
        }
        if database_name:
            connection_params["database"] = database_name
        
        connection = mysql.connector.connect(**connection_params)
        return connection
    except mysql.connector.Error as err:
        # Avoid raising HTTPException during initialization if DB doesn't exist yet
        if err.errno == errorcode.ER_BAD_DB_ERROR and database_name == db_config.DB_NAME:
            print(f"Database '{db_config.DB_NAME}' probably doesn't exist yet. Attempting creation.")
            return None # Signal that DB might not exist
        
        print(f"Database connection error: {err}")
        # Only raise HTTPException if it's not a 'bad db' error during initial setup attempts
        # For general use (e.g., in request cycle), this exception is fine.
        if not (err.errno == errorcode.ER_BAD_DB_ERROR and database_name == db_config.DB_NAME):
             raise HTTPException(
                status_code=500,
                detail=f"Database connection error: {err}"
            )
        return None


def initialize_database():
    print("<<--- Checking Database and Tables --->>")
    conn = None
    cursor = None
    try:
        # First, try to connect without specifying a database to create it if it doesn't exist
        conn_no_db = get_db_connection(database_name=None)
        if conn_no_db is None and not db_config.DB_HOST : # Should not happen with check in db_config
            print("CRITICAL: DB host not configured.")
            return False

        cursor_no_db = conn_no_db.cursor()
        cursor_no_db.execute(f"CREATE DATABASE IF NOT EXISTS `{db_config.DB_NAME}` DEFAULT CHARACTER SET 'utf8mb4'")
        print(f"Database '{db_config.DB_NAME}' ensured.")
        cursor_no_db.close()
        conn_no_db.close()

        # Now connect to the specific database
        conn = get_db_connection(database_name=db_config.DB_NAME)
        if conn is None: # Should connect now if DB was created or already existed
            print(f"Failed to connect to database '{db_config.DB_NAME}' after ensuring its existence.")
            return False
            
        cursor = conn.cursor()
        
        print(f"Creating table 'users' if it does not exist in '{db_config.DB_NAME}'...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) NOT NULL UNIQUE,
                hashed_password VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        """)
        print("'users' table checked/created.")

        # You can add other table creations here, like 'uploaded_files' from your example
        # cursor.execute("""
        #     CREATE TABLE IF NOT EXISTS uploaded_files (
        #         id INT AUTO_INCREMENT PRIMARY KEY,
        #         user_id INT NOT NULL,
        #         filename VARCHAR(255) NOT NULL,
        #         file_size INT NOT NULL,
        #         uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        #         FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        #     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        # """)
        # print("'uploaded_files' table checked/created.")
        
        conn.commit()
        print("Database and tables initialized/verified successfully.")
        return True
    except mysql.connector.Error as err:
        print(f"Database initialization error: {err}")
        # Do not raise HTTPException here as it's for startup
        return False
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()