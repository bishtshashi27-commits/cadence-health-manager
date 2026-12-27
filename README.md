# Cadence (Personal Health Manager)

A local, responsive wellness-planning MVP for desk workers. It includes onboarding, a daily planner, a check-in dashboard, an assistant, break reminders, weekly insights and profile controls.

## Start the app

Install Node.js 22.13 or newer. Node 24 was used during development.

1. Open a terminal in this folder.
2. Run `node server.mjs` (or `npm start` if npm is installed).
3. Open [http://localhost:3000](http://localhost:3000).

Local development uses Node’s built-in SQLite support. Data is saved in `data/health.sqlite` and linked to the browser that created the workspace. Run `npm install` if you want to use the optional Neon Postgres storage adapter locally.

## Deploy a demo to Vercel

1. Push this project to GitHub with `package.json`, `vercel.json`, `api/`, `public/` and the `.mjs` files at the repository root. Do not upload `.env`, `data/`, or a ZIP in place of the project files.
2. In Vercel, choose **Add New → Project**, import the GitHub repository and keep the framework preset as **Other** and the root directory as the repository root.
3. Create a Neon Postgres database through Neon or the Vercel Marketplace. Copy its connection string into the Vercel project environment variable `DATABASE_URL`. Cadence creates its tables on first use.
4. For optional live AI, add `OPENAI_API_KEY` and, if desired, `OPENAI_MODEL` in Vercel environment variables. Live AI also requires the user to enable AI sharing in Profile & settings. API usage may incur charges.
5. Deploy. If you added variables after deploying, redeploy so the new values take effect. Open the Vercel URL and try onboarding, generating a plan and refreshing the page.

The hosted version is a **demo for fictional information only**. Workspaces are linked to a browser cookie and have no account recovery. Do not collect real health data until identity, privacy, retention and operational requirements are addressed. Windows desktop reminders do not run on Vercel. In-app reminders work while the app is open. Google Calendar import remains a manual snapshot.

Vercel functions do not provide persistent local SQLite storage. The hosted app therefore requires `DATABASE_URL`; without it the app shows a setup message instead of silently losing data. See the [Vercel Node.js function guide](https://vercel.com/docs/functions/runtimes/node-js) and [Neon serverless driver guide](https://neon.com/docs/serverless/serverless-driver).

## Optional live AI

The app works immediately in personalised demo mode. Demo plans use your schedule, priorities, check-ins and activity feedback. Demo chat uses contextual rules.

To enable live AI, copy `.env.example` to `.env` and set `OPENAI_API_KEY` to your OpenAI API key. The optional `OPENAI_MODEL` setting selects the model. Restart the server, then enable AI sharing in Profile & settings. Live AI sends relevant routine, check-in and chat information to OpenAI only after that choice. API usage may incur charges. If the service fails, the app labels the response as a demo fallback.

The key stays on the server. Never put it in a browser file or commit `.env`. The default model is documented on the [OpenAI model page](https://developers.openai.com/api/docs/models/gpt-6-luna).

In Profile & settings, use **Check AI connection** to send a synthetic test message. The result shows whether the last request succeeded and gives a general reason for failures. A configured key alone does not establish a working connection. If the API cannot be reached, plans and chat use clearly labelled standard guidance.

## Using the workspace

- Complete the three setup steps to create a daily plan.
- Add a daily check-in, then regenerate the plan to incorporate it.
- Complete, skip or reschedule activities using the controls on each row.
- Use the assistant for routine suggestions and weekly reflections.
- Enable break reminders and choose an interval in Breaks & movement. In-app reminders run while the app is open during saved work hours. Browser notifications require an explicit permission grant. On Windows, optionally enable desktop reminders to show a local notification with the tab closed while the server is running on the same computer. Windows may suppress notifications. Mobile background delivery is not implemented.
- Open Workouts or Meditation for guided sessions. Pause, skip steps or save early. Saved timer time appears in session history and weekly insights.
- Review weekly charts, which use only logged values. A dash indicates missing data.
- Export or delete the workspace from Profile & settings.

## Google Calendar snapshots

Export your Google Calendar as an iCalendar (.ics) file, then open Profile & settings and import the file. If the export is a ZIP, extract it first and choose the .ics file. Cadence saves only busy intervals for the next 31 days. Regenerate the daily plan after importing to place work activities around those periods.

This is a manual snapshot, with no live connection or automatic sync. Re-import after calendar changes. Simple daily and weekly repeats are supported. Complex repeats and exceptions may be skipped and are reported in the settings panel. Times are interpreted in the browser's local time zone. Review the plan against your calendar before relying on it.

## Scope and limitations

This is a local MVP for general wellness habits. It does not diagnose conditions, prescribe treatment or recommend medication. Device connections are not implemented. The integration registry in `integrations.mjs` exposes manual entry and provides a place for future adapters.

The server binds to the local machine. Browser sessions use a local cookie and have no account recovery or multi-user sign-in. Clearing the cookie can make the workspace inaccessible through the app. The database is not encrypted by the application. Keep the machine and backups private. A public deployment would need a production identity, privacy, data-retention and operational design.

Plans support same-day working hours. Browser timers can be delayed by background throttling. Desktop notifications require Windows, an interactive desktop and a running server. Changes to schedules and check-ins apply to the next generated plan.

## Verification

Run `node --test tests/planner.test.mjs tests/api.test.mjs` for the planner and API tests, or run `npm test`. The API test uses an isolated temporary database and checks persistence across a server restart.
