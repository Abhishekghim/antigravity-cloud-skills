# Antigravity Cloud Skills Bundle

This folder packages your local Antigravity skills and global production rules for **Antigravity Remote Agents** (cloud server execution).

## Included Contents
- `AGENTS.md` — Global animated video & worldbuilding production rules (adapted from local `GEMINI.md` with Linux/cloud-relative paths).
- `.agents/skills/` — All **23** exported skills (`SKILL.md`, scripts, templates, and references).
  - *Note:* `prism-vector-short/Video Project 5.mp4` (79.8 MB) was excluded to keep the repository lightweight.
  - Windows paths (`C:\Users\abhis\.gemini\config\skills\...`, `.venv\Scripts\python.exe`, `D:\yt short\`) were converted to `.agents/skills/...`, `python3`, and `./output/` in `AGENTS.md` and `SKILL.md` / reference text files.

---

## Option A (Recommended): Attach via GitHub Repository
1. Push the contents of `antigravity-cloud-skills/` to a GitHub repository (public or private) so `AGENTS.md` and `.agents/skills/` sit at the repository root.
2. In Antigravity (App, Web at `https://antigravity.google.com`, or CLI), open your Remote Project:
   - Go to **Project Settings -> Resources -> Add Resource -> GitHub** and select that repository.
3. Every Remote Agent conversation clones the repo and automatically discovers `AGENTS.md` and `.agents/skills/*/SKILL.md`.

## Option B: Direct Upload (`antigravity-cloud-skills-upload.zip`)
If you prefer not to use GitHub, upload `antigravity-cloud-skills-upload.zip` directly (trimmed under the 8 MiB per-file limit by omitting large >300 KB reference JPGs):
1. Open your Remote Project -> **Project Settings -> Resources -> Add Resource -> Uploaded files**.
2. Upload `antigravity-cloud-skills-upload.zip` (staged at `/home/antigravity/upload`).
3. In your first prompt to the Remote Agent, tell it:
   > `Unzip /home/antigravity/upload/antigravity-cloud-skills-upload.zip into the current workspace root and follow AGENTS.md and .agents/skills/.`
