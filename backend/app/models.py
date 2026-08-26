"""Pydantic response/request models — deliberately shaped to match the
frontend's TypeScript types in coventry-bioscholar/lib/types.ts, so
lib/api.ts's live-mode fetch calls need little to no field remapping."""
from typing import Optional
from pydantic import BaseModel


class Author(BaseModel):
    id: Optional[str] = None
    name: str
    profileUrl: Optional[str] = None
    department: Optional[str] = None


class Publication(BaseModel):
    id: str
    title: str
    authors: list[Author]
    year: int
    type: str
    abstract: Optional[str] = None
    publicationUrl: Optional[str] = None
    doi: Optional[str] = None
    journal: Optional[str] = None
    publisher: Optional[str] = None
    keywords: Optional[list[str]] = None
    citations: Optional[int] = None


class SearchResponse(BaseModel):
    query: str
    total: int
    results: list[Publication]


class AuthorProfile(Author):
    publications: list[Publication]


class ClassifyRequest(BaseModel):
    text: str


class ClusterPrediction(BaseModel):
    cluster: str
    confidence: float
    scores: dict[str, float]  # cosine similarity to each category's centroid
    bertopicTopic: int  # raw topic id BERTopic's own model assigned
    bertopicCategory: str  # that topic's mapped category
    agreement: bool  # whether BERTopic's own assignment agrees with the cosine-based one
    topKeywords: list[str]  # BERTopic's top keywords for the assigned topic


class ClusterPoint(BaseModel):
    x: float
    y: float
    trueCategory: str
    predictedCategory: str
    correct: bool


class ClusteringSummary(BaseModel):
    totalDocs: int
    categoryCounts: dict[str, int]
    numTopics: int
    clusterSizes: dict[int, int]
    clusterToCategory: dict[int, str]
    accuracy: float
    ari: float
    nmi: float
    homogeneity: float
    topTermsByCategory: dict[str, list[str]]
    points: list[ClusterPoint]
    sourcesNote: str
