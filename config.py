# config.py
import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    # --- Konfigurasi MySQL (gunakan env vars atau default) ---
    MYSQL_HOST = os.getenv('MYSQL_HOST', 'localhost')
    MYSQL_USER = os.getenv('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.getenv('MYSQL_PASSWORD', '')
    MYSQL_DB = os.getenv('MYSQL_DB', 'mountgear')  # default ke 'mountgear'

    # --- SQLAlchemy ---
    # Format: mysql+pymysql://user:password@host/dbname
    SQLALCHEMY_DATABASE_URI = os.getenv(
        'DATABASE_URL',
        f"mysql+pymysql://{MYSQL_USER}:{MYSQL_PASSWORD}@{MYSQL_HOST}/{MYSQL_DB}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # --- Konfigurasi Flask ---
    SECRET_KEY = os.getenv('SECRET_KEY', 'kunci_super_rahasia_dan_panjang')


