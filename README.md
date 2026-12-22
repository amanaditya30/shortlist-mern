# Shortlist

A single-user job application tracker for candidates juggling multiple hiring processes. Keep company names, roles, dates, stages and next steps together. Search by role or company and filter by stage to plan follow-ups.

![Shortlist dashboard with illustrative data](docs/dashboard.png)

## Run locally

Use Node.js 24 with npm and a running MongoDB server (tested with MongoDB 7). Run commands from the folder containing package.json. If you have Docker, you can start a local database with this optional command.

```sh
docker run -d --name shortlist-db -p 127.0.0.1:27017:27017 -v shortlist-data:/data/db mongo:7
```

For a different database, copy .env.example to .env and set MONGODB_URI including the database name. Keep credentials out of Git. Defaults use the local shortlist database and port 3000.

```sh
npm ci
npm run build
npm start
```

Open [Shortlist](http://127.0.0.1:3000). Rebuild after frontend edits and restart Node after backend changes.

## One-minute walkthrough

1. Click **Add application**, enter a company and role, choose Applied, and add a follow-up note. Save. The newest application dates appear first.
2. Use the pencil to read the note and move the application to Interview. Reload to confirm persistence.
3. Search for part of the company name and filter by Interview. The cards count the whole collection while the footer counts visible results.
4. Cancel a deletion to keep the application, then confirm deletion to remove it permanently. The screenshot uses fictional applications. A fresh database starts empty.

## Structure and data flow

React renders the dashboard and native dialog in src/main.jsx. src/api.js sends same-origin JSON requests. Node starts Express in server/index.js and serves Vite's dist folder. server/app.js accepts an injected MongoDB collection so tests can exercise the same handlers independently. stages.js shares the allowed stages between the UI and Zod validation. The MongoDB Node driver stores one document per application.

| Method and path | Success |
| --- | --- |
| GET /api/applications | 200 sorted list |
| POST /api/applications | 201 saved record |
| PUT /api/applications/:id | 200 updated record |
| DELETE /api/applications/:id | 204 empty response |

POST and PUT accept this shape. Omit _id from the body. Omitting notes clears them.

```json
{"company":"Pine","role":"Developer","applied":"2026-12-10","stage":"Interview","notes":"Prepare demo"}
```

Company and role require 1–90 trimmed characters. Notes allow 1,000. Stages are Applied, Interview, Offer and Closed. Invalid fields, dates and IDs return 400, missing records 404, oversized JSON 413 and database failures 503. Errors include an error message.

## Verification and limitations

Run `npm test` with local MongoDB running. For a remote test database set TEST_MONGODB_URI in the shell separately. Tests create and drop a uniquely named collection. The integration suite passed against MongoDB 7.0.14, covering malformed JSON, bad fields, creation, retrieval, update, direct database inspection, deletion and stale IDs. A separate Playwright smoke run in Chromium verified creation, editing, reload, combined search and filtering, and deletion at 375px width. Repeat manually with the walkthrough above.

Designed for local use. No accounts, access control, reminders or multi-user conflict detection. Keep the server on loopback. The client loads all rows, which suits a personal list. Duplicate entries are allowed for repeat applications.

## AI development and Code0

OpenAI Codex assisted with implementation, tests and documentation. The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) version 2.3.7 was installed via the VS Code CLI. The activities below used its bundled indexer directly from Node in a headless workspace. No Code0 chat or graphical session was used.

| Development activity | Code0 finding | Independent check and outcome |
| --- | --- | --- |
| Express route discovery | The initial catalog reported zero routes for variable paths. Explicit path literals raised the count to four. | Compared the route list with the four handlers and tested each HTTP method against MongoDB. |
| React dependency review | The import graph flagged one unresolved local edge from main.jsx to style.css while styling was unfinished. | Added the stylesheet, rebuilt with Vite and checked the dashboard in Chromium. The unresolved count fell to zero. |
| API and storage test planning | The catalog identified the client request path but reported zero database accesses despite the injected collection. | Inspected the driver calls and tested stored values directly after PUT. The database contained Interview and the list was empty after DELETE. |

The index is useful for navigation. Dynamic operations still need runtime checks. See [catalog observations](docs/code0.md).
