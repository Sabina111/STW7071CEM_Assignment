"""Ported from Task2_Kmeans.ipynb §5–§11 — the real BERTopic pipeline
(SBERT embeddings -> UMAP -> over-clustered KMeans), its evaluation against
the known categories, and the cosine-similarity centroid analysis/prediction
added in §9/§11. Runs once at API startup; results are cached in memory.
"""
from __future__ import annotations

import logging

import numpy as np
import pandas as pd
from bertopic import BERTopic
from sentence_transformers import SentenceTransformer
from sklearn.cluster import KMeans
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.metrics import adjusted_rand_score, normalized_mutual_info_score, homogeneity_score
from sklearn.metrics.pairwise import cosine_similarity
from umap import UMAP

from app.clustering.collector import load_or_collect
from app.config import CATEGORIES, EMBEDDING_MODEL_NAME, N_CLUSTERS, RANDOM_SEED

logger = logging.getLogger("clustering_model")

SEED_TOPIC_LIST = [
    ["economy", "inflation", "interest rate", "gdp", "recession", "stock market", "unemployment", "cost of living", "bank"],
    ["movie", "film", "celebrity", "music", "album", "netflix", "award", "box office", "tv series"],
    ["parliament", "mp", "mps", "election", "prime minister", "westminster", "labour party", "conservative party",
     "opposition", "shadow cabinet", "constituency", "downing street", "manifesto"],
]


def _select_balanced_sample(df: pd.DataFrame) -> pd.DataFrame:
    """Identical to the notebook's §5: cap at 70/category, then downsample to
    exactly 200 total. This is why the site says 200 for training/evaluation
    even though the raw collected corpus has more documents."""
    if len(df) >= 200:
        df_sampled = df.groupby("category", group_keys=False).apply(
            lambda x: x.sample(min(len(x), 70), random_state=RANDOM_SEED)
        )
        df_sampled = df_sampled.sample(n=200, random_state=RANDOM_SEED)
    else:
        df_sampled = df
    return df_sampled.reset_index(drop=True)


