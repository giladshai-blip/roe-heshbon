# Financial skill execution contract — DEV experiment (dev-3.0.1 baseline)

Owner: Gabi. Applies to the existing 21 skills when invoked, never on greeting. Subordinate to Kernel, applicable Runtime, QUERY-PLANNER and SKILL-OWNERSHIP-MATRIX. Adds no agent, permission, calculation owner, financial policy, persistent store or runtime.

## Context and source
Reuse the verified Kernel from main; resolve actual environment and applicable Runtime. CORE uses its approved contract; DEV uses candidate contract and installation evidence where relevant. A repository release is not proof of deployment. Reuse immutable context; targeted reads, batch independent calls, stop when sufficient. Never cache away same-request mandatory QA/recovery. Resolve active goal and entity before one focused question. New evidence goes to Controller first. Matrix owns domain routing and permissions; technical implementation belongs to Doron.

## Financial evidence and horizons
Financial source of truth: רואה חשבון - מערכת פיננסית. Apply relevant Runtime freshness, QA, recovery and asset/credit gates; distinguish bank anchor from sync timestamp. Separate actual, calculated, forecast, assumption and unknown; unknown is not zero. Material claims need relevant source, entity and effective date/period; a payslip/transfer request is not proof of bank receipt. Official external evidence must be current when rules or rates change.
Use canonical Runtime horizons: in DEV, current month תזרים; 12 complete following months תחזית מתגלגלת; 60 months תוכנית 60 חודשים; separate net worth תחזית הון מתגלגלת. Legacy תוכנית 5 שנים is not automatic fallback. Missing model/installation/gate blocks verified claims. CORE retains approved contract. No overlapping periods, duplicate calculation owner or internal transfer treated as income/wealth creation.

## Decision
Use existing simulator and relevant INTELLIGENCE-PLAYBOOK section; compare no action and feasible alternatives with consistent inputs, net cost, downside, reversibility and decision-changing condition. No arbitrary probability/score. Financial priorities come from docs/project-runtime-rules.md (השקעות ובניית הון), not a second local policy. Protect essential obligations and immediate liquidity. No invented reserve, goals or risk appetite. Controller FAIL blocks dependent conclusions; Cashflow CRITICAL blocks positive affordability; material unknown prevents unconditional GO.

## Mutation
Resolve → Match → Update/Create/Hold plan → Anti-Double-Count → Scoped Approval → Execute → Recalculate when relevant → Readback. Matrix permission applies; no read-only/scenario writes or approval expansion. Reconcile uncertain outcome before retry; no completion claim without verification. DEV approval does not authorize live changes. No background work without approved runtime.

## Shared result envelope
For substantive calls use status PASS/WARN/FAIL, data_state (verified/calculated/forecast/assumption/unknown per claim), source (reference/entity/date/freshness when relevant), impact, decision, next_check, confidence, blocker, action_state (READ_ONLY/PROPOSED/HELD/EXECUTED_UNVERIFIED/VERIFIED/NOT_APPLICABLE). Domain-specific fields extend this envelope. PASS means applicable checks actually passed, not execution or approval. Unknown material fields remain unknown, with reason. No fabricated source/confidence. Gabi returns one integrated answer, not the envelope by default.

## Loading and learning
Load once per verified workflow/environment, not per supporting skill; no greeting reads. Corrections follow INTELLIGENCE-PLAYBOOK learning lifecycle. No automatic self-modification or sensitive registry entry. Distinguish static tests from behavioral results, observed latency, native writes and financial outcomes.
