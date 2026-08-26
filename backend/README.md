# Coventry BioScholar — Backend API

The real Task 1 and Task 2 implementations, ported out of the notebooks and exposed as HTTP APIs for the `coventry-bioscholar` frontend to call. Nothing here is a simplified stand-in — this is the same crawler, the same Whoosh search index, and the same BERTopic clustering pipeline as the notebooks, just running as a server instead of notebook cells.

## What lives where

```
backend/
  app/
    main.py              FastAPI app — all HTTP endpoints
    config.py             paths, crawler/clustering constants
    models.py              Pydantic request/response schemas
    utils.py                 slugify(), type normalisation
    search/
      crawler.py          Task 1 — PurePortalCrawler (ported from Task1_Crawler_and_Search.ipynb)
      index.py             Task 1 — Whoosh schema, indexing, BM25F search (ported from the same notebook)
    clustering/
      collector.py        Task 2 — DuckDuckGo news collector (ported from Task2_Kmeans.ipynb)
      model.py              Task 2 — SBERT embeddings -> UMAP -> KMeans -> cosine similarity (ported from the same notebook, §5-§11)
  data/
    coventry_publications_complete.csv   cached crawl output (88 real Coventry publications)
    news_titles_raw.csv                   cached scrape output (217 real news articles, 3 categories)
  requirements.txt
  run.sh                  one-command setup + start (bash / WSL / Git Bash)
```

Both `data/*.csv` files are the **same** files already used by the notebooks and by the frontend's mock mode — this backend doesn't introduce a third copy of the truth, it reads the existing cache. If a CSV is missing, the backend falls back to running the **real** crawler / **real** DuckDuckGo scraper live (slow — see "Forcing a fresh crawl or scrape" below).

## How it works

Both models are expensive to build (Whoosh indexing is cheap; loading the SBERT model and fitting BERTopic is not), so they're built **once**, at server startup, and kept in memory for the life of the process:

```
Startup:
  coventry_publications_complete.csv  -->  Whoosh index (BM25F, field-boosted)      [Task 1]
  news_titles_raw.csv                 -->  SBERT embed -> UMAP -> KMeans (k=6)      [Task 2]
                                            -> mapped to Economics/Entertainment/Politics
                                            -> category centroids for cosine similarity

Request time:
  GET  /search?q=&type=&year=&sort=   ->  real BM25F-ranked results
  GET  /publications/{id}             ->  single record
  GET  /authors/{id}                  ->  author + their publications
  GET  /clustering/summary            ->  real cluster sizes, accuracy, top terms, 2D layout
  POST /classify {text}               ->  SBERT-embed the input, cosine-compare to the 3 real centroids
```

## Setup & run

### Option A — bash / WSL / Git Bash (one command)

```bash
cd backend
bash run.sh
```

This creates a virtual environment, installs dependencies, and starts the API on `http://localhost:8000`.

### Option B — Windows PowerShell (step by step)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**First run will be slow** — installing dependencies pulls in PyTorch and related ML packages, and the very first startup downloads the `all-mpnet-base-v2` sentence-transformer model (~420MB) and fits BERTopic on 200 documents. Expect the first `uvicorn` startup to take a couple of minutes; every restart after that reuses the downloaded model but still re-fits BERTopic (a few tens of seconds).

Once it's running:
- API base: `http://localhost:8000`
- Interactive docs (Swagger UI): `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

### Note: not currently connected to the frontend

`coventry-bioscholar/` runs entirely on its own embedded data and a client-side TF-IDF/K-Means engine — it
does not call this backend. This API is a standalone piece of work, runnable and testable on its own (try
`/docs` for interactive Swagger UI once it's up). `coventry-bioscholar/lib/api.ts` does have a
`NEXT_PUBLIC_USE_MOCK_DATA=false` code path shaped to match this backend's `/search`, `/publications/:id` and
`/authors/:id` endpoints, if you want to wire the two together yourself — set `NEXT_PUBLIC_API_URL` and
`NEXT_PUBLIC_USE_MOCK_DATA=false` in `coventry-bioscholar/.env.local` and restart `npm run dev`.

## API reference

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness check |
| GET | `/search?q=&type=&year=&sort=` | Real Whoosh/BM25F search over the crawled publications. `sort` is `relevance` or `newest`. |
| GET | `/publications/{id}` | One publication by its slug id (404 if not found) |
| GET | `/authors/{id}` | One author's profile + their publications (404 if not found) |
| POST | `/admin/recrawl` | Ignores the CSV cache and re-crawls PurePortal live (slow, rate-limited) |
| GET | `/clustering/summary` | Dataset stats, cluster sizes/accuracy, top terms per category, 2D visualisation points |
| POST | `/classify` `{ "text": "..." }` | Classifies new text into Economics / Entertainment / Politics via cosine similarity to the real BERTopic category centroids |

Full request/response schemas are in the auto-generated docs at `/docs` once the server is running.

## Forcing a fresh crawl or scrape

Both `load_or_crawl()` (Task 1) and `load_or_collect()` (Task 2) are cache-first, exactly like the notebooks. To force a genuine live re-crawl of PurePortal:

```bash
curl -X POST http://localhost:8000/admin/recrawl
```

To force a fresh DuckDuckGo scrape for Task 2, delete `data/news_titles_raw.csv` before starting the server — it will re-scrape automatically on next startup (this takes several minutes and depends on DuckDuckGo not rate-limiting the request pattern).

## Notes

- This backend intentionally has **no database** — the CSV caches are the persistence layer, same as the notebooks. That's an intentional simplicity choice for a coursework project, not an oversight.
- `topic_to_dominant_category` mapping (§8 of the clustering notebook) is a per-topic majority vote, not a global optimal assignment — identical to the notebook's own approach, since K=6 genuinely over-clusters on purpose (see the notebook's §6 markdown for why).
- Every number the frontend displays from this backend (accuracy, cluster sizes, cosine scores) is computed at startup/request time from the real data — nothing is hard-coded.
