# Branch hygiene — dry-run verification (2026-12-10)

Scope: inventory only, no deletion or release promotion. Branch deletion action unavailable in current connector. External dependencies on branch names and historical PR references were not exhaustively checked; candidate list is a review plan, not permission to delete automatically.

60 refs, 46 distinct tip SHAs. Proposed 13 redundant refs, 47 remaining refs, all 46 distinct tip SHAs retained. Keep current production and development refs and both December backup refs, open PR #48 and all current experiments. No history rewrite.

| Candidate ref | Retained identical ref | Tip SHA |
|---|---|---|
| backup/dev-agent-startup-20260915b | backup/dev-agent-startup-20260915 | 8fa3023ea17a38401b404df53b9b6f05f3cd9b22 |
| backup/dev-agent-startup-20260915c | backup/dev-agent-startup-20260915 | 8fa3023ea17a38401b404df53b9b6f05f3cd9b22 |
| codex/doron-end-to-end-optimization | backup/main-pre-cleanup-20260917 | 0643dc4eb650e06f65e455834751236183dc912a |
| dev-gabi-0.6-personal-learning | dev-gabi-0.6-adaptive | 0418fd7090aaaed278beb6a233b5cfd12011de81 |
| dev-gabi-0.6 | dev-gabi-0.6-adaptive | 0418fd7090aaaed278beb6a233b5cfd12011de81 |
| skill-pack-v1 | dev-skills | 4a011a08e2c75a11dc3fc744be2086f26501d21b |
| skills-dev | dev-skills | 4a011a08e2c75a11dc3fc744be2086f26501d21b |
| skills-dev-v1 | dev-skills | 4a011a08e2c75a11dc3fc744be2086f26501d21b |
| skills-pack-dev | dev-skills | 4a011a08e2c75a11dc3fc744be2086f26501d21b |
| skills-v1-from-dev | dev-skills | 4a011a08e2c75a11dc3fc744be2086f26501d21b |
| dev-v59-finalize-2 | dev-v59-finalize | 79d88a67f7fa8fb5a6baae93bbfe65187f09ebd5 |
| dev-v59-finalize-3 | dev-v59-finalize | 79d88a67f7fa8fb5a6baae93bbfe65187f09ebd5 |
| dev-v59-finalize-4 | dev-v59-finalize | 79d88a67f7fa8fb5a6baae93bbfe65187f09ebd5 |

## Executed dry-run assertions
- inventoryComplete: PASS
- allCandidatesPresent: PASS
- sameSha: PASS
- uniqueCandidates: PASS
- keepersRetained: PASS
- allDistinctCommitsRetained: PASS
- noProtected: PASS
- openPRPreserved: PASS
- criticalRefsPreserved: PASS
- mainUnchanged: PASS
- devUnchanged: PASS
- countConsistent: PASS

## Before actual removal
Check branch-name dependencies in repository instructions, workflows, external integrations and historical references; re-read tip SHA and open PR state; delete only approved redundant refs through an authorized GitHub branch deletion interface. Restore a removed ref by creating it at its recorded SHA. Repeat inventory and compare main/dev head SHAs after deletion. Actual deletion, restoration, post-deletion verification and end-to-end latency measurement NOT executed. Ref count reduction does not imply faster chat or smaller Git object storage.
