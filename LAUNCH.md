# Vectr launch checklist

**Recommended first release** — a small hosted pilot. Give individuals private boards and let one team try sharing. Restrict access at the host and configure [private beta registration](README.md#private-beta) before sharing the URL.

## Before inviting testers

- Configure HTTPS, secure cookies and SMTP. Test verification and password recovery with an inbox you control.
- Set `REGISTRATION_MODE=beta` and `BETA_EMAILS` with approved addresses. Restart and check that the sign-in page shows **Private beta**.
- Confirm that an unlisted address cannot register, even from a project invitation. Register an approved address, verify it and use the invitation to join.
- Sign in with an existing account outside the list and check its project access. To revoke membership, remove the user from the project.

## What to do over the next few days

| When | Work | Ready to advance when |
| --- | --- | --- |
| Day 1 | Run the app locally. Have two or three people try the first-project flow without coaching. Use sample data. | Each person can create a project, find their first issue, move it and find it again after signing back in. |
| Day 2 | Put a single instance behind restricted HTTPS with a persistent disk. Set `SECURE_COOKIES=true`. Run the backup command, copy the snapshot off-host and try restoring on a separate instance. | A restart and the restore preserve projects and comments. Restored sessions require login. Invitation links point to the hosted domain. |
| Day 3 | Invite one small team. Have a member assign a task, post a comment, complete a sprint item and check the report. Try a second, independent project. | Members see only their projects. Removing a member prevents subsequent reads and edits. Test on a real phone and a laptop. Record failures and time to first issue. |
| Before open promotion | Add registration abuse controls and a support contact. Decide who can delete issues. Document privacy, retention and account deletion. Configure monitoring, disk alerts, scheduled off-host backups and rollback. | Recovery, isolation and restoration work on the hosted environment. Load tests match expected project sizes. Users can report problems and reach an operator. |

Pause expansion if work disappears, account boundaries fail, invites go to the wrong project or a user cannot recover access. Keep the prior build and a verified database snapshot available.

## UI and UX review

| Flow | Current experience | Next improvement to validate |
| --- | --- | --- |
| First visit | A new account opens on a private project prompt. A dismissible guide follows the first issue from creation to a status change. | Check that testers can find **Members** and follow the guide even when the first issue goes into the backlog. |
| My Work | Each person can see and update their own assignments across projects. | Assign work in two projects, change status from a phone and confirm reassigned issues leave the list. |
| Board | Drag cards between columns on desktop or use the status menu. List view puts every status in one vertical scroll. Search, sorting and filters work on current project data. | Watch whether phone users discover the next column and the List button. Try defaulting to List on small screens if testers miss work. |
| Planning | Backlog includes all unscheduled work. The sprint selector works without hovering. | Let teams select sprint dates and decide how to carry unfinished work forward. Current dates default to two weeks from creation. |
| Issue details | The phone drawer shows the title, status and assignee first. Users can edit descriptions, comment and share HTTPS links. | Check how quickly teammates can find the same issue. Add direct issue links and a way to recover deleted work. |
| Collaboration | Invitations work once. Project lists of issues refresh on focus and every 30 seconds. Open issue discussions refresh when reopened. | Add change detection for simultaneous edits, then live comments and notifications if the pilot needs them. |
| Reports | Counts, points and completion use the selected project's current records. | Snapshot scope on sprint start and finish before promising historical velocity or burn-down reports. |
| Navigation | Planning and developer tools have separate groups. | Check whether nontechnical users prefer a collapsed developer section. Keep the API explorer read-only. |

## Checks to repeat for a release

- Run the type check, test suite, production build, browser test and npm audit from the README.
- Test the hosted sender with both an existing account and a new registration. Check expired links, resend, sign-in after reset and session revocation in a second browser. Enabling mail requires every existing user to verify before accessing projects.
- Use independent browser profiles to verify a private project, a shared project, a used invite, and a removed member.
- Check the light and dark themes, keyboard focus, Escape, mobile scrolling, 200% zoom and a failed save with a draft open.
- Confirm the production host serves only the compiled UI and API. Keep the development server local.
- Verify the actual target environment. The local browser test uses Chromium at desktop and phone viewport sizes. Physical devices, Safari, Firefox, concurrent production traffic and the hosted configuration need separate checks.
