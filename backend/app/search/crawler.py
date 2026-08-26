"""Ported from Task1_Crawler_and_Search.ipynb (`PurePortalCrawler`). Same
RSS-discovery approach, same curl_cffi Cloudflare-impersonation, same HTML
parsing — unchanged from the notebook's logic, just moved into a module the
API can import instead of a notebook cell."""
from __future__ import annotations

import re
import time
import random
import logging
from dataclasses import dataclass, field
from urllib.parse import urljoin

from bs4 import BeautifulSoup
from curl_cffi import requests as cfrequests

from app.config import (
    SEED_URL,
    CRAWLER_DELAY_SECONDS,
    CRAWLER_TIMEOUT_SECONDS,
    CRAWLER_MAX_RECORDS,
    CRAWLER_IMPERSONATE,
)

logger = logging.getLogger("coventry_crawler")


class CloudflareBlocked(Exception):
    """Raised when the target returns an access-control challenge."""


@dataclass
class CrawledPublication:
    title: str = "N/A"
    authors: list = field(default_factory=list)
    author_profile_urls: list = field(default_factory=list)
    year: str = "N/A"
    journal: str = "N/A"
    abstract: str = "N/A"
    type: str = "N/A"
    url: str = ""


class PurePortalCrawler:
    """HTTP GET crawler for Coventry PurePortal publication pages."""

    def __init__(self, seed_url: str = SEED_URL):
        self.seed_url = seed_url.rstrip("/")
        self.delay = CRAWLER_DELAY_SECONDS
        self.timeout = CRAWLER_TIMEOUT_SECONDS
        self.max_records = CRAWLER_MAX_RECORDS
        self.last_request = 0.0

        self.session = cfrequests.Session(impersonate=CRAWLER_IMPERSONATE)
        self.session.headers.update(
            {
                "Accept": (
                    "text/html,application/xhtml+xml,application/xml;q=0.9,"
                    "image/avif,image/webp,*/*;q=0.8"
                ),
                "Accept-Language": "en-GB,en;q=0.9",
                "Referer": self.seed_url,
            }
        )

    def _get(self, url: str):
        wait = self.delay - (time.monotonic() - self.last_request)
        if wait > 0:
            time.sleep(wait)

        response = self.session.get(url, timeout=self.timeout, allow_redirects=True)
        self.last_request = time.monotonic()

        body = response.text[:10000].lower()
        challenge_markers = (
            "cf-chl-",
            "just a moment",
            "checking your browser",
            "attention required",
            "cloudflare ray id",
        )
        mitigated = response.headers.get("cf-mitigated", "").lower()
        if response.status_code in (403, 503) or mitigated == "challenge" or any(
            marker in body for marker in challenge_markers
        ):
            raise CloudflareBlocked(f"Cloudflare challenge for {url} (status {response.status_code})")

        response.raise_for_status()
        return response

    @staticmethod
    def clean(value):
        return re.sub(r"\s+", " ", value or "").strip()

    @staticmethod
    def extract_year(text):
        years = re.findall(r"\b(19\d{2}|20\d{2})\b", text or "")
        return max(years) if years else "N/A"

    def _org_type_filter_urls(self):
        try:
            response = self._get(self.seed_url + "/")
        except CloudflareBlocked as exc:
            logger.warning("Org page challenged, using base feed only: %s", exc)
            return []
        soup = BeautifulSoup(response.text, "lxml")
        urls = set()
        for anchor in soup.select('a[href*="/publications/"]'):
            href = anchor.get("href", "")
            if "?type=" in href:
                urls.add(urljoin(self.seed_url, href))
        return sorted(urls)

    def discover_publication_urls(self):
        base_feed = self.seed_url + "/publications?format=rss&pageSize=500"
        candidates = {base_feed}
        candidates.update(feed_url + "&format=rss&pageSize=500" for feed_url in self._org_type_filter_urls())

        urls = set()
        for feed_url in candidates:
            try:
                response = self._get(feed_url)
            except CloudflareBlocked as exc:
                logger.warning("Skipping challenged feed %s: %s", feed_url, exc)
                continue
            for loc in re.findall(r"<link>\s*(.*?)\s*</link>", response.text):
                loc = loc.strip()
                if "/en/publications/" in loc:
                    urls.add(loc)

        urls = sorted(urls)
        logger.info("Discovered %d publication URLs from RSS feeds.", len(urls))
        return urls

    def _parse_publication(self, url: str):
        response = self._get(url)
        return self._parse_publication_html(response.text, url)

    def _parse_publication_html(self, html: str, url: str):
        soup = BeautifulSoup(html, "lxml")

        heading = soup.select_one("h1")
        title = self.clean(heading.get_text(" ", strip=True)) if heading else ""
        if not title and soup.title:
            title = self.clean(soup.title.get_text(" ", strip=True))
        if not title:
            return None

        pub = CrawledPublication(title=title, url=url)

        for person in soup.select("ul.relations.persons li"):
            name = self.clean(person.get_text(" ", strip=True)).strip(", ")
            if name and name not in pub.authors:
                pub.authors.append(name)
            for anchor in person.select('a[href*="/en/persons/"], a[href*="/en/person/"]'):
                href = anchor.get("href")
                if href:
                    profile = urljoin(url, href)
                    if profile not in pub.author_profile_urls:
                        pub.author_profile_urls.append(profile)

        for citation_selector in (
            ".rendering_researchoutput_harvard",
            ".rendering_researchoutput_apa",
            ".rendering_researchoutput_standard",
        ):
            citation = soup.select_one(citation_selector)
            if citation:
                year = self.extract_year(citation.get_text(" ", strip=True))
                if year != "N/A":
                    pub.year = year
                    break
        if pub.year == "N/A":
            date_node = soup.select_one(".date")
            if date_node:
                pub.year = self.extract_year(date_node.get_text(" ", strip=True))

        for selector in ("p.journal", "div.journal", "span.journal", "p.publisher"):
            journal_elem = soup.select_one(selector)
            if journal_elem:
                pub.journal = self.clean(journal_elem.get_text(strip=True))
                break

        for selector in (
            ".rendering_researchoutput_abstractportal",
            "[class*='abstract']",
            ".textblock",
        ):
            node = soup.select_one(selector)
            if node:
                candidate = self.clean(node.get_text(" ", strip=True))
                if len(candidate) >= 40:
                    pub.abstract = candidate[:700]
                    break
        if pub.abstract == "N/A":
            details = soup.select_one(".rendering_researchoutput_detailsportal")
            if details:
                pub.abstract = self.clean(details.get_text(" ", strip=True))[:700]

        type_elem = soup.find("span", class_=re.compile(r"type|document"))
        if type_elem:
            pub.type = self.clean(type_elem.get_text(strip=True))

        return pub

    def crawl(self) -> list[CrawledPublication]:
        results: dict[str, CrawledPublication] = {}
        urls = self.discover_publication_urls()
        target = min(len(urls), self.max_records)

        for index, url in enumerate(urls, 1):
            if len(results) >= self.max_records:
                break
            try:
                item = self._parse_publication(url)
            except CloudflareBlocked as exc:
                logger.warning("[%d/%d] Skipping challenged page %s: %s", index, target, url, exc)
                continue
            except Exception as exc:
                logger.warning("[%d/%d] Skipping %s: %s", index, target, url, exc)
                continue

            if item:
                results[url] = item

            time.sleep(random.uniform(0, 0.5))

        return list(results.values())
