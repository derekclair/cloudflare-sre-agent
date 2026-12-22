# Cloudflare SRE Edge Reliability Agent

An AI-powered application built on [Cloudflare Agents](https://agents.cloudflare.com/) / the [Agents SDK](https://developers.cloudflare.com/agents/) for the Cloudflare Systems Reliability Engineer (Edge) application assignment.

This is a chat-based assistant that helps with edge platform incident triage, root-cause hypothesis generation, durable incident tracking, and operational follow-ups. It demonstrates the required components while remaining highly relevant to an SRE role focused on global edge reliability, networking (DNS/HTTP/BGP/anycast), TLS, observability, and automation.

## Requirements Mapping

| Requirement | Implementation |
|-------------|----------------|
| **LLM** | Workers AI via `workers-ai-provider` — Llama 3.3 (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`). No external API key required. |
| **Workflow / coordination** | Durable Object-backed `SREAgent` (extends `AIChatAgent`). Scheduling via Agents SDK `schedule` / durable job queue. Tools enable multi-step reasoning. (See Workflows note below for heavier multi-step pipelines.) |
| **User input (chat)** | Full chat UI pattern (based on official `agents-starter` with Kumo components). Real-time WebSocket streaming with hibernation support. |
| **Memory / state** | Durable SQLite-backed agent state (`this.state` / `this.setState`) for incident tracking. Chat message persistence (up to 100 messages) with recovery. Per-agent isolation (one DO per session/user). |

## Architecture Overview

- **Runtime**: One `SREAgent` Durable Object per conversation (hibernates when idle — near-zero cost). SQLite storage for state, messages, and schedules.
- **Harness**: `AIChatAgent` + Workers AI for the agent loop, tool calling, and streaming.
- **State**: Explicit incident log in agent state (persists across restarts and hibernation).
- **Coordination**: Scheduling for follow-ups; tools for structured actions. For longer multi-step RCA pipelines, Cloudflare Workflows can be integrated (durable, retryable steps independent of the agent).
- **Observability**: `observability.enabled: true` in wrangler. Agents SDK emits structured events and traces for model calls, tools, and lifecycle. Use `wrangler tail` or the dashboard.
- **Best practices applied**: Per-agent isolation (avoid global singletons), SQLite-backed DO, hibernatable connections, clear tool schemas, human-in-the-loop approval where appropriate.

## Features

- Streaming chat with Llama 3.3 on Workers AI
- Durable incident log: `logIncident`, `listIncidents`, `updateIncidentStatus` (persist across sessions)
- Scheduling of follow-up checks and reminders (survives hibernation)
- Human-in-the-loop approval for high-impact calculations
- MCP client support for external tools
- Ranked root-cause hypotheses with next diagnostic steps in system prompt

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

- "We are seeing elevated 5xx rates in several European PoPs. Symptoms: intermittent TLS handshake failures. Log this incident and suggest ranked root causes with next steps."
- "List open incidents"
- "Schedule a check in 15 minutes to re-evaluate the anycast routing incident"
- "Calculate the capacity impact if we lose 12% of PoPs in a region"

## Deploy

```bash
npm run deploy
```

The agent will be available at `https://cloudflare-sre-agent.<your-subdomain>.workers.dev`.

## Production / Advanced Notes (from Agents docs)

- **Durable Objects best practices**: Design around the atom of coordination (one agent per incident/session). SQLite + RPC is the recommended path. Hibernation keeps idle cost near zero.
- **Workflows**: For complex multi-step triage (e.g., correlate logs → query metrics → generate RCA → notify), integrate Cloudflare Workflows. Each step is independently retryable and can survive agent restarts. The agent can kick off and monitor Workflows.
- **Observability**: Enabled in wrangler. Use diagnostics channels and Workers traces. Structured events from Lifecycle and capabilities help debug long-running agents.
- **Error handling & recovery**: Chat recovery, pruneMessages for context management, and scheduled task idempotency.
- **Extensibility**: Add real tools (Prometheus query via MCP, Cloudflare Analytics, BGP looking glass) or voice input via Calls for on-call scenarios.

## Project Structure

Based on the official [cloudflare/agents-starter](https://github.com/cloudflare/agents-starter) template, customized for SRE use:

- `src/server.ts` — `SREAgent` class with SRE-specific system prompt, incident state tools, and Llama 3.3 model
- `src/app.tsx` / `src/client.tsx` — Chat UI (copy the full versions from the agents-starter if not present for polished UI)
- `wrangler.jsonc` — Workers + Durable Object + AI binding + observability config

## AI Assistance Disclosure

AI-assisted coding was used to generate and refine this project (encouraged by the job posting). See `PROMPT_HISTORY.md` for the conversation / prompt history used during development, including this top-tier review pass against the official Agents documentation.

## License

MIT
