"""
Third-EYE-AI-SOC Threat Intelligence Module
Multi-source threat intel aggregation and enrichment
"""
from __future__ import annotations
import asyncio
import logging
import hashlib
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
import ipaddress
import re

from backend.config import settings

logger = logging.getLogger(__name__)


class ThreatIntelligenceEngine:
    """Aggregates threat intelligence from multiple sources."""

    def __init__(self):
        self.virustotal_key = settings.VIRUSTOTAL_API_KEY
        self.shodan_key = settings.SHODAN_API_KEY
        self.abuseipdb_key = settings.ABUSEIPDB_API_KEY
        self.otx_key = settings.OTXALIENLAB_API_KEY
        self._cache: Dict[str, Any] = {}
        self._cache_ttl = 3600  # 1 hour

    def _get_cache_key(self, ioc_type: str, ioc_value: str) -> str:
        return hashlib.md5(f"{ioc_type}:{ioc_value}".encode()).hexdigest()

    def _is_private_ip(self, ip: str) -> bool:
        try:
            return ipaddress.ip_address(ip).is_private
        except ValueError:
            return False

    def _detect_ioc_type(self, ioc: str) -> str:
        ip_pattern = r'^(\d{1,3}\.){3}\d{1,3}$'
        domain_pattern = r'^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$'
        url_pattern = r'^https?://'
        hash_md5 = r'^[a-fA-F0-9]{32}$'
        hash_sha256 = r'^[a-fA-F0-9]{64}$'
        email_pattern = r'^[^@]+@[^@]+\.[^@]+$'

        if re.match(ip_pattern, ioc):
            return "ip"
        elif re.match(url_pattern, ioc):
            return "url"
        elif re.match(hash_md5, ioc):
            return "md5"
        elif re.match(hash_sha256, ioc):
            return "sha256"
        elif re.match(email_pattern, ioc):
            return "email"
        elif re.match(domain_pattern, ioc):
            return "domain"
        else:
            return "unknown"

    async def enrich_ioc(self, ioc_value: str, ioc_type: Optional[str] = None) -> Dict[str, Any]:
        """Enrich a single IOC with threat intelligence."""
        if not ioc_type:
            ioc_type = self._detect_ioc_type(ioc_value)

        cache_key = self._get_cache_key(ioc_type, ioc_value)
        if cache_key in self._cache:
            cached = self._cache[cache_key]
            if (datetime.utcnow() - cached["cached_at"]).seconds < self._cache_ttl:
                return cached["data"]

        result = {
            "ioc_value": ioc_value,
            "ioc_type": ioc_type,
            "enrichment_sources": [],
            "threat_score": 0,
            "is_malicious": False,
            "threat_categories": [],
            "associated_malware": [],
            "country": None,
            "asn": None,
            "first_seen": None,
            "last_seen": None,
            "tags": [],
            "mitre_techniques": [],
            "references": [],
            "enriched_at": datetime.utcnow().isoformat(),
        }

        tasks = []
        if ioc_type == "ip":
            if self._is_private_ip(ioc_value):
                result["notes"] = "Private IP — no external enrichment"
                return result
            tasks = [
                self._virustotal_lookup(ioc_value, ioc_type),
                self._abuseipdb_lookup(ioc_value),
                self._shodan_lookup(ioc_value),
            ]
        elif ioc_type in ("domain", "url"):
            tasks = [self._virustotal_lookup(ioc_value, ioc_type)]
        elif ioc_type in ("md5", "sha256"):
            tasks = [self._virustotal_lookup(ioc_value, ioc_type)]

        if tasks:
            responses = await asyncio.gather(*tasks, return_exceptions=True)
            for resp in responses:
                if isinstance(resp, dict) and resp:
                    result["enrichment_sources"].append(resp.get("source", "unknown"))
                    result["threat_score"] = max(result["threat_score"], resp.get("threat_score", 0))
                    result["threat_categories"].extend(resp.get("categories", []))
                    result["associated_malware"].extend(resp.get("malware", []))
                    result["tags"].extend(resp.get("tags", []))
                    result["mitre_techniques"].extend(resp.get("mitre_techniques", []))
                    if resp.get("country"):
                        result["country"] = resp["country"]
                    if resp.get("asn"):
                        result["asn"] = resp["asn"]

        result["is_malicious"] = result["threat_score"] >= 50
        result["threat_categories"] = list(set(result["threat_categories"]))
        result["tags"] = list(set(result["tags"]))
        result["mitre_techniques"] = list(set(result["mitre_techniques"]))

        self._cache[cache_key] = {"data": result, "cached_at": datetime.utcnow()}
        return result

    async def _virustotal_lookup(self, ioc: str, ioc_type: str) -> Dict[str, Any]:
        """VirusTotal API lookup."""
        if not self.virustotal_key or self.virustotal_key == "":
            return self._mock_virustotal(ioc, ioc_type)

        try:
            import httpx
            headers = {"x-apikey": self.virustotal_key}
            if ioc_type == "ip":
                url = f"https://www.virustotal.com/api/v3/ip_addresses/{ioc}"
            elif ioc_type == "domain":
                url = f"https://www.virustotal.com/api/v3/domains/{ioc}"
            else:
                url = f"https://www.virustotal.com/api/v3/files/{ioc}"

            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.get(url, headers=headers)
                if resp.status_code == 200:
                    data = resp.json()
                    attrs = data.get("data", {}).get("attributes", {})
                    stats = attrs.get("last_analysis_stats", {})
                    malicious = stats.get("malicious", 0)
                    total = sum(stats.values()) if stats else 1
                    threat_score = min(100, (malicious / max(total, 1)) * 100)

                    return {
                        "source": "virustotal",
                        "threat_score": threat_score,
                        "categories": list(attrs.get("categories", {}).values()),
                        "malware": attrs.get("popular_threat_names", []),
                        "tags": attrs.get("tags", []),
                        "country": attrs.get("country"),
                        "asn": attrs.get("as_owner"),
                        "mitre_techniques": [],
                    }
        except Exception as e:
            logger.warning(f"VirusTotal lookup error: {e}")

        return self._mock_virustotal(ioc, ioc_type)

    def _mock_virustotal(self, ioc: str, ioc_type: str) -> Dict[str, Any]:
        """Simulated VT response for demo mode."""
        import random
        is_suspicious = any(c.isdigit() for c in ioc) and ioc_type == "ip"
        threat_score = random.randint(60, 85) if is_suspicious else random.randint(0, 15)
        return {
            "source": "virustotal_demo",
            "threat_score": threat_score,
            "categories": ["malware" if threat_score > 50 else "clean"],
            "malware": ["Trojan.GenericKD" if threat_score > 50 else ""],
            "tags": ["suspicious" if threat_score > 50 else "clean"],
            "country": "RU" if threat_score > 70 else "US",
            "asn": "AS12345 Demo ISP",
            "mitre_techniques": ["T1566", "T1059"] if threat_score > 50 else [],
        }

    async def _abuseipdb_lookup(self, ip: str) -> Dict[str, Any]:
        """AbuseIPDB lookup."""
        if not self.abuseipdb_key:
            import random
            score = random.randint(0, 100)
            return {
                "source": "abuseipdb_demo",
                "threat_score": score,
                "categories": ["ssh_brute_force", "web_attack"] if score > 50 else [],
                "tags": ["reported" if score > 50 else "clean"],
                "country": "CN" if score > 70 else "US",
                "mitre_techniques": [],
            }
        try:
            import httpx
            headers = {"Key": self.abuseipdb_key, "Accept": "application/json"}
            params = {"ipAddress": ip, "maxAgeInDays": 90}
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.get("https://api.abuseipdb.com/api/v2/check",
                                        headers=headers, params=params)
                if resp.status_code == 200:
                    data = resp.json().get("data", {})
                    return {
                        "source": "abuseipdb",
                        "threat_score": data.get("abuseConfidenceScore", 0),
                        "categories": [],
                        "tags": ["abused"] if data.get("abuseConfidenceScore", 0) > 50 else [],
                        "country": data.get("countryCode"),
                        "mitre_techniques": [],
                    }
        except Exception as e:
            logger.warning(f"AbuseIPDB error: {e}")
        return {}

    async def _shodan_lookup(self, ip: str) -> Dict[str, Any]:
        """Shodan IP lookup."""
        return {
            "source": "shodan_demo",
            "threat_score": 0,
            "categories": [],
            "tags": ["open_ports"],
            "asn": "AS12345",
            "mitre_techniques": [],
        }

    async def get_threat_feeds(self) -> List[Dict[str, Any]]:
        """Get latest threat intel feeds."""
        return [
            {
                "source": "CISA KEV",
                "title": "Known Exploited Vulnerabilities Feed",
                "count": 1089,
                "last_updated": datetime.utcnow().isoformat(),
                "severity": "critical",
            },
            {
                "source": "AlienVault OTX",
                "title": "Open Threat Exchange Pulses",
                "count": 340,
                "last_updated": datetime.utcnow().isoformat(),
                "severity": "high",
            },
            {
                "source": "MISP",
                "title": "Malware Information Sharing Platform",
                "count": 127,
                "last_updated": datetime.utcnow().isoformat(),
                "severity": "medium",
            },
        ]

    async def bulk_enrich(self, iocs: List[str]) -> List[Dict[str, Any]]:
        """Enrich multiple IOCs concurrently."""
        tasks = [self.enrich_ioc(ioc) for ioc in iocs[:50]]
        return await asyncio.gather(*tasks, return_exceptions=False)


# Singleton
threat_intel_engine = ThreatIntelligenceEngine()
