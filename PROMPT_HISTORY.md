# AI Assistance Prompt History

This project was built with AI assistance (encouraged by the Cloudflare job posting). Below is a summary of the key prompts and interactions used to generate the code and documentation.

## Primary Prompt (adapted from job requirements)

> Build a complete AI-powered application on Cloudflare Agents that includes:
> - LLM (prefer Llama 3.3 on Workers AI)
> - Workflow / coordination (Durable Objects / Agents SDK)
> - User input via chat
> - Memory or state
>
> Make it relevant to an SRE Edge role: incident triage, root-cause suggestions, durable incident tracking, scheduling of follow-ups. Base it on the official agents-starter template. Include a clear README mapping to the requirements. Output a GitHub-ready repository.

## Follow-up refinements

- Customize the system prompt for Cloudflare edge reliability (networking, BGP, anycast, TLS, global PoPs, observability).
- Add tools that persist incident state in the Durable Object (`logIncident`, `listIncidents`, `updateIncidentStatus`).
- Use `@cf/meta/llama-3.3-70b-instruct-fp8-fast` as the model.
- Ensure the project is self-contained, deployable with `npm run dev` / `npm run deploy`, and documents AI assistance.

## Top-tier Review Pass (against https://developers.cloudflare.com/agents/)

- Review official Agents docs for best practices: Durable Objects isolation and hibernation, SQLite state, observability, Workflows for multi-step durable execution, structured events/tracing.
- Enable `observability.enabled` in wrangler.jsonc.
- Expand README with architecture overview, production notes, Workflows integration guidance, and explicit mapping to DO best practices.
- Strengthen system prompt for ranked hypotheses + next diagnostic steps.
- Fix tool implementation details for correctness.
- Ensure class name consistency (`SREAgent`) and clear documentation of reliability-focused design.

## Source material referenced

- Official Cloudflare Agents documentation: https://developers.cloudflare.com/agents/
- agents-starter template: https://github.com/cloudflare/agents-starter
- Durable Objects best practices and Agents runtime/capabilities guides
- Job posting requirements for Systems Reliability Engineer (Edge)

All final code was reviewed and tailored for correctness, relevance to the SRE role, production-minded use of the platform, and clear demonstration of the four required components.
