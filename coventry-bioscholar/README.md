# Coventry BioScholar

A clean, academic, Google Scholar&ndash;style frontend for Coventry University's Centre for Healthcare and
Community Transformation publications. Built with Next.js (App Router), TypeScript and Tailwind CSS.

This app is **self-contained** — it runs entirely on its own real-but-static data and a client-side
TF-IDF/K-Means engine, with no backend required.

There's a separate, real Python backend for this project at `../backend` (a sibling folder) — the actual
crawler, Whoosh search index, and BERTopic clustering model, ported out of the two Task notebooks. It exists
as its own standalone piece of work and is **not currently wired into this frontend** — `lib/api.ts` and
`lib/clustering/engine.ts` don't call it. See `../backend/README.md` if you want to run and explore it on its
own terms.

## Setup

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## How the data works

- **Search** (`lib/mockData.ts` + `lib/search/engine.ts`) — the real 88-publication corpus crawled from
  PurePortal (`coventry_publications_complete.csv`), ranked by real **TF-IDF + cosine similarity** against
  the query (title text weighted ~2x, approximating the title `field_boost=2.0` in the real Whoosh schema in
  `Task1_Crawler_and_Search.ipynb`) — not a substring filter or a fixed order. Each result's cosine similarity
  score is shown next to it in the UI when a query is active. Empty query = browse all 88, unranked.
- **Clustering** (`lib/clustering/`) — the real 217-article news corpus (`news_titles_raw.csv`), with a
  from-scratch client-side implementation of the full pipeline: preprocessing → TF-IDF → K-Means (k=6,
  over-clustered and majority-vote-mapped onto the 3 categories — k=3 let Entertainment collide with
  Politics, the same failure `Task2_Kmeans.ipynb` documents for its own Politics/Economics collision) →
  cosine similarity to category centroids. Runs entirely in the browser; see `lib/clustering/engine.ts` for
  the orchestration and `tfidf.ts` / `kmeans.ts` / `pca.ts` / `preprocess.ts` for the building blocks.

`lib/api.ts` does have a `NEXT_PUBLIC_USE_MOCK_DATA=false` code path that would call out to an external
search API at `NEXT_PUBLIC_API_URL` if one existed — that's just an interface contract left in place, not an
active connection to anything (see the endpoint shapes it expects further down).

| Function              | Request                                             | Response shape |
|------------------------|-----------------------------------------------------|-----------------|
| `searchPublications`   | `GET /search?q=&year=&type=&sort=`                   | `{ query, total, results: Publication[] }` |
| `getPublicationById`   | `GET /publications/:id`                              | `Publication` (404 if missing) |
| `getAuthorById`        | `GET /authors/:id`                                   | `{ id, name, profileUrl, department, publications: Publication[] }` (404 if missing) |

`normalizePublication()` in `lib/api.ts` also tolerates the raw crawler CSV shape (a semicolon-joined
`authors` string, `url`, `author_profile_urls`, a generic `type` of `"Research output:"`), so a backend could
echo crawler rows close to as-is and the frontend would still render correctly, if one were ever connected.

## Project structure

```
app/
  page.tsx                 Homepage — centered search
  search/page.tsx           Search results (Google Scholar style), reads ?q=&year=&type=&sort=
  publication/[id]/page.tsx Publication detail
  author/[id]/page.tsx      Author profile (links to PurePortal)
  profile/page.tsx          The signed-in user's profile (saved items, recent searches — NOT an author page)
  clustering/page.tsx       Document clustering (Task 2)
  about/page.tsx            Project overview
components/                 Navbar, SearchBar, SearchFilters, PublicationResult/List,
                             ClusterClassifier, EmptyState, LoadingSkeleton, ProfileCard
lib/
  types.ts                  Author, Publication (incl. relevanceScore), ClusterPrediction, etc.
  api.ts                    Search data layer (real embedded corpus + cosine ranking; unused live-backend code path)
  mockData.ts                real 88-publication corpus (from coventry_publications_complete.csv)
  storage.ts                 localStorage helpers for saved publications / recent searches / classifications
  utils.ts                   slugify, formatNumber, truncate, cn
  search/
    engine.ts                 TF-IDF + cosine similarity ranking over the 88 publications (title-weighted)
  clustering/
    engine.ts                 orchestrates the client-side TF-IDF + K-Means + cosine similarity pipeline
    corpus.ts                  real 217-article news corpus (from news_titles_raw.csv)
    tfidf.ts, kmeans.ts, pca.ts, preprocess.ts   the engine's building blocks (shared by search/engine.ts too)
```

## Notes

- No authentication: `/profile` is a static identity (Sabina Pandit). Saved publications, recent
  searches and clustering history are stored per-browser in `localStorage`, not on a server.
- `/author/[id]` (a publication author in the corpus) is intentionally distinct from `/profile` (the app's
  own user) — don't conflate the two.
- Citation counts are optional on `Publication` (`citations?: number`) since the crawler's CSV output doesn't
  include them; "Most cited" sort has nothing to demonstrate with the real corpus as a result — that's honest
  to the data, not a bug.
