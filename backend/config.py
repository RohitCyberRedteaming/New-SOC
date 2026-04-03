"""
Third-EYE-AI-SOC Configuration Management
"""
import os
from pydantic_settings import BaseSettings
from typing import Optional, List
from functools import lru_cache


class Settings(BaseSettings):
    # App
    APP_NAME: str = "Third-EYE-AI-SOC"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "production"

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Security
    SECRET_KEY: str = os.environ.get("SECRET_KEY", "third-eye-soc-super-secret-key-change-in-production-2024")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Database
    DATABASE_URL: str = os.environ.get("DATABASE_URL", "sqlite:///./third_eye_soc.db")

    # Redis
    REDIS_URL: str = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

    # AI / OpenAI
    OPENAI_API_KEY: str = os.environ.get("OPENAI_API_KEY", "sk-demo-key")
    OPENAI_MODEL: str = "gpt-4-turbo"
    ANTHROPIC_API_KEY: str = os.environ.get("ANTHROPIC_API_KEY", "")

    # SIEM Integrations
    QRADAR_URL: str = os.environ.get("QRADAR_URL", "https://qradar.local")
    QRADAR_TOKEN: str = os.environ.get("QRADAR_TOKEN", "")
    SPLUNK_URL: str = os.environ.get("SPLUNK_URL", "https://splunk.local:8089")
    SPLUNK_TOKEN: str = os.environ.get("SPLUNK_TOKEN", "")
    SENTINEL_WORKSPACE_ID: str = os.environ.get("SENTINEL_WORKSPACE_ID", "")
    SENTINEL_SHARED_KEY: str = os.environ.get("SENTINEL_SHARED_KEY", "")

    # Threat Intelligence
    VIRUSTOTAL_API_KEY: str = os.environ.get("VIRUSTOTAL_API_KEY", "")
    SHODAN_API_KEY: str = os.environ.get("SHODAN_API_KEY", "")
    ABUSEIPDB_API_KEY: str = os.environ.get("ABUSEIPDB_API_KEY", "")
    OTXALIENLAB_API_KEY: str = os.environ.get("OTXALIENLAB_API_KEY", "")

    # Dark Web
    TOR_PROXY: str = os.environ.get("TOR_PROXY", "socks5://127.0.0.1:9050")
    DARKWEB_MONITOR_KEYWORDS: List[str] = ["breach", "leak", "credential", "ransomware"]

    # SOAR
    JIRA_URL: str = os.environ.get("JIRA_URL", "https://jira.local")
    JIRA_API_TOKEN: str = os.environ.get("JIRA_API_TOKEN", "")
    SERVICENOW_URL: str = os.environ.get("SERVICENOW_URL", "https://sn.local")
    PAGERDUTY_KEY: str = os.environ.get("PAGERDUTY_KEY", "")

    # EDR
    CROWDSTRIKE_CLIENT_ID: str = os.environ.get("CROWDSTRIKE_CLIENT_ID", "")
    CROWDSTRIKE_SECRET: str = os.environ.get("CROWDSTRIKE_SECRET", "")
    SENTINELONE_URL: str = os.environ.get("SENTINELONE_URL", "")
    SENTINELONE_TOKEN: str = os.environ.get("SENTINELONE_TOKEN", "")

    # Firewall
    PALO_ALTO_URL: str = os.environ.get("PALO_ALTO_URL", "https://palo-alto.local")
    PALO_ALTO_KEY: str = os.environ.get("PALO_ALTO_KEY", "")
    FORTINET_URL: str = os.environ.get("FORTINET_URL", "https://fortinet.local")
    FORTINET_TOKEN: str = os.environ.get("FORTINET_TOKEN", "")

    # Vector Store
    VECTOR_STORE_PATH: str = "./vector_store"
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"

    # Multi-Tenant
    TENANT_ISOLATION: bool = True
    MAX_TENANTS: int = 100

    # Compliance
    COMPLIANCE_FRAMEWORKS: List[str] = ["NIST", "ISO27001", "PCI-DSS", "HIPAA", "SOC2", "GDPR"]

    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_FILE: str = "./logs/third_eye_soc.log"
    AUDIT_LOG_FILE: str = "./logs/audit.log"

    # Rate Limiting
    RATE_LIMIT_PER_MINUTE: int = 100

    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173", "http://localhost:80", "*"]

    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
