# Vectr

Vectr is a project tracker for personal boards and small teams. Create an account, start a private project and invite a teammate when you need to share it. The app serves React and a same-origin Express API from one Node process. SQLite stores the workspace on disk.

## Run locally

Use Node.js 22.18 or later and npm. Node 22 may print an experimental SQLite warning. No database service, API key or environment file is required.

```sh
npm ci
npm run dev
```

Open [Vectr](http://127.0.0.1:3000) and choose **Create account**. Use a password of 12–256 characters. The old preview used temporary demo accounts. Register a new one for this version. Use the same browser hostname each time so the session cookie is available.

To run the compiled app, stop the dev server and run these commands.

```sh
npm run build
npm start
```

[Health check](http://127.0.0.1:3000/api/health) should return `"status":"ok"`. Use npm and `package-lock.json` for this release. The older Bun lockfile and the Prisma schema are reference material.

## First project

1. Choose **Create project**. The project key becomes the prefix of each issue number.
2. Choose **Add issue** on Board. A new issue starts in To do. If you selected an open sprint, **Add issue** uses that sprint. Otherwise the default is the active sprint, if any. You can change the destination to **Backlog** or **To do (no sprint)**.
3. Open **Members** to create a link. Share it directly with the intended person. The first new member to redeem it gets edit access. The link expires after 24 hours. Generating a new link or removing a member cancels the previous open invitation. A link to `127.0.0.1` works only on the same computer. Test with a private browser window or a second browser profile.
4. Use **Backlog** to create, start or finish a sprint. Work without a sprint is listed under **Backlog & unscheduled**, including cards already on Board. Use the sprint dropdown on a row to plan it. Moving an issue to Backlog clears its sprint. Finishing a sprint keeps its issues and their statuses.
5. Use **Roadmap** to create an epic. Link issues to it from the issue editor. Use **Reports** for completed points, open bugs, issue status and sprint progress calculated from current project data.

Owners manage invitations and membership. All members can create, edit and delete issues, add comments and HTTPS links, and manage sprints and epics. Deleting an issue also removes its history, links and comments. Removing a member unassigns their issues. The app refreshes the project when the window regains focus and every 30 seconds while visible. Reopen an issue to see new comments from teammates. Concurrent changes to the same field use the latest save.

## Working with issues

- Drag a card to another column, or use its status menu on a phone or with a keyboard. Swipe across columns on a phone or choose **List** to scroll through all statuses vertically. Vectr remembers the view on this browser.
- Press `/` to search Board or Backlog. Combine keywords with filters such as `type:bug priority:high status:in-progress label:api assignee:me`. Escape clears the search.
- Select a member’s initials or use **Filter** to narrow the board. Use the menu on a column to sort it. The banner counts all issues in the selected sprint or project, including any backlog items. Search and assignee filters only change the visible cards.
- Backlog CSV exports matching unscheduled work. Duplicating an issue opens an editable copy in the backlog without its comments, history or links. The API explorer shows read-only requests for the signed-in account.

Illustrations and fonts are served locally. The sign-in slideshow has previous, next and pause controls. It starts paused when the device requests reduced motion.

## Configuration

Copy `.env.example` to `.env` only if changing defaults. The server reads environment variables at startup.

| Setting | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Listen locally. The Docker image listens on `0.0.0.0` inside the container. |
| `PORT` | `3000` | HTTP port |
| `VECTR_DB` | `data/vectr.sqlite` | SQLite file on a persistent writable local disk, outside public assets |
| `SECURE_COOKIES` | `false` | Set to `true` behind HTTPS |

## Verification

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:browser
npm audit
```

The browser test starts the compiled app with an in-memory database on `127.0.0.1:3198`. It uses synthetic accounts in independent Chromium contexts and saves screenshots to `data/screens/`. Tests also cover membership boundaries, identity after deletion, a database restart, backup restoration and project reports. Run the browser test after rebuilding.

## Docker

```sh
docker compose up --build -d
docker compose logs app
```

Compose binds port 3000 to the host loopback interface and persists `/app/data` in the `vectr_data` volume. Keep the volume across deployments. Avoid `docker compose down -v` unless you intend to discard the database. In a container, use `docker compose exec app node scripts/backup.mjs` to create a snapshot in the volume, then copy the snapshot off that host.

## Backups and restoration

Run `npm run backup` to create a timestamped SQLite snapshot under `data/backups/`. Pass an alternative destination with `npm run backup -- /path/to/backups`. The script verifies SQLite integrity and removes sessions and outstanding invitations from the snapshot. Backups still contain account and project data. Restrict access and store a protected copy off the app host.

To restore, stop the server. Keep the current database and its sidecar files together for rollback. Copy a snapshot to a **new** file path on the persistent disk and set `VECTR_DB` to that path. Restart, sign in again, verify projects and comments, and issue fresh invitations. Test the restore on a separate instance before relying on the backup.

## Rollout

Start with a few personal projects, then one team on a single instance. For remote access, use a persistent disk, HTTPS and a restricted pilot URL. Registration is open to anyone who can reach the app. A private project limits who sees project data. It does not limit account creation.

Before a broader public release, add verified email and account recovery, configure per-client abuse controls at the hosting edge, schedule off-host backups, and check monitoring and restore procedures. The built-in sign-in and registration throttle uses the connection address, so users behind a reverse proxy can share its limit. Load-test the expected workspace size before expanding. The current API loads the whole selected project and the deployment assumes one writable database. Shared hosting with an ephemeral disk will lose data on replacement.

Google sign-in, email notifications, binary file uploads and live push updates are outside this release. Share HTTPS links to files hosted elsewhere. See [the launch checklist](LAUNCH.md) for the pilot plan and UI review.

## License

MIT. See [LICENSE](LICENSE).
