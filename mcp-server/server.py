#!/usr/bin/env python3
"""
Third-EYE-AI-SOC MCP Server
Exposes SOC data as MCP tools for Claude/Cursor/Copilot
Run: python mcp-server/server.py

Install: pip install mcp httpx
"""
import sys
import os
import json
import asyncio
import logging
from typing import Any, Dict, List, Optional
from datetime import datetime

# Add project root to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    from mcp.server import Server
    from mcp.server.stdio import stdio_server
    from mcp import types
    MCP_AVAILABLE = True
except ImportError:
    MCP_AVAILABLE = False
    print("MCP not installed. Run: pip install mcp", file=sys.stderr)

import httpx

logger = logging.getLogger(__name__)

SOC_API_BASE = os.environ.get("SOC_API_URL", "http://localhost:8000")
SOC_TOKEN    = os.environ.get("SOC_MCP_TOKEN", "")  # Set after login

# ─────────────────────────────────────────────────────────────────────────────

async def soc_request(
    method: str,
    endpoint: str,
    data: Optional[Dict] = None,
    params: Optional[Dict] = None,
) -> Dict[str, Any]:
    """Make authenticated request to SOC API."""
    headers = {"Content-Type": "application/json"}
    if SOC_TOKEN:
        headers["Authorization"] = f"Bearer {SOC_TOKEN}"

    async with httpx.AsyncClient(timeout=30) as client:
        url = f"{SOC_API_BASE}{endpoint}"
        if method == "GET":
            resp = await client.get(url, headers=headers, params=params or {})
        elif method == "POST":
            resp = await client.post(url, headers=headers, json=data or {})
        elif method == "PATCH":
            resp = await client.patch(url, headers=headers, json=data or {})
        else:
            return {"error": f"Unsupported method: {method}"}

        if resp.status_code in (200, 201):
            return resp.json()
        else:
            return {"error": f"HTTP {resp.status_code}", "detail": resp.text[:300]}


# ─── MCP Server ───────────────────────────────────────────────────────────────

