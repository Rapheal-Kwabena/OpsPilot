import time
from datetime import datetime
from typing import Optional
from app.db import get_db
from app.agents.finance import FinanceAgent
from app.agents.support import SupportAgent
from app.agents.analytics import AnalyticsAgent
from app.agents.scheduler import SchedulerAgent
from app.services.classifier import classify_content, get_agent_for_content_type


def create_workflow(user_id: str, filename: str, content: str) -> dict:
    db = get_db()
    content_type = classify_content(content)

    workflow = {
        "user_id": user_id,
        "filename": filename,
        "content": content,
        "content_type": str(content_type),
        "status": "pending",
        "created_at": datetime.utcnow().isoformat(),
    }

    response = db.table("workflows").insert(workflow).execute()
    return response.data[0] if response.data else None


def get_workflows(user_id: str) -> list:
    db = get_db()
    response = (
        db.table("workflows")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return response.data


def get_workflow(workflow_id: str, user_id: str) -> dict:
    db = get_db()
    response = (
        db.table("workflows")
        .select("*")
        .eq("id", workflow_id)
        .eq("user_id", user_id)
        .execute()
    )
    return response.data[0] if response.data else None


def process_workflow(workflow_id: str) -> None:
    """Run AI agent processing — intended to run in a BackgroundTask."""
    db = get_db()

    try:
        # Fetch workflow
        row = db.table("workflows").select("*").eq("id", workflow_id).execute()
        if not row.data:
            return
        workflow = row.data[0]

        # Mark as processing
        db.table("workflows").update({"status": "processing"}).eq("id", workflow_id).execute()

        # Resolve agent
        agent_name = get_agent_for_content_type(workflow["content_type"])
        if agent_name == "Finance Agent":
            agent = FinanceAgent()
        elif agent_name == "Support Agent":
            agent = SupportAgent()
        elif agent_name == "Scheduler Agent":
            agent = SchedulerAgent()
        else:
            agent = AnalyticsAgent()

        start_time = time.time()
        result_data = agent.process(workflow["content"])
        processing_time = time.time() - start_time

        # Persist result
        result = {
            "workflow_id": workflow_id,
            "agent": agent_name,
            "result": result_data,
            "processing_time": processing_time,
            "created_at": datetime.utcnow().isoformat(),
        }
        db.table("workflow_results").insert(result).execute()

        # Update workflow as completed
        db.table("workflows").update({
            "status": "completed",
            "processing_time": processing_time,
        }).eq("id", workflow_id).execute()

    except Exception as e:
        # Mark as failed so the UI can show it
        db.table("workflows").update({
            "status": "failed",
            "processing_time": None,
        }).eq("id", workflow_id).execute()
        print(f"[process_workflow] Error for {workflow_id}: {e}")


def get_workflow_result(workflow_id: str) -> Optional[dict]:
    db = get_db()
    response = (
        db.table("workflow_results")
        .select("*")
        .eq("workflow_id", workflow_id)
        .execute()
    )
    return response.data[0] if response.data else None


def delete_workflow(workflow_id: str, user_id: str) -> bool:
    """Delete a workflow and its result. Returns True if deleted."""
    db = get_db()

    # Verify ownership
    existing = (
        db.table("workflows")
        .select("id")
        .eq("id", workflow_id)
        .eq("user_id", user_id)
        .execute()
    )
    if not existing.data:
        return False

    db.table("workflow_results").delete().eq("workflow_id", workflow_id).execute()
    db.table("workflows").delete().eq("id", workflow_id).execute()
    return True


def get_workflow_stats(user_id: str) -> dict:
    """Return aggregate counts per status for the given user."""
    db = get_db()
    response = (
        db.table("workflows")
        .select("status")
        .eq("user_id", user_id)
        .execute()
    )
    rows = response.data or []
    stats = {"total": len(rows), "completed": 0, "processing": 0, "pending": 0, "failed": 0}
    for row in rows:
        s = row.get("status", "")
        if s in stats:
            stats[s] += 1
    return stats


def clear_all_workflows(user_id: str) -> None:
    """Delete all workflows for a user. Triggers cascading delete on workflow_results."""
    db = get_db()
    db.table("workflows").delete().eq("user_id", user_id).execute()

