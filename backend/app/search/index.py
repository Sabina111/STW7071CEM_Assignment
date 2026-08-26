"""Real full-text search — ported from Task1_Crawler_and_Search.ipynb's
Whoosh section (same schema, same field boosts, same BM25F scoring, same
MultifieldParser query building). This is the actual search engine, not a
substring filter."""
from __future__ import annotations

import logging
import re

import pandas as pd
from whoosh import index as whoosh_index
from whoosh.analysis import StandardAnalyzer
from whoosh.fields import Schema, TEXT, ID, STORED, NUMERIC, KEYWORD
from whoosh.filedb.filestore import RamStorage
from whoosh.qparser import MultifieldParser, OrGroup
from whoosh.query import And, Term, Every, NumericRange
from whoosh.sorting import ScoreFacet

from app.config import PUBLICATIONS_CSV
from app.search.crawler import PurePortalCrawler
from app.utils import slugify, normalize_type

logger = logging.getLogger("coventry_search")

SCHEMA = Schema(
    title=TEXT(stored=True, analyzer=StandardAnalyzer(), field_boost=2.0),
    authors=TEXT(stored=True, analyzer=StandardAnalyzer()),
    abstract=TEXT(stored=True, analyzer=StandardAnalyzer()),
    journal=TEXT(stored=True, analyzer=StandardAnalyzer()),
    year=NUMERIC(stored=True, sortable=True, signed=False),
    type=KEYWORD(stored=True, commas=True, lowercase=True, scorable=True),
    url=ID(stored=True, unique=True),
    author_profile_urls=STORED,
    doc_id=STORED,
)


def _safe_year(value) -> int | None:
    try:
        y = int(str(value).strip()[:4])
        return y if 1900 <= y <= 2100 else None
    except (ValueError, TypeError):
        return None


def load_or_crawl() -> pd.DataFrame:
    """Cache-first, same as the notebook: reuse the crawled CSV if present,
    otherwise run the real crawler against PurePortal."""
    if PUBLICATIONS_CSV.exists():
        logger.info("Loading cached crawl data from %s", PUBLICATIONS_CSV)
        return pd.read_csv(PUBLICATIONS_CSV).fillna("N/A")

    logger.info("No cached CSV found — running the live crawler (this can take a few minutes)...")
    crawler = PurePortalCrawler()
    publications = crawler.crawl()
    df = pd.DataFrame(
        [
            {
                "title": p.title,
                "authors": "; ".join(p.authors),
                "year": p.year,
                "journal": p.journal,
                "abstract": p.abstract,
                "type": p.type,
                "url": p.url,
                "author_profile_urls": "; ".join(p.author_profile_urls),
            }
            for p in publications
        ]
    )
    PUBLICATIONS_CSV.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(PUBLICATIONS_CSV, index=False)
    return df


def _row_to_publication_dict(fields: dict) -> dict:
    names = [n.strip() for n in str(fields.get("authors", "")).split(";") if n.strip()]
    profiles = [p.strip() for p in str(fields.get("author_profile_urls", "") or "").split(";") if p.strip()]
    authors = [
        {
            "id": slugify(name),
            "name": name,
            "profileUrl": profiles[i] if i < len(profiles) else None,
            "department": "Centre for Healthcare and Community Transformation",
        }
        for i, name in enumerate(names)
    ]

    journal = fields.get("journal")
    abstract = fields.get("abstract")

    return {
        "id": fields.get("doc_id") or slugify(fields.get("title", "")),
        "title": fields.get("title", "Untitled record"),
        "authors": authors,
        "year": int(fields["year"]) if fields.get("year") is not None else 0,
        "type": normalize_type(fields.get("type")),
        "abstract": None if not abstract or abstract == "N/A" else abstract,
        "publicationUrl": fields.get("url") or None,
        "doi": None,
        "journal": None if not journal or journal == "N/A" else journal,
        "publisher": None,
        "keywords": None,
        "citations": None,
    }


