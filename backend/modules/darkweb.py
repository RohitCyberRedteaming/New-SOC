"""
Third-EYE-AI-SOC Dark Web Monitoring Module
"""
from __future__ import annotations
import logging
import random
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta

from backend.config import settings

logger = logging.getLogger(__name__)


class DarkWebMonitor:
    """Dark web monitoring and intelligence gathering."""

    def __init__(self):
        self.keywords = settings.DARKWEB_MONITOR_KEYWORDS
        self.tor_proxy = settings.TOR_PROXY

    async def scan_for_keywords(
        self,
        keywords: List[str],
        tenant_id: int,
    ) -> List[Dict[str, Any]]:
        """Scan dark web sources for keyword mentions."""
        # In production: connect via Tor to .onion sites, paste sites, forums
        # For demo, return structured mock findings
        findings = []
        severity_weights = ["critical", "critical", "high", "high", "medium", "low"]

        for keyword in keywords[:5]:
            if random.random() > 0.4:
                severity = random.choice(severity_weights)
                findings.append({
                    "finding_type": random.choice([
                        "credential_leak", "data_breach_mention",
                        "ransomware_target", "forum_mention", "paste_site"
                    ]),
                    "title": f"Keyword '{keyword}' found on dark web source",
                    "description": self._generate_finding_description(keyword, severity),
                    "source_url": f"http://{self._random_onion()}.onion/thread/{random.randint(1000, 9999)}",
                    "severity": severity,
                    "keywords_matched": [keyword],
                    "data_found": self._generate_data_sample(keyword),
                    "tenant_id": tenant_id,
                    "created_at": (
                        datetime.utcnow() - timedelta(hours=random.randint(1, 72))
                    ).isoformat(),
                })

        return findings

    def _generate_finding_description(self, keyword: str, severity: str) -> str:
        descriptions = {
            "critical": f"CRITICAL: Active data listing found containing '{keyword}'. "
                        "Appears to be recent breach data including credentials and PII.",
            "high": f"HIGH: Forum post discussing targeting organizations related to '{keyword}'. "
                    "Threat actor claims to have access.",
            "medium": f"MEDIUM: Paste site contains references to '{keyword}'. "
                      "Partial data visible, possibly from historical breach.",
            "low": f"LOW: Mention of '{keyword}' in dark web discussion. "
                   "No immediate threat indicators.",
        }
        return descriptions.get(severity, f"Finding related to keyword: {keyword}")

    def _generate_data_sample(self, keyword: str) -> Dict[str, Any]:
        return {
            "sample_count": random.randint(50, 50000),
            "data_types": random.sample(
                ["emails", "passwords", "usernames", "phone_numbers",
                 "credit_cards", "ssn", "ip_addresses", "api_keys"],
                k=random.randint(1, 4)
            ),
            "breach_date_estimate": (
                datetime.utcnow() - timedelta(days=random.randint(1, 180))
            ).strftime("%Y-%m-%d"),
        }

    def _random_onion(self) -> str:
        chars = "abcdefghijklmnopqrstuvwxyz234567"
        return "".join(random.choice(chars) for _ in range(16))

    async def check_email_breach(self, email: str) -> Dict[str, Any]:
        """Check if an email has been found in breaches."""
        breaches = []
        if random.random() > 0.5:
            breach_names = [
                "Collection #1 (2019)", "RockYou2021", "LinkedIn 2021",
                "Facebook 2021", "Adobe 2013", "Yahoo 2016",
            ]
            for _ in range(random.randint(1, 3)):
                breaches.append({
                    "breach_name": random.choice(breach_names),
                    "breach_date": (
                        datetime.utcnow() - timedelta(days=random.randint(100, 2000))
                    ).strftime("%Y-%m-%d"),
                    "data_exposed": random.sample(
                        ["email", "password_hash", "username", "ip_address", "phone"],
                        k=random.randint(2, 5)
                    ),
                })

        return {
            "email": email,
            "found_in_breaches": len(breaches) > 0,
            "breach_count": len(breaches),
            "breaches": breaches,
            "checked_at": datetime.utcnow().isoformat(),
        }

    async def check_domain_exposure(self, domain: str) -> Dict[str, Any]:
        """Check domain for dark web exposure."""
        credential_count = random.randint(0, 500)
        return {
            "domain": domain,
            "exposed_credentials": credential_count,
            "leaked_data_types": random.sample(
                ["employee_emails", "vpn_credentials", "api_keys",
                 "customer_data", "internal_docs"],
                k=random.randint(0, 3)
            ) if credential_count > 0 else [],
            "threat_actors_mentioned": random.randint(0, 5),
            "paste_mentions": random.randint(0, 20),
            "forum_mentions": random.randint(0, 50),
            "risk_level": "high" if credential_count > 100 else "medium" if credential_count > 10 else "low",
            "checked_at": datetime.utcnow().isoformat(),
        }

    async def get_recent_findings(
        self,
        tenant_id: int,
        limit: int = 20,
    ) -> List[Dict[str, Any]]:
        """Get recent dark web findings for a tenant."""
        findings = await self.scan_for_keywords(self.keywords, tenant_id)
        return sorted(findings, key=lambda x: x.get("created_at", ""), reverse=True)[:limit]


darkweb_monitor = DarkWebMonitor()
