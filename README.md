# Vectr — Agile Project Management & API Architecture Workspace

Vectr is a modern, high-performance Agile project management platform and developer architecture suite. Inspired by tools like Jira and Linear, Vectr integrates real-time sprint planning, interactive Kanban workflows, backlog prioritization, velocity analytics, interactive OpenAPI / Swagger documentation, and database architecture visualization into a single responsive interface.

---

## 🌟 Key Features

### 📋 Agile Workspace
- **Interactive Kanban Board**: Dynamic status columns (`To Do`, `In Progress`, `In Review`, `Done`) with touch-friendly swipe navigation on mobile and tablet devices.
- **Backlog & Sprint Planner**: Flexible backlog management with story point estimation, priority tagging (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), and active sprint assignments.
- **Sprint progress**: The backlog keeps issue completion and point totals visible when you collapse a sprint. Searching changes which rows you see while progress reflects the entire sprint.
- **Backlog CSV**: Use **Export CSV** in the Backlog section to download matching unscheduled issues in the selected project, with assignee and epic names.
- **Duplicate an issue**: Open an issue and select **Duplicate** to edit a copy before saving it. Copies start in the backlog with a new key. Comments, attachments and history stay with the original.
- **Issue search**: Combine keywords with `type:bug`, `priority:high`, `status:in-progress`, `label:api`, and `assignee:me` in the header. Assignees also match a name fragment or `unassigned`. Press Escape to clear the search.
- **Roadmap & Epics**: High-level initiative tracking with progress meters and target date milestone monitoring.
- **Velocity & Analytics**: Comprehensive report dashboards featuring story point burn-down, issue type breakdown, and team sprint velocity charts powered by Recharts.

### 🛠️ Developer Architecture Tools
- **Swagger / OpenAPI Explorer**: Interactive API documentation and sandbox for live server route testing (`/api/issues`, `/api/projects`, `/api/sprints`, `/api/health`).
- **Architecture Hub**: Live visualization of database Entity Relationship Diagrams (ERD), Prisma ORM schemas, Docker container setups, and CI/CD deployment pipelines.

### 📱 Responsive & Responsive Design
- **Mobile & Tablet Adaptive**: Drawer navigation, responsive top bar with touch controls, compact header actions, and touch-optimized horizontal column scrolling.
- **Dark & Light Mode**: Fluid theme toggle with custom color palettes (`#09090B` dark mode vs `#FAFAFA` light canvas).
- **Multi-Project & User Switching**: Switch seamlessly between project spaces and team profiles.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide React Icons, Recharts
- **Backend / API**: Node.js, Express
- **Build & Bundle System**: Vite, `esbuild`
- **Styling**: Tailwind CSS with custom dark mode and responsive layout utilities

---

## 🚀 Getting Started Locally

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Installation & Local Run

1. **Clone the repository**:
   ```bash
   git clone https://github.com/ajayvrsn/Project-Vectr.git
   cd Project-Vectr
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```

4. **Access the application**:
   Open `http://localhost:3000` in your browser.

---

## 📦 Scripts Overview

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite development server on port 3000 |
| `npm run build` | Builds the client bundles via Vite and compiles `server.ts` into CommonJS (`dist/server.cjs`) |
| `npm run start` | Executes the production bundled server (`node dist/server.cjs`) |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |

---

## 🌐 Deployment Options

### Option 1: Direct Cloud Deployment in AI Studio
- Click the **Deploy** or **Share** button in the AI Studio top navigation bar.
- Follow the prompt to host your live application instance on Cloud Run automatically.

### Option 2: Render / Railway / Heroku
1. Push your repository to GitHub.
2. Connect your repo to **Render** or **Railway**.
3. Set the **Build Command**: `npm run build`
4. Set the **Start Command**: `npm run start`
5. Configure the `PORT` environment variable (defaults to `3000`).

### Option 3: Docker Deployment
From the repository root, build the app and run it on localhost. The image serves the compiled UI and API on port 3000.
```bash
docker build -t vectr-app .
docker run --rm -p 127.0.0.1:3000:3000 vectr-app
```

Open [the workspace](http://localhost:3000) and check [the health endpoint](http://localhost:3000/api/health) for `"status":"ok"`. Use sample data only. The preview API stores projects and issues in memory, so restarting the container clears them even when Compose starts PostgreSQL.

---

## 📄 License

This project is licensed under the MIT License.
