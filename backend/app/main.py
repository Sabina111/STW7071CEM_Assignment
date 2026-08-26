"""FastAPI app exposing Task 1 (crawler + Whoosh search) and Task 2
(BERTopic clustering + cosine similarity) as HTTP APIs for the
coventry-bioscholar frontend. Both models are loaded once at startup and
kept in memory — see app/search/index.py and app/clustering/model.py."""
import logging

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS
from app.models import (
    AuthorProfile,
    ClassifyRequest,
    ClusterPrediction,
    ClusteringSummary,
    Publication,
    SearchResponse,
)
from app.search.index import get_engine, rebuild_from_live_crawl
from app.clustering.model import get_model

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("api")

app = FastAPI(
    title="Coventry BioScholar API",
    description="Real search (Whoosh/BM25F) and document clustering (BERTopic + cosine similarity), "
    "ported from Task1_Crawler_and_Search.ipynb and Task2_Kmeans.ipynb.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def load_models_at_startup():
    # Eager-load both models so the first real request isn't the slow one —
    # this is where you'll see crawl-cache loading, index building, SBERT
    # model download (first run only) and BERTopic fitting happen.
    logger.info("Loading search index (Task 1)...")
    get_engine()
    logger.info("Loading clustering model (Task 2) — this can take a minute or two...")
    get_model()
    logger.info("Startup complete. API ready.")


@app.get("/health")
def health():
    return {"status": "ok"}


# ---------------- Task 1: search ----------------

@app.get("/search", response_model=SearchResponse)
def search(
    q: str = "",
    type: str = Query(default="", alias="type"),
    year: str = "",
    sort: str = "relevance",
):
    engine = get_engine()
    year_from = int(year) if year.strip().isdigit() else None
    results = engine.search(q, pub_type=type or None, year_from=year_from, sort=sort)
    return {"query": q, "total": len(results), "results": results}


@app.get("/publications/{doc_id}", response_model=Publication)
def get_publication(doc_id: str):
    engine = get_engine()
    pub = engine.get_by_id(doc_id)
    if pub is None:
        raise HTTPException(status_code=404, detail="Publication not found")
    return pub


@app.get("/authors/{author_id}", response_model=AuthorProfile)
def get_author(author_id: str):
    engine = get_engine()
    author = engine.get_author(author_id)
    if author is None:
        raise HTTPException(status_code=404, detail="Author not found")
    return author


@app.post("/admin/recrawl", response_model=SearchResponse)
def recrawl():
    """Forces a genuine live crawl of PurePortal, ignoring the CSV cache.
    Slow (rate-limited to ~1.5s/request) — use sparingly."""
    engine = rebuild_from_live_crawl()
    results = engine.search("")
    return {"query": "", "total": len(results), "results": results}


# ---------------- Task 2: clustering ----------------

@app.get("/clustering/summary", response_model=ClusteringSummary)
def clustering_summary():
    model = get_model()
    return model.summary()


@app.post("/classify", response_model=ClusterPrediction)
def classify(body: ClassifyRequest):
    model = get_model()
    try:
        return model.classify(body.text)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
