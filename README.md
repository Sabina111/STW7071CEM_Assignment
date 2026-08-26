# STW7071CEM — Information Retrieval Assignment

**Sabina Pandit** — MSc Data Science and Computational Intelligence, Coventry University

## What's in this submission

```
STW7071CEM_Submission/
  Task1_Crawler_and_Search.ipynb     Task 1 — crawler + Whoosh search (the graded implementation)
  Task2_Kmeans.ipynb                  Task 2 — BERTopic clustering + cosine similarity (the graded implementation)
  coventry_publications_complete.csv  Task 1's crawl output (88 real Coventry publications)
  news_titles_raw.csv                  Task 2's scrape output (217 real news articles, 3 categories)

  coventry-bioscholar/                 Next.js website demonstrating both tasks in a browser — self-contained,
                                        no backend required. See coventry-bioscholar/README.md.

  backend/                            A real Python API (crawler + Whoosh search, BERTopic clustering) ported
                                        out of the two notebooks above. Runs and is documented on its own —
                                        see backend/README.md — but is a separate, standalone piece of work and
                                        is not currently connected to coventry-bioscholar/.
```

The two notebooks are the graded implementation and the source of truth for the algorithms.
`coventry-bioscholar/` is a website that demonstrates the same ideas (real crawled/scraped data, a real
TF-IDF + K-Means + cosine-similarity pipeline for clustering) entirely on its own, so it can be run and
explored without needing anything else set up.

## Quick start — the website

```bash
cd coventry-bioscholar
npm install
npm run dev
```

Then open **http://localhost:3000**.

## The backend (optional, standalone)

`backend/` is a working FastAPI service that re-implements Task 1's crawler/search and Task 2's clustering
pipeline as real HTTP APIs — see `backend/README.md` for what it does and how to run it (`bash run.sh`, or
the PowerShell steps in that file). It's independently runnable and documented, but `coventry-bioscholar/`
does not call it — the website's Search and Clustering pages run on their own embedded data and client-side
logic instead.

## Where each piece is graded / demonstrated

| | Real implementation | Demonstrated live at |
|---|---|---|
| **Task 1 — Search Engine** | `Task1_Crawler_and_Search.ipynb` (crawler + Whoosh/BM25F index) | `coventry-bioscholar` **Search** page (real crawled data, embedded) |
| **Task 2 — Document Clustering** | `Task2_Kmeans.ipynb` (SBERT + UMAP + K-Means + cosine similarity) | `coventry-bioscholar` **Clustering** page (real scraped data, client-side TF-IDF + K-Means + cosine similarity) |

## Documentation

- [`coventry-bioscholar/README.md`](coventry-bioscholar/README.md) — frontend structure and how its data/clustering pipeline works
- [`backend/README.md`](backend/README.md) — backend architecture and API reference, if you want to run it separately