def create_server() -> "Server":
    if not MCP_AVAILABLE:
        raise RuntimeError("MCP package not installed")

    server = Server("third-eye-soc")

    # ── TOOL DEFINITIONS ──────────────────────────────────────────────────────

    @server.list_tools()
    async def list_tools() -> List[types.Tool]:
        return [
            types.Tool(
                name="soc_health",
                description="Check Third-EYE SOC platform health status",
                inputSchema={"type": "object", "properties": {}, "required": []},
            ),
            types.Tool(
                name="get_alerts",
                description="Get security alerts from the SOC. Filter by severity and status.",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "severity": {"type": "string", "enum": ["critical", "high", "medium", "low"], "description": "Filter by severity"},
                        "status": {"type": "string", "enum": ["new", "acknowledged", "investigating", "resolved"], "description": "Filter by status"},
                        "limit": {"type": "integer", "default": 20, "description": "Max alerts to return"},
                    },
                },
            ),
            types.Tool(
                name="get_alert_detail",
                description="Get full details of a specific alert including AI analysis, raw logs, and device chain",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "alert_id": {"type": "integer", "description": "Alert ID"},
                    },
                    "required": ["alert_id"],
                },
            ),
            types.Tool(
                name="investigate_alert",
                description="Trigger AI investigation on an alert. Returns IOC enrichment, MITRE mapping, verdict and recommendations.",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "alert_id": {"type": "integer", "description": "Alert ID to investigate"},
                    },
                    "required": ["alert_id"],
                },
            ),
            types.Tool(
                name="get_incidents",
                description="List security incidents with SLA status",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "status": {"type": "string", "enum": ["open", "in_progress", "contained", "closed"]},
                        "severity": {"type": "string", "enum": ["critical", "high", "medium", "low"]},
                        "limit": {"type": "integer", "default": 10},
                    },
                },
            ),
            types.Tool(
                name="create_incident",
                description="Create a new security incident",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "title": {"type": "string"},
                        "description": {"type": "string"},
                        "severity": {"type": "string", "enum": ["critical", "high", "medium", "low"]},
                        "alert_ids": {"type": "array", "items": {"type": "integer"}},
                    },
                    "required": ["title", "severity"],
                },
            ),
            types.Tool(
                name="enrich_ioc",
                description="Enrich an IOC (IP, domain, hash, URL) with threat intelligence from multiple sources",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "ioc": {"type": "string", "description": "IOC value to enrich"},
                        "type": {"type": "string", "enum": ["ip", "domain", "hash", "url", "email"]},
                    },
                    "required": ["ioc"],
                },
            ),
            types.Tool(
                name="get_ueba_profiles",
                description="Get high-risk user/entity behavior profiles with risk scores",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "limit": {"type": "integer", "default": 10},
                    },
                },
            ),
            types.Tool(
                name="get_darkweb_findings",
                description="Get dark web intelligence findings for your organization",
                inputSchema={"type": "object", "properties": {}, "required": []},
            ),
            types.Tool(
                name="check_domain_darkweb",
                description="Check if a domain appears in dark web breach data",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "domain": {"type": "string", "description": "Domain to check"},
                    },
                    "required": ["domain"],
                },
            ),
            types.Tool(
                name="get_compliance_status",
                description="Get compliance scores for all frameworks (NIST, ISO27001, PCI-DSS, HIPAA, SOC2, GDPR)",
                inputSchema={"type": "object", "properties": {}, "required": []},
            ),
            types.Tool(
                name="get_compliance_gaps",
                description="Get gap report for a specific compliance framework",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "framework": {"type": "string", "enum": ["NIST_CSF", "ISO27001", "PCI_DSS", "HIPAA", "SOC2", "GDPR"]},
                    },
                    "required": ["framework"],
                },
            ),
            types.Tool(
                name="execute_soar_playbook",
                description="Execute a SOAR playbook for automated incident response",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "playbook_id": {"type": "string", "enum": ["ransomware_response", "phishing_response", "brute_force_response", "data_exfiltration_response", "malware_response"]},
                        "trigger_data": {"type": "object", "description": "Alert/incident data to trigger playbook with"},
                        "dry_run": {"type": "boolean", "default": True},
                    },
                    "required": ["playbook_id"],
                },
            ),
            types.Tool(
                name="get_mitre_techniques",
                description="Get MITRE ATT&CK techniques or map alert text to techniques",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "technique_id": {"type": "string", "description": "Specific technique ID (e.g., T1059.001)"},
                        "map_text": {"type": "string", "description": "Free text to map to MITRE techniques"},
                    },
                },
            ),
            types.Tool(
                name="run_threat_hunt",
                description="Execute a threat hunt hypothesis",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "hypothesis_id": {"type": "string", "description": "Pre-built hypothesis ID"},
                        "custom_hypothesis": {"type": "string", "description": "Custom hunt hypothesis text"},
                    },
                },
            ),
            types.Tool(
                name="get_agent_status",
                description="Get status of all AI agents (Investigation, Triage, SOAR, UEBA, etc.)",
                inputSchema={"type": "object", "properties": {}, "required": []},
            ),
            types.Tool(
                name="toggle_agent",
                description="Enable or disable an AI agent",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "agent_name": {"type": "string", "enum": ["investigator", "triage", "soar", "ueba", "darkweb", "compliance", "threat_hunter", "auto_remediation"]},
                        "is_active": {"type": "boolean"},
                    },
                    "required": ["agent_name", "is_active"],
                },
            ),
            types.Tool(
                name="soc_chat",
                description="Chat with the Third-EYE AI SOC analyst for security analysis and recommendations",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "message": {"type": "string", "description": "Your security question or request"},
                        "context": {"type": "object", "description": "Optional context (alert data, incident info)"},
                    },
                    "required": ["message"],
                },
            ),
            types.Tool(
                name="get_llm_providers",
                description="Get status of configured free LLM providers",
                inputSchema={"type": "object", "properties": {}, "required": []},
            ),
            types.Tool(
                name="get_dashboard_summary",
                description="Get current SOC dashboard metrics and statistics",
                inputSchema={"type": "object", "properties": {}, "required": []},
            ),
        ]

    # ── TOOL HANDLERS ─────────────────────────────────────────────────────────

    @server.call_tool()
    async def call_tool(name: str, arguments: Dict[str, Any]) -> List[types.TextContent]:
        try:
            result = await _dispatch(name, arguments)
            return [types.TextContent(type="text", text=json.dumps(result, indent=2, default=str))]
        except Exception as e:
            error = {"error": str(e), "tool": name, "timestamp": datetime.utcnow().isoformat()}
            return [types.TextContent(type="text", text=json.dumps(error, indent=2))]

    async def _dispatch(name: str, args: Dict) -> Any:
        if name == "soc_health":
            return await soc_request("GET", "/api/health")

        elif name == "get_alerts":
            params = {k: v for k, v in args.items() if v is not None}
            return await soc_request("GET", "/api/alerts", params=params)

        elif name == "get_alert_detail":
            return await soc_request("GET", f"/api/alerts/{args['alert_id']}")

        elif name == "investigate_alert":
            return await soc_request("POST", f"/api/alerts/{args['alert_id']}/investigate")

        elif name == "get_incidents":
            params = {k: v for k, v in args.items() if v is not None}
            return await soc_request("GET", "/api/incidents", params=params)

        elif name == "create_incident":
            return await soc_request("POST", "/api/incidents", data=args)

        elif name == "enrich_ioc":
            return await soc_request("POST", "/api/threat-intel/enrich", data=args)

        elif name == "get_ueba_profiles":
            return await soc_request("GET", "/api/ueba/profiles", params={"limit": args.get("limit", 10)})

        elif name == "get_darkweb_findings":
            return await soc_request("GET", "/api/darkweb/findings")

        elif name == "check_domain_darkweb":
            return await soc_request("POST", "/api/darkweb/check-domain", data={"domain": args["domain"]})

        elif name == "get_compliance_status":
            return await soc_request("GET", "/api/compliance/frameworks")

        elif name == "get_compliance_gaps":
            fw = args["framework"]
            return await soc_request("GET", f"/api/compliance/{fw}/gap-report")

        elif name == "execute_soar_playbook":
            return await soc_request("POST", "/api/soar/execute", data=args)

        elif name == "get_mitre_techniques":
            if args.get("technique_id"):
                return await soc_request("GET", f"/api/mitre/techniques/{args['technique_id']}")
            elif args.get("map_text"):
                return await soc_request("POST", "/api/mitre/map", data={"description": args["map_text"]})
            else:
                return await soc_request("GET", "/api/mitre/tactics")

        elif name == "run_threat_hunt":
            if args.get("hypothesis_id"):
                return await soc_request("POST", "/api/threat-hunt/execute", data={"hypothesis_id": args["hypothesis_id"]})
            elif args.get("custom_hypothesis"):
                return await soc_request("POST", "/api/threat-hunt/custom", data={"hypothesis": args["custom_hypothesis"], "data_sources": ["SIEM", "EDR", "Firewall"]})
            else:
                return await soc_request("GET", "/api/threat-hunt/hypotheses")

        elif name == "get_agent_status":
            return await soc_request("GET", "/api/management/agents")

        elif name == "toggle_agent":
            return await soc_request("POST", "/api/management/agents/toggle", data=args)

        elif name == "soc_chat":
            return await soc_request("POST", "/api/chat", data={
                "message": args["message"],
                "context": args.get("context", {}),
                "session_id": f"mcp_{datetime.utcnow().strftime('%Y%m%d')}",
            })

        elif name == "get_llm_providers":
            return await soc_request("GET", "/api/llm/providers")

        elif name == "get_dashboard_summary":
            return await soc_request("GET", "/api/dashboard/summary")

        else:
            return {"error": f"Unknown tool: {name}"}

    return server


async def main():
    if not MCP_AVAILABLE:
        print("ERROR: MCP package required. Run: pip install mcp", file=sys.stderr)
        sys.exit(1)

    server = create_server()
    print(f"Third-EYE SOC MCP Server starting...", file=sys.stderr)
    print(f"Connected to SOC API: {SOC_API_BASE}", file=sys.stderr)

    async with stdio_server() as streams:
        await server.run(
            streams[0], streams[1],
            server.create_initialization_options()
        )


if __name__ == "__main__":
    asyncio.run(main())
