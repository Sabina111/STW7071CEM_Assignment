import re
import unicodedata


def slugify(value: str) -> str:
    value = unicodedata.normalize("NFD", value or "")
    value = "".join(c for c in value if unicodedata.category(c) != "Mn")
    value = value.lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-")


KNOWN_TYPES = ["Journal Article", "Book", "Book Chapter", "Conference Paper"]


def normalize_type(raw: str) -> str:
    """The real crawled `type` field is a generic PurePortal label like
    "Research output:", not one of the 4 clean categories the frontend
    expects — map it the same way lib/normalize.ts does client-side."""
    s = (raw or "").lower()
    for t in KNOWN_TYPES:
        if t.lower() == s:
            return t
    if "book chapter" in s or "chapter" in s:
        return "Book Chapter"
    if "conference" in s:
        return "Conference Paper"
    if "book" in s:
        return "Book"
    return "Journal Article"
