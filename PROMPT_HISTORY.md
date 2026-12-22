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

- Customize the system prompt for Cloudflare edge reliability (networking, BGP, anycast, TLS, global PoPs).
- Add tools that persist incident state in the Durable Object (`logIncident`, `listIncidents`, `updateIncidentStatus`).
- Use `@cf/meta/llama-3.3-70b-instruct-fp8-fast` as the model.
- Ensure the project is self-contained, deployable with `npm run dev` / `npm run deploy`, and documents AI assistance.

## Source material referenced

- Official Cloudflare Agents documentation: https://developers.cloudflare.com/agents/
- agents-starter template: https://github.com/cloudflare/agents-starter
- Job posting requirements for Systems Reliability Engineer (Edge)

All final code was reviewed and tailored for correctness, relevance to the SRE role, and clear demonstration of the four required components.
