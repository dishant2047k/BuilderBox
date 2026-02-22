"""
Step 1+2: Accept raw idea → return structured JSON analysis.
Uses LangChain LCEL (pipe syntax).
"""
import json
from langchain_core.output_parsers import JsonOutputParser
from langchain_core.runnables import RunnablePassthrough

from prompts.idea_prompts import idea_analysis_prompt
from utils.llm_factory import get_llm


def run_idea_chain(idea: str, student_class: int, idea_type: str) -> dict:
    """
    Returns a structured dict with problem_statement, target_user,
    core_features, revenue_model, five_day_plan, idea_score, idea_summary.
    """
    llm = get_llm()
    parser = JsonOutputParser()

    # LCEL chain: prompt | llm | parse JSON
    chain = idea_analysis_prompt | llm | parser

    result = chain.invoke({
        "idea": idea,
        "student_class": str(student_class),
        "idea_type": idea_type,
    })

    return result
