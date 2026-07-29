# [SPEC] Autonomous Builder PRD — the contract the `!build` Brain conforms to

> This is the **living spec** every `!build` PRD must follow (not a one-off doc). The Brain emits a PRD
> in the machine schema at the bottom; the builder grades **each module on its OWN unit tests** and runs
> the **E2E validation as a separate final stage** — never applies the system-level criteria to a single
> module. See `plan_coding_qa_system.md` for how the loop consumes it.

## 1. System Architecture & Context Matrix
Before the agent writes a single line of code, it needs the environment boundaries.
* **Target Tech Stack:** (e.g., Python 3.11, FastAPI, Pytest)
* **System Boundaries:** (What external APIs, databases, or existing repositories is this code interacting with?)
* **Global Definition of Done (DoD):** (e.g., "All unit tests pass, coverage > 90%, passes linting, successfully starts locally without fatal errors.")

## 2. The Execution Graph (Task Dependencies)
An autonomous system needs to know *what to build first*. 
* **What to write:** A sequential or dependency-mapped list of the modules. 
* *Example:* `Module A (Database Schema)` -> `Module B (CRUD Endpoints)` -> `Module C (Data Aggregation Logic)`. The system is strictly forbidden from starting Module B until Module A's checkpoint is validated.

## 3. Granular Task Specifications (The Repeatable Module Block)
This replaces standard User Stories. Every single small part of the system must have its own dedicated block following this exact structure:

### Module `[X]`: `[Name of specific function/component]`
* **Objective:** 1-sentence description of what this specific component does.
* **Inputs:** Exact data structures expected (e.g., `JSON payload containing {"user_id": string, "timestamp": float}`).
* **Outputs:** Exact data structures returned.
* **Step-by-Step Logic Breakdown:**
    1.  Parse incoming JSON.
    2.  Validate payload against schema.
    3.  Compute `X` using `Y` algorithm.
    4.  Return structured response.
* **Unit Tests Required:** * List specific test cases the agent must generate and pass *before* calling this task complete. (e.g., "Test: Reject payload if `user_id` is null", "Test: Correctly compute algorithm on valid data").
* **Checkpoint & State Validation:** * How does the system physically verify this is working? (e.g., "Agent must execute `pytest test_module_x.py` and receive a `0` exit code. Agent must verify output schema matches `models.py`").
* **System Integration (How it fits):** * What downstream component relies on this? (e.g., "The output of this function feeds directly into the Data Aggregation pipeline. Must mock the downstream API to verify the handshake works.")

## 4. Integration & E2E Validation (The Macro Checkpoint)
Once all micro-tasks are validated, how does the autonomous builder prove the *entire* system works together?
* **What to write:** End-to-End (E2E) testing pathways. 
* *Example:* "Agent must spin up the local server, fire a complete mock payload at the primary ingestion endpoint, and assert that the database successfully recorded the parsed data."

## 5. Error Handling & Auto-Recovery Protocols
Autonomous agents get stuck. You must define what happens when a test fails.
* **What to write:** Fallback instructions.
* *Example:* "If `pytest` fails on Module C more than 3 consecutive times, agent must rollback to the last passing state, log the error trace to `debug.log`, and halt execution for human review."

---

## The Golden Rules for Autonomous Builder PRDs

| Rule | How to apply it |
| :--- | :--- |
| **Deterministic over Descriptive** | Never use subjective terms like "optimize" or "make it fast". Use absolute constraints: "Function must execute in < 200 ms." |
| **Test-Driven Execution (TDD)** | The agent must write the test *first* based on the PRD requirements, watch it fail, write the code, and then verify the pass. The test is the ultimate source of truth. |
| **Zero Assumptions** | Explicitly define data types, error codes, and library versions. If you don't define the schema, the agent will hallucinate one. |
| **Mandatory State Logging** | The agent must output a log at every checkpoint confirming completion of a micro-task before moving to the next node in the execution graph. |

---

## Machine schema (what the Brain emits — `agents/schemas.py:PRD`)

The Brain produces this JSON; the build loop consumes it. Each section above maps 1:1:

| PRD.md section | JSON field |
| :--- | :--- |
| §1 Context Matrix | `context: { tech_stack, boundaries, global_dod }` |
| §2 Execution Graph | `segments[]` order + each `segment.depends_on[]` |
| §3 Granular Module Block | `segments[].{ name, objective, inputs, outputs, logic_steps[], unit_tests[], checkpoint, integration }` |
| §4 E2E Validation | `e2e_validation[]` (run as a final stage, after all modules pass) |
| §5 Error/Recovery | the loop's per-segment budget → `blocked` for human (`!comment`/`!retry-build`) |

**Grading rule (the whole point):** a segment is approved against **its own `unit_tests`** only. The
`e2e_validation` criteria are checked **once, at the end**, as a dedicated E2E segment — never against an
individual module.