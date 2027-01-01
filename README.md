# <img src="src/art/vectr.svg" width="36" alt=""> Vectr

**Self-hosted issue tracking for solo projects and small teams.** Plan sprints on a Kanban board, see your assignments across projects and keep your data in SQLite.

**[Try the live demo](https://ajayvrsn.github.io/Project-Vectr/)** · [Run locally](#run-locally) · [Docker](#docker) · [Screenshots](#screenshots) · [MIT](LICENSE)

No sign-up needed. Move **Fix offline map tiles** to **Done** in Trail Atlas, then open **Reports** to see the sprint totals change. Edits stay in your tab. Choose **Reset** to restore the sample projects.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/board-dark.png">
  <img src="docs/images/board.png" alt="Trail Atlas sprint board with eight issues across To do, In progress, In review and Done. Each card shows its owner, story points and status.">
</picture>

## Run locally

You need Git, Node.js 22.18 or later and npm. No separate database service, API key or environment file is required.

```sh
git clone https://github.com/ajayvrsn/Project-Vectr.git
cd Project-Vectr
npm ci
npm run dev
```

Open [Vectr](http://127.0.0.1:3000), choose **Create account** and [start a private project](#first-project). Use a password of 12–256 characters. Keep the same browser hostname so the session cookie stays available.

## Screenshots

Compare planned and completed story points in **Reports**. On your phone, open **My Work** to update issues across projects. These screenshots use sample data.

<p align="center">
  <a href="docs/images/reports.png"><img src="docs/images/reports.png" width="77%" alt="Trail Atlas report with issues by status and completed versus planned points for four sprints"></a>
  <a href="docs/images/my-work-mobile.png"><img src="docs/images/my-work-mobile.png" width="21%" alt="My Work in dark mode on a phone, with tasks from Trail Atlas and Field Notes grouped by status"></a>
</p>

View full size · [Light board](docs/images/board.png) · [Dark board](docs/images/board-dark.png) · [Reports](docs/images/reports.png) · [My Work](docs/images/my-work-mobile.png)

## First project

When you create a project in an empty account, the board walks you through adding an issue and moving it to **In progress**. Choose **Dismiss setup guide** to hide it earlier. The guide remembers your progress in this browser and skips projects you join by invitation.

1. Choose **Create project**. The project key becomes the prefix of each issue number.
2. Choose **Add issue** on Board. A new issue starts in To do. If you selected an open sprint, **Add issue** uses that sprint. Otherwise the default is the active sprint, if any. You can change the destination to **Backlog** or **To do (no sprint)**.
3. Open **Members** to create a link. Share it directly with the intended person. The first new member to redeem it gets edit access. The link expires after 24 hours. Generating a new link or removing a member cancels the previous open invitation. A link to `127.0.0.1` works only on the same computer. Test with a private browser window or a second browser profile.
4. Use **Backlog** to create, start or finish a sprint. Work without a sprint is listed under **Backlog & unscheduled**, including cards already on Board. Use the sprint dropdown on a row to plan it. Moving an issue to Backlog clears its sprint. Finishing a sprint keeps its issues and their statuses.
5. Use **Roadmap** to create an epic. Link issues to it from the issue editor. Use **Reports** for completed points, open bugs, issue status and sprint progress calculated from current project data.

Owners manage invitations and membership. All members can create and edit issues, add comments and HTTPS links, and manage sprints and epics. Removing a member unassigns their issues. The app refreshes the project when the window regains focus and every 30 seconds while visible. Reopen an issue to see new comments from teammates. Concurrent changes to the same field use the latest save.

### Trash and restore

Choose **Move issue to Trash** in the issue drawer. The issue disappears from boards, search, direct links and reports. Any current project member can open **Trash** and restore it with the original key, status, sprint, comments, links and history. If its assignee has left the project, it returns unassigned.

Trash has no automatic expiry. Only the project owner can choose **Delete forever**. This removes the issue from the live database. Earlier backups can still contain it. Issues deleted before this feature was installed cannot be recovered from Trash.

## Working with issues

- Open **Quick search** from the top bar or press `Ctrl+K` (`Cmd+K` on Mac). Find a project by name or key, search issue titles, keys and descriptions across your projects, or run an action. Use the arrow keys and Enter to choose, or Escape to close. The first 25 matching issues are shown. Type more to narrow the list.
- Open an issue and choose **Copy link** to share a direct address such as `/#issue=MAP-101`. If the browser blocks clipboard access, copy the selected address manually. Recipients sign in to the same Vectr installation and need existing project access. Invite new teammates from **Members** first. A localhost link only works on your computer. Sharing is disabled in the interactive demo because edits stay in one tab.
- Drag a card to another column, or use its status menu on a phone or with a keyboard. Swipe across columns on a phone or choose **List** to scroll through all statuses vertically. Vectr remembers the view on this browser.
- Open **My Work** to see your assignments across all projects. **Open** includes backlog items. **High priority** shows unfinished issues marked High or Highest. **Done** shows completed assignments. Filter by project or sort within each status. The banner always counts all your assignments.
- Change status directly in **My Work**, open a title to edit the issue, or choose a project name to visit its board. **Create issue** uses the project in the top bar and defaults to assigning you.
- Press `/` to search My Work, Board or Backlog. Combine keywords with filters such as `type:bug priority:high status:in-progress label:api assignee:me`. Escape clears the search.
- Select a member’s initials or use **Filter** to narrow the board. Use the menu on a column to sort it. The banner counts all issues in the selected sprint or project, including any backlog items. Search and assignee filters only change the visible cards.
- Backlog CSV exports matching unscheduled work. Duplicating an issue opens an editable copy in the backlog without its comments, history or links. The API explorer shows read-only requests for the signed-in account.

Illustrations and fonts are served locally. The sign-in slideshow has previous, next and pause controls. It starts paused when the device requests reduced motion.

## Configuration

One Node process serves the React app and Express API. SQLite stores your workspace on disk. Node 22 may print an experimental SQLite warning. If you used a temporary account in the original preview, register a new one.

Copy `.env.example` to `.env` only if changing defaults. The server reads environment variables at startup.

| Setting | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Listen locally. The Docker image listens on `0.0.0.0` inside the container. |
| `PORT` | `3000` | HTTP port |
| `VECTR_DB` | `data/vectr.sqlite` | SQLite file on a persistent writable local disk, outside public assets |
| `SECURE_COOKIES` | `false` | Set to `true` behind HTTPS |
| `MAIL_MODE` | `off` | Use `preview` for local testing or `smtp` for a hosted workspace |
| `REGISTRATION_MODE` | `open` | Set to `beta` to limit new accounts to approved email addresses |
| `BETA_EMAILS` | Empty | Comma-separated addresses approved for beta registration |

## Private beta

The server operator manages signups. Configure [hosted email delivery](#enable-delivery-on-a-hosted-site) first. Then add both settings to the host's secret manager or an untracked `.env` file. Replace the examples with your testers’ email addresses.

```dotenv
REGISTRATION_MODE=beta
BETA_EMAILS=avery@example.org,river@example.org
```

Restart the server after changing the list. With Docker Compose, run `docker compose up --build -d`. Confirm that **Private beta** appears on the sign-in page.

- Approval applies to new accounts. Vectr trims spaces and ignores case. Each address, including a plus alias, must match a complete entry. Beta mode requires a valid, nonempty list and email verification.
- A project invite still requires an account. Approving an email grants no project membership. Send a separate invitation from **Members**.
- Removing an address preserves the existing account, sessions and password recovery. To remove project access, use **Members**. To reopen signups, set `REGISTRATION_MODE=open`, clear `BETA_EMAILS` and restart.

For a local test, use the sample settings above with `npm run dev:mail` and follow the [preview instructions](#test-locally-without-delivering-email). Try an unlisted address first. Then register as `avery@example.org` and open the verification link from the preview inbox. Keep real tester addresses out of source control.

## Account recovery and email verification

The default `off` setting preserves local sign-in without mail. It disables reset requests and allows unverified accounts into the workspace. Enabling mail requires verification for **all accounts**, including existing users. Confirm the sender works before enabling it on an existing site.

### Test locally without delivering email

1. Stop any server already using port 3000 and run `npm run dev:mail` with the default local settings. Open [Vectr](http://127.0.0.1:3000).
2. Register a test account. In the project directory, open the newest text file in `data/mail-preview/`. Copy the full link into your browser and select **Verify email**. If you use a different browser, sign in with the same account first.
3. Sign out, choose **Forgot password?** and request a link. Open the latest reset message, choose a new password, then sign in again.

Preview runs on the loopback interface in a non-production process. It uses a separate session cookie and `data/preview.sqlite` so the usual accounts and projects stay separate. The test suite uses an in-memory database. Treat the preview text files as private. They contain working local links and remain on disk until removed. Use test addresses and passwords only.

### Enable delivery on a hosted site

Use Node 22.18 or newer, HTTPS and a persistent database. Configure the following settings in your host's secret manager or a local, untracked `.env` file.

| Setting | What to supply |
| --- | --- |
| `MAIL_MODE` | `smtp` |
| `APP_ORIGIN` | Public HTTPS origin, such as `https://vectr.example.com`, with no path, query or fragment |
| `SECURE_COOKIES` | `true` |
| `SMTP_HOST`, `SMTP_PORT` | Provider hostname and port. Port 465 uses implicit TLS. Other ports use mandatory STARTTLS, defaulting to 587. |
| `SMTP_USER`, `SMTP_PASS` | SMTP credentials issued by the provider |
| `MAIL_FROM` | A sender email address authorized by the provider |

Restart the server. Send test messages to an inbox you control on the staging deployment and check that the links point to your own origin. Preserve the URL fragment when delivering links. Delivery is attempted directly by the server. There is no background retry queue.

- Verification requires signing in to the intended account and confirming a single-use link within 24 hours. Use **Resend email** if delivery fails.
- Password reset requests give the same response for registered and unknown addresses. A reset link lasts 30 minutes. Requests for the same kind of link are limited to one per minute per account. A replacement invalidates the earlier link.
- A completed password reset confirms control of the inbox, invalidates outstanding account links and signs out all sessions for that account. A change notification is sent. Sign in again using the new password.
- Links are removed from the address bar on opening. If you reload before submitting, reopen the email link. A successful verification in another tab updates the waiting screen when it regains focus.

## Run the compiled app

Stop the dev server and run these commands.

```sh
npm run build
npm start
```

[Health check](http://127.0.0.1:3000/api/health) should return `"status":"ok"`. Use npm and `package-lock.json` for this release. The older Bun lockfile and the Prisma schema are reference material.

## Verification

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:browser
npm audit
```

The browser tests start the compiled app with in-memory databases on ports 3198 and 3196. They cover open registration and a private beta with a temporary mail preview, using synthetic accounts and independent Chromium contexts. Screenshots go to `data/screens/`. No SMTP messages are sent. Run the browser tests after rebuilding.

## Interactive demo

Run `npm run demo` after `npm ci` to preview the demo locally. It opens the board as a sample teammate. The demo uses browser session storage and has no account, invitation, email or database connection. If the browser blocks storage, edits last until reload. Use sample data only.

To test the static build with Chromium installed, run these commands from the project root.

```sh
npm run build:demo
npm run test:demo
```

GitHub Pages serves a separate copy from the root of `gh-pages`. To refresh it, publish the tested `index.html` and `assets/` from `dist-demo/` alongside an empty `.nojekyll` file on that branch. Merging into `main` leaves the public demo unchanged. Verify the deployed copy with `npm run test:demo -- https://ajayvrsn.github.io/Project-Vectr/`.

## Docker

```sh
docker compose up --build -d
docker compose logs app
```

Compose binds port 3000 to the host loopback interface and persists `/app/data` in the `vectr_data` volume. Keep the volume across deployments. Avoid `docker compose down -v` unless you intend to discard the database. In a container, use `docker compose exec app node scripts/backup.mjs` to create a snapshot in the volume, then copy the snapshot off that host.

## Backups and restoration

Run `npm run backup` to create a timestamped SQLite snapshot under `data/backups/`. Pass an alternative destination with `npm run backup -- /path/to/backups`. The script verifies SQLite integrity and removes sessions, account links and outstanding invitations from the snapshot. Backups still contain account and project data, including email verification status. Restrict access and store a protected copy off the app host.

To restore, stop the server. Keep the current database and its sidecar files together for rollback. Copy a snapshot to a **new** file path on the persistent disk and set `VECTR_DB` to that path. Restart, sign in again, verify projects and comments, and issue fresh invitations. Test the restore on a separate instance before relying on the backup.

## Rollout

Start with a few personal projects, then one team on a single instance. For remote access, use a persistent disk, HTTPS and a restricted pilot URL. Registration defaults to open. Enable [private beta](#private-beta) before sharing the pilot URL to limit new accounts.

Before a broader public release, enable and test SMTP delivery, configure per-client abuse controls at the hosting edge, schedule off-host backups, and check monitoring and restore procedures. The built-in throttle uses the connection address, so users behind a reverse proxy can share its limit. Load-test the expected workspace size before expanding. The current API loads the whole selected project and the deployment assumes one writable database. Shared hosting with an ephemeral disk will lose data on replacement.

Google sign-in, email notifications, binary file uploads and live push updates are outside this release. Share HTTPS links to files hosted elsewhere. See [the launch checklist](LAUNCH.md) for the pilot plan and UI review.

## Feedback

If Vectr helps you plan your work, consider starring the repository. [Open an issue](https://github.com/ajayvrsn/Project-Vectr/issues/new) to suggest a feature or report a bug. For bugs, include the steps you took and what you expected. Use sample data in any screenshots.

## License

MIT. See [LICENSE](LICENSE).
