"""
Third-EYE-AI-SOC SOAR Playbook Executor
"""
from backend.agents.soar_agent import soar_agent
from typing import Dict, Any

async def execute_playbook(playbook_id: str, trigger_data: Dict[str, Any], tenant_id: int, dry_run: bool = False) -> Dict[str, Any]:
    return await soar_agent.execute_playbook(playbook_id, trigger_data, tenant_id, dry_run)

def get_playbooks():
    return soar_agent.get_available_playbooks()
