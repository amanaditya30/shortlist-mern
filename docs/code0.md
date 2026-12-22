# Code0 index observations

The extension's dist/indexer.js was run with Node and a temporary --data-dir. Each build targeted the local Git HEAD with the key shortlist. The counts below are from the build responses. Commit prefixes identify development snapshots before ZIP export.

| Snapshot | Files | Routes | Unresolved imports | Database accesses |
| --- | ---: | ---: | ---: | ---: |
| 45df2053cab1 | 7 | 0 | 0 | 0 |
| 59205c9a6516 | 7 | 4 | 0 | 0 |
| d55d75b74e49 | 10 | 4 | 1 | 0 |
| 402af58e6512 | 11 | 4 | 0 | 0 |
| b420f07a1b29 | 12 | 4 | 0 | 0 |

The catalog edges table resolved ./api and ../stages from src/main.jsx. The ./style.css edge had no target until the stylesheet was committed. The http_calls table included /api/applications in src/api.js. The method and ID suffix are supplied at runtime.