class ClusteringModel:
    def __init__(self):
        raw_df = load_or_collect()
        self.df = _select_balanced_sample(raw_df)
        self.raw_total = len(raw_df)

        logger.info("Loading embedding model %s ...", EMBEDDING_MODEL_NAME)
        self.embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)

        docs = self.df["document"].tolist()
        logger.info("Embedding %d documents...", len(docs))
        self.embeddings = self.embedding_model.encode(docs, show_progress_bar=False)

        vectorizer_model = CountVectorizer(min_df=1, stop_words="english", ngram_range=(1, 2), max_features=10000)
        umap_model = UMAP(n_neighbors=15, n_components=5, min_dist=0.0, metric="cosine", random_state=RANDOM_SEED)
        cluster_model = KMeans(n_clusters=N_CLUSTERS, random_state=RANDOM_SEED, n_init=10)

        self.topic_model = BERTopic(
            embedding_model=self.embedding_model,
            vectorizer_model=vectorizer_model,
            umap_model=umap_model,
            hdbscan_model=cluster_model,
            seed_topic_list=SEED_TOPIC_LIST,
            language="english",
            calculate_probabilities=False,
            verbose=False,
        )
        logger.info("Fitting BERTopic (SBERT -> UMAP -> KMeans, k=%d)...", N_CLUSTERS)
        topics, _ = self.topic_model.fit_transform(docs, embeddings=self.embeddings)
        self.df["topic"] = topics

        self._evaluate()
        self._build_cosine_centroids()
        self._project_2d()
        logger.info(
            "Clustering model ready: %d docs sampled from %d collected, accuracy=%.3f",
            len(self.df), self.raw_total, self.accuracy,
        )

    # ---- §7/§8: metrics, confusion, cluster -> category mapping ----
    def _evaluate(self):
        self.ari = float(adjusted_rand_score(self.df["category"], self.df["topic"]))
        self.nmi = float(normalized_mutual_info_score(self.df["category"], self.df["topic"]))
        self.homogeneity = float(homogeneity_score(self.df["category"], self.df["topic"]))

        self.topic_to_category: dict[int, str] = {}
        self.cluster_sizes: dict[int, int] = {}
        for topic in sorted(self.df["topic"].unique()):
            if topic == -1:
                continue
            subset = self.df[self.df["topic"] == topic]
            self.topic_to_category[int(topic)] = subset["category"].mode()[0]
            self.cluster_sizes[int(topic)] = int(len(subset))

        self.df["predicted_category"] = self.df["topic"].apply(
            lambda t: self.topic_to_category.get(t, "Unknown")
        )
        correct = (self.df["category"] == self.df["predicted_category"]).sum()
        self.accuracy = float(correct / len(self.df))

    # ---- §9: cosine similarity centroids & cohesion ----
    def _build_cosine_centroids(self):
        topic_centroids: dict[int, np.ndarray] = {}
        for topic in self.topic_to_category:
            mask = (self.df["topic"] == topic).to_numpy()
            topic_centroids[topic] = self.embeddings[mask].mean(axis=0)

        category_parts: dict[str, list[np.ndarray]] = {}
        for topic, centroid in topic_centroids.items():
            category_parts.setdefault(self.topic_to_category[topic], []).append(centroid)
        self.category_centroids: dict[str, np.ndarray] = {
            cat: np.mean(vecs, axis=0) for cat, vecs in category_parts.items()
        }
        # Guarantee all 3 known categories have a centroid even if one had no
        # dominant topic assigned to it (over-clustering can occasionally do this).
        for cat in CATEGORIES:
            if cat not in self.category_centroids:
                mask = (self.df["category"] == cat).to_numpy()
                self.category_centroids[cat] = self.embeddings[mask].mean(axis=0)

        self.centroid_matrix = np.vstack([self.category_centroids[c] for c in CATEGORIES])

    # ---- 2D projection for the visualisation only (never used for clustering itself) ----
    def _project_2d(self):
        umap_2d = UMAP(n_neighbors=15, n_components=2, min_dist=0.1, metric="cosine", random_state=RANDOM_SEED)
        coords = umap_2d.fit_transform(self.embeddings)
        self.df["x"] = coords[:, 0]
        self.df["y"] = coords[:, 1]

    def top_terms_by_category(self, top_n: int = 8) -> dict[str, list[str]]:
        result: dict[str, list[str]] = {c: [] for c in CATEGORIES}
        for topic, cat in self.topic_to_category.items():
            for word, _ in self.topic_model.get_topic(topic) or []:
                if word not in result[cat]:
                    result[cat].append(word)
        return {c: terms[:top_n] for c, terms in result.items()}

    def summary(self) -> dict:
        points = [
            {
                "x": float(row.x),
                "y": float(row.y),
                "trueCategory": row.category,
                "predictedCategory": row.predicted_category,
                "correct": bool(row.category == row.predicted_category),
            }
            for row in self.df.itertuples()
        ]
        return {
            "totalDocs": len(self.df),
            "categoryCounts": self.df["category"].value_counts().to_dict(),
            "numTopics": len(self.topic_to_category),
            "clusterSizes": self.cluster_sizes,
            "clusterToCategory": {str(k): v for k, v in self.topic_to_category.items()},
            "accuracy": self.accuracy,
            "ari": self.ari,
            "nmi": self.nmi,
            "homogeneity": self.homogeneity,
            "topTermsByCategory": self.top_terms_by_category(),
            "points": points,
            "sourcesNote": (
                f"{self.raw_total} documents collected via live DuckDuckGo search and full-article-text "
                f"fetching; {len(self.df)} used here after balanced sampling (see Task2_Kmeans.ipynb §5). "
                "Sourced from public news/reference sites (BBC, Reuters, Wikipedia and similar UK outlets); "
                "content remains the property of its original publishers."
            ),
        }

    # ---- §11: classify a new document ----
    def classify(self, text: str) -> dict:
        text = (text or "").strip()
        if not text:
            raise ValueError("text must not be empty")

        embedding = self.embedding_model.encode([text])
        topics, _ = self.topic_model.transform([text], embeddings=embedding)
        bertopic_topic = int(topics[0])
        bertopic_category = self.topic_to_category.get(bertopic_topic, "Unknown")

        sims = cosine_similarity(embedding, self.centroid_matrix)[0]
        scores = {cat: float(sims[i]) for i, cat in enumerate(CATEGORIES)}
        predicted = max(scores, key=scores.get)

        keywords = [w for w, _ in (self.topic_model.get_topic(bertopic_topic) or [])[:5]]

        return {
            "cluster": predicted,
            "confidence": scores[predicted],
            "scores": scores,
            "bertopicTopic": bertopic_topic,
            "bertopicCategory": bertopic_category,
            "agreement": bertopic_category == predicted,
            "topKeywords": keywords,
        }


_model: ClusteringModel | None = None


def get_model() -> ClusteringModel:
    global _model
    if _model is None:
        _model = ClusteringModel()
    return _model
