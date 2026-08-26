"""Paths and constants shared across the backend."""
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent
BACKEND_DIR = APP_DIR.parent
DATA_DIR = BACKEND_DIR / "data"

PUBLICATIONS_CSV = DATA_DIR / "coventry_publications_complete.csv"
NEWS_CSV = DATA_DIR / "news_titles_raw.csv"
WHOOSH_INDEX_DIR = DATA_DIR / "whoosh_index"

# Task 1 crawler — same target/behaviour as Task1_Crawler_and_Search.ipynb
BASE_URL = "https://pureportal.coventry.ac.uk"
ORG_URL = "/en/organisations/centre-for-healthcare-and-community-transformation"
SEED_URL = f"{BASE_URL}{ORG_URL}"
CRAWLER_DELAY_SECONDS = 1.5
CRAWLER_TIMEOUT_SECONDS = 20
CRAWLER_MAX_RECORDS = 500
CRAWLER_IMPERSONATE = "chrome120"

# Task 2 clustering — same categories/model as Task2_Kmeans.ipynb
CATEGORIES = ["Economics", "Entertainment", "Politics"]
EMBEDDING_MODEL_NAME = "all-mpnet-base-v2"
N_CLUSTERS = 6  # deliberately over-clustered — see app/clustering/model.py
RANDOM_SEED = 42

CORS_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
