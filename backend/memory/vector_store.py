"""
Third-EYE-AI-SOC Vector Store
In-memory vector store for AI context and semantic search
"""
from __future__ import annotations
import logging
import json
import os
import math
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime

logger = logging.getLogger(__name__)


def _cosine_similarity(a: List[float], b: List[float]) -> float:
    if len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    mag_a = math.sqrt(sum(x * x for x in a))
    mag_b = math.sqrt(sum(x * x for x in b))
    if mag_a == 0 or mag_b == 0:
        return 0.0
    return dot / (mag_a * mag_b)


def _simple_embedding(text: str, dim: int = 128) -> List[float]:
    """Deterministic pseudo-embedding from text (no ML library needed)."""
    import hashlib
    vec = [0.0] * dim
    text = text.lower()
    for i, char in enumerate(text[:500]):
        idx = (ord(char) * 31 + i) % dim
        vec[idx] += 1.0
    h = hashlib.md5(text.encode()).digest()
    for i in range(min(16, dim)):
        vec[i] += h[i] / 255.0
    mag = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / mag for v in vec]


class VectorStore:
    """Simple in-memory vector store for SOC context."""

    def __init__(self, persist_path: str = "./vector_store"):
        self.persist_path = persist_path
        self._documents: List[Dict[str, Any]] = []
        self._embeddings: List[List[float]] = []
        self._load()

    def add_document(
        self,
        text: str,
        metadata: Optional[Dict[str, Any]] = None,
        doc_id: Optional[str] = None,
    ) -> str:
        if doc_id is None:
            doc_id = f"doc_{len(self._documents):06d}_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
        embedding = _simple_embedding(text)
        self._documents.append({
            "id": doc_id,
            "text": text,
            "metadata": metadata or {},
            "added_at": datetime.utcnow().isoformat(),
        })
        self._embeddings.append(embedding)
        return doc_id

    def search(self, query: str, top_k: int = 5, tenant_id: Optional[int] = None) -> List[Dict[str, Any]]:
        if not self._documents:
            return []
        query_emb = _simple_embedding(query)
        scores: List[Tuple[float, int]] = []
        for i, emb in enumerate(self._embeddings):
            doc = self._documents[i]
            if tenant_id is not None:
                doc_tenant = doc.get("metadata", {}).get("tenant_id")
                if doc_tenant is not None and doc_tenant != tenant_id:
                    continue
            score = _cosine_similarity(query_emb, emb)
            scores.append((score, i))
        scores.sort(reverse=True)
        results = []
        for score, idx in scores[:top_k]:
            doc = self._documents[idx].copy()
            doc["similarity_score"] = round(score, 4)
            results.append(doc)
        return results

    def delete_document(self, doc_id: str) -> bool:
        for i, doc in enumerate(self._documents):
            if doc["id"] == doc_id:
                self._documents.pop(i)
                self._embeddings.pop(i)
                return True
        return False

    def _load(self):
        path = os.path.join(self.persist_path, "store.json")
        if os.path.exists(path):
            try:
                with open(path) as f:
                    data = json.load(f)
                self._documents = data.get("documents", [])
                self._embeddings = [_simple_embedding(d["text"]) for d in self._documents]
                logger.info(f"Loaded {len(self._documents)} documents from vector store")
            except Exception as e:
                logger.warning(f"Failed to load vector store: {e}")

    def save(self):
        os.makedirs(self.persist_path, exist_ok=True)
        path = os.path.join(self.persist_path, "store.json")
        try:
            with open(path, "w") as f:
                json.dump({"documents": self._documents}, f)
        except Exception as e:
            logger.warning(f"Failed to save vector store: {e}")

    def count(self) -> int:
        return len(self._documents)


vector_store = VectorStore()
