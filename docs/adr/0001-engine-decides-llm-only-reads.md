# The rules engine decides; the LLM only reads

A **Verdict** about university admission has to be repeatable, auditable and tied to a **Source**, while free-tier LLMs can be wrong, change without notice and hit rate limits. So the LLM only turns free text into a **Profile** (closed enums, then normalized in code) and never sees the **Requirements**; a pure, deterministic engine computes every **Verdict** and **Reason**, and the same engine runs in the browser, so the form keeps working when the AI is unavailable.

## Considered Options

- Let the LLM answer eligibility directly from the requirements in its prompt: rejected, because the answer could not be traced to a rule, could differ between calls, and would stop working whenever the free tier is rate-limited.
