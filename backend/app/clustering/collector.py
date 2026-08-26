"""Ported from Task2_Kmeans.ipynb §2/§3/§4 — the live DuckDuckGo news
collector. Used only when there's no cached news_titles_raw.csv; the default
startup path (see model.py) loads the existing cache instead of re-scraping."""
from __future__ import annotations

import logging
import re
import time

import pandas as pd
import requests
from bs4 import BeautifulSoup
from ddgs import DDGS

from app.config import NEWS_CSV

logger = logging.getLogger("news_collector")

ECONOMICS_TERMS = [
    "UK economy growth 2026",
    "Bank of England interest rates 2026",
    "inflation UK 2026",
    "global economic outlook 2026",
    "IMF forecast 2026",
    "UK GDP 2026",
    "cost of living crisis 2026",
    "UK stock market 2026",
    "UK employment rate 2026",
    "UK housing market 2026",
]

ENTERTAINMENT_TERMS = [
    "BBC Strictly Come Dancing 2026",
    "new movie releases 2026",
    "celebrity news 2026",
    "TV series premiere 2026",
    "music album release 2026",
    "film festival 2026",
    "entertainment industry news 2026",
    "Netflix new series 2026",
    "Grammy awards 2026",
    "Hollywood box office 2026",
    "Disney Marvel news 2026",
]

POLITICS_TERMS = [
    "UK politics 2026",
    "Prime Minister news 2026",
    "Parliament session 2026",
    "UK election 2026",
    "foreign policy UK 2026",
    "government policy 2026",
    "political crisis UK 2026",
    "UK Labour party news 2026",
    "UK Conservative party 2026",
    "UK Parliament debate 2026",
    "British foreign secretary 2026",
]

CATEGORY_TERMS = {
    "Economics": ECONOMICS_TERMS,
    "Entertainment": ENTERTAINMENT_TERMS,
    "Politics": POLITICS_TERMS,
}


def clean_text(text: str) -> str:
    text = re.sub(r"\.{2,}", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def search_news(query: str, max_results: int = 20, max_retries: int = 3):
    for timelimit in ("m", None):
        results = []
        for attempt in range(max_retries):
            try:
                with DDGS() as ddgs:
                    for r in ddgs.text(query, max_results=max_results, region="wt-wt", safesearch="moderate", timelimit=timelimit):
                        if r.get("body") and len(r.get("body", "")) > 30:
                            results.append((r.get("title", ""), r.get("body", ""), r.get("href", "")))
                break
            except Exception as exc:
                logger.warning("Search attempt %d failed for %r: %s", attempt + 1, query, exc)
                time.sleep(2)
        if results:
            return results
    return results


def fetch_full_article_text(url: str) -> str | None:
    try:
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
        response = requests.get(url, timeout=5, headers=headers)
        if response.status_code == 200:
            soup = BeautifulSoup(response.content, "html.parser")
            for tag in soup(["script", "style", "nav", "footer"]):
                tag.decompose()
            text = soup.get_text(separator=" ", strip=True)
            words = text.split()
            return " ".join(words[:500]) if len(words) > 500 else text
    except Exception:
        pass
    return None


def fetch_news_for_category(category: str, search_terms: list[str], docs_per_category: int = 70):
    documents = []
    seen_urls = set()

    for term in search_terms:
        if len(documents) >= docs_per_category:
            break
        for title, body, url in search_news(term, max_results=15):
            if url in seen_urls:
                continue
            seen_urls.add(url)
            doc = f"{title}. {body}".strip()
            full = fetch_full_article_text(url)
            if full and len(full) > len(doc):
                doc = full.strip()
            if len(doc) < 50:
                continue
            documents.append((doc, category))
        time.sleep(1)

    logger.info("[%s] Collected %d documents", category, len(documents))
    return documents


def load_or_collect() -> pd.DataFrame:
    if NEWS_CSV.exists():
        logger.info("Loading cached news dataset from %s", NEWS_CSV)
        return pd.read_csv(NEWS_CSV)

    logger.info("No cached news CSV found — scraping DuckDuckGo live (this takes several minutes)...")
    all_docs = []
    for category, terms in CATEGORY_TERMS.items():
        all_docs.extend(fetch_news_for_category(category, terms))

    df = pd.DataFrame(all_docs, columns=["document", "category"])
    df["document"] = df["document"].apply(clean_text)
    df = df.drop_duplicates(subset=["document"])

    NEWS_CSV.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(NEWS_CSV, index=False)
    return df
