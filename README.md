# Cloudflare SRE Edge Reliability Agent

An AI-powered application built on [Cloudflare Agents](https://agents.cloudflare.com/) / the [Agents SDK](https://developers.cloudflare.com/agents/) for the Cloudflare Systems Reliability Engineer (Edge) application assignment.

This is a chat-based assistant that helps with edge platform incident triage, root-cause hypothesis generation, incident state tracking, and operational follow-ups. It demonstrates the required components while remaining relevant to an SRE role focused on global edge reliability, networking, and automation.

## Requirements Mapping

| Requirement | Implementation |
|-------------|----------------|
| **LLM** | Workers AI via `workers-ai-provider` — Llama 3.3 (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`). No external API key required. |
| **Workflow / coordination** | Durable Object-backed `SREAgent` (extends `AIChatAgent`). Scheduling via Agents SDK `schedule` / `executeTask`. Tools orchestrate multi-step reasoning. |
| **User input (chat)** | Full chat UI (based on the official `agents-starter` template with Kumo components). Real-time WebSocket streaming. |
| **Memory / state** | Durable SQLite-backed agent state (`this.state` / `this.setState`) for incident tracking. Chat message persistence (up to 100 messages) with recovery. |

## Features

- Streaming chat with Llama 3.3 on Workers AI
- Durable incident log: `logIncident`, `listIncidents`, `updateIncidentStatus` tools that persist across sessions
- Scheduling of follow-up checks and reminders
- Human-in-the-loop approval for certain tools
- MCP client support (optional external tools)
- Dark/light mode UI

## Quick Start

```bash
npm install
# Authenticate with Cloudflare (required for Workers AI remote proxy)
npx wrangler login
# or set CLOUDFLARE_API_TOKEN in .env
npm run dev
```

Open http://localhost:5173

### Example prompts

- "We are seeing elevated 5xx rates in several European PoPs. Symptoms: intermittent TLS handshake failures. Log this incident and suggest ranked root causes."
- "List open incidents"
- "Schedule a check in 15 minutes to re-evaluate the anycast routing incident"
- "Calculate the capacity impact if we lose 12% of PoPs in a region"

## Deploy

```bash
npm run deploy
```

The agent will be available at `https://cloudflare-sre-agent.<your-subdomain>.workers.dev`.

## Project Structure

Based on the official [cloudflare/agents-starter](https://github.com/cloudflare/agents-starter) template, customized for SRE use:

- `src/server.ts` — `SREAgent` class with SRE-specific system prompt, incident state tools, and Llama 3.3 model
- `src/app.tsx` / `src/client.tsx` — Chat UI (copy the full versions from the agents-starter if not present)
- `wrangler.jsonc` — Workers + Durable Object + AI binding config

## AI Assistance Disclosure

AI-assisted coding was used to generate and refine this project (encouraged by the job posting). See `PROMPT_HISTORY.md` for the conversation / prompt history used during development.

## License

MIT
