import re
from app.models.workflow import ContentType


def classify_content(content: str) -> str:
    content_lower = content.lower()

    # Finance/Invoice keywords
    if any(word in content_lower for word in ["invoice", "amount", "vendor", "bill", "payment", "total", "$", "€", "£"]):
        return ContentType.INVOICE

    # Support/Message keywords
    if any(word in content_lower for word in ["customer", "support", "help", "issue", "problem", "ticket", "complaint", "urgent"]):
        return ContentType.MESSAGE

    # Analytics/Report keywords
    if any(word in content_lower for word in ["report", "summary", "analysis", "data", "insight", "metric", "performance", "quarterly"]):
        return ContentType.REPORT

    # Scheduler/Task keywords
    if any(word in content_lower for word in ["task", "deadline", "todo", "schedule", "meeting", "reminder", "due date", "assign"]):
        return ContentType.TASK

    return ContentType.UNKNOWN


def get_agent_for_content_type(content_type: str) -> str:
    mapping = {
        ContentType.INVOICE: "Finance Agent",
        ContentType.MESSAGE: "Support Agent",
        ContentType.REPORT: "Analytics Agent",
        ContentType.TASK: "Scheduler Agent",
        ContentType.UNKNOWN: "Analytics Agent"
    }
    return mapping.get(content_type, "Analytics Agent")
