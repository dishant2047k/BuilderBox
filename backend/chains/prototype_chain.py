"""
Step 4: Generate a fully self-contained, runnable HTML prototype.
Returns { html: str, filename: str, idea_type: str }
"""
from langchain_core.output_parsers import StrOutputParser
from prompts.prototype_prompts import WEBSITE_PROMPT, AI_TOOL_PROMPT, MARKETPLACE_PROMPT
from utils.llm_factory import get_llm

PROMPT_MAP = {
    "App or Website": WEBSITE_PROMPT,
    "AI Tool":        AI_TOOL_PROMPT,
    "Marketplace":    MARKETPLACE_PROMPT,
}

def run_prototype_chain(
    idea_type: str,
    idea: str,
    problem_statement: str,
    target_user: str,
    core_features: list,
    revenue_model: str,
) -> dict:
    prompt = PROMPT_MAP.get(idea_type)
    if not prompt:
        raise ValueError(f"Unknown idea_type: {idea_type}")

    llm = get_llm()
    chain = prompt | llm | StrOutputParser()
    features_str = "\n".join(f"- {f}" for f in core_features)

    raw = chain.invoke({
        "idea": idea,
        "problem_statement": problem_statement,
        "target_user": target_user,
        "core_features": features_str,
        "revenue_model": revenue_model,
    })

    html = _extract_html(raw)

    return {
        "idea_type": idea_type,
        "html":      html,
        "filename":  "prototype.html",
        "language":  "html",
        # legacy fields
        "code":      html,
    }


def _extract_html(text: str) -> str:
    """Extract clean HTML from LLM output, stripping markdown fences."""
    text = text.strip()
    # Remove ```html ... ``` fences
    if text.startswith("```"):
        lines = text.splitlines()
        lines = lines[1:]  # drop opening fence
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    # Ensure it starts at <!DOCTYPE
    if "<!DOCTYPE" in text:
        text = text[text.index("<!DOCTYPE"):]
    return text