class SearchEngine:
    def __init__(self):
        self.df = load_or_crawl()
        self.ix = self._build_index(self.df)
        logger.info("Whoosh index built with %d documents.", self.ix.doc_count())

    def _build_index(self, df: pd.DataFrame):
        storage = RamStorage()
        ix = storage.create_index(SCHEMA)
        writer = ix.writer(limitmb=256)
        skipped = 0
        for row_idx, row in df.iterrows():
            try:
                doc = dict(
                    title=str(row.get("title", "") or ""),
                    authors=str(row.get("authors", "") or ""),
                    abstract=str(row.get("abstract", "") or ""),
                    journal=str(row.get("journal", "") or ""),
                    type=normalize_type(str(row.get("type", "") or "")).lower(),
                    url=str(row.get("url", "")),
                    author_profile_urls=str(row.get("author_profile_urls", "") or ""),
                    doc_id=slugify(str(row.get("title", "") or f"record-{row_idx}"))[:80],
                )
                year_val = _safe_year(row.get("year"))
                if year_val is not None:
                    doc["year"] = year_val
                writer.add_document(**doc)
            except Exception as exc:
                skipped += 1
                logger.warning("Skipped row %s while indexing: %s", row_idx, exc)
        writer.commit()
        if skipped:
            logger.warning("%d rows skipped due to bad data", skipped)
        return ix

    def _build_query(self, query_str: str, pub_type: str | None, year_from: int | None):
        default_fields = ["title", "authors", "abstract", "journal", "type"]
        parser = MultifieldParser(default_fields, schema=self.ix.schema, group=OrGroup)

        if query_str and query_str.strip():
            try:
                text_query = parser.parse(query_str)
            except Exception:
                safe_terms = re.sub(r"[^\w\s]", " ", query_str)
                text_query = parser.parse(safe_terms) if safe_terms.strip() else Every()
        else:
            text_query = Every()

        filters = []
        if pub_type and pub_type.lower() != "all":
            filters.append(Term("type", pub_type.lower()))
        if year_from:
            filters.append(NumericRange("year", year_from, None))

        return And([text_query] + filters) if filters else text_query

    def search(
        self,
        query_str: str,
        pub_type: str | None = None,
        year_from: int | None = None,
        sort: str = "relevance",
        limit: int = 200,
    ) -> list[dict]:
        query = self._build_query(query_str, pub_type, year_from)
        with self.ix.searcher() as searcher:
            if sort == "newest":
                results = searcher.search(query, limit=limit, sortedby="year", reverse=True)
            else:
                results = searcher.search(query, limit=limit, sortedby=ScoreFacet())
            return [_row_to_publication_dict(hit.fields()) for hit in results]

    def get_by_id(self, doc_id: str) -> dict | None:
        with self.ix.searcher() as searcher:
            for hit in searcher.documents():
                if hit.get("doc_id") == doc_id:
                    return _row_to_publication_dict(hit)
        return None

    def get_author(self, author_id: str) -> dict | None:
        matches: list[dict] = []
        author_meta: dict | None = None
        with self.ix.searcher() as searcher:
            for hit in searcher.documents():
                pub = _row_to_publication_dict(hit)
                for a in pub["authors"]:
                    if a["id"] == author_id:
                        matches.append(pub)
                        if author_meta is None:
                            author_meta = a
                        break
        if not matches:
            return None
        return {**author_meta, "publications": matches}


_engine: SearchEngine | None = None


def get_engine() -> SearchEngine:
    global _engine
    if _engine is None:
        _engine = SearchEngine()
    return _engine


def rebuild_from_live_crawl() -> SearchEngine:
    """Forces a fresh crawl against PurePortal, ignoring the CSV cache."""
    global _engine
    if PUBLICATIONS_CSV.exists():
        PUBLICATIONS_CSV.unlink()
    _engine = SearchEngine()
    return _engine
