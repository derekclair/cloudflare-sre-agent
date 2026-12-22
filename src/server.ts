import { createWorkersAI } from "workers-ai-provider";
import { callable, routeAgentRequest, type Schedule } from "agents";
import { getSchedulePrompt, scheduleSchema } from "agents/schedule";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import {
  convertToModelMessages,
  pruneMessages,
  stepCountIs,
  streamText,
  tool
} from "ai";
import { z } from "zod";

// Simple in-memory incident store synced via agent state
type Incident = {
  id: string;
  title: string;
  symptoms: string;
  status: "open" | "investigating" | "resolved";
  createdAt: string;
  notes: string[];
};

export class SREAgent extends AIChatAgent<Env> {
  maxPersistedMessages = 100;
  chatRecovery = true;
  waitForMcpConnections = true;

  initialState = {
    incidents: [] as Incident[],
    lastCheck: null as string | null
  };

  onStart() {
    this.mcp.configureOAuthCallback({
      customHandler: (result) => {
        if (result.authSuccess) {
          return new Response("<script>window.close();</script>", {
            headers: { "content-type": "text/html" },
            status: 200
          });
        }
        return new Response(
          `Authentication Failed: ${result.authError || "Unknown error"}`,
          { headers: { "content-type": "text/plain" }, status: 400 }
        );
      }
    });
  }

  @callable()
  async addServer(name: string, url: string) {
    return await this.addMcpServer(name, url);
  }

  @callable()
  async removeServer(serverId: string) {
    await this.removeMcpServer(serverId);
  }

  async onChatMessage(_onFinish: unknown, options?: OnChatMessageOptions) {
    const mcpTools = this.mcp.getAITools();
    const workersai = createWorkersAI({ binding: this.env.AI });

    const result = streamText({
      model: workersai("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
        sessionAffinity: this.sessionAffinity
      }),
      system: `You are an Edge Reliability Assistant for Cloudflare's global edge platform (320+ cities, 120+ countries). You help SREs with incident triage, root-cause hypotheses, operational checklists, and automation ideas.

Focus areas: networking (DNS, HTTP, BGP, anycast), Linux, TLS, distributed systems, monitoring (Prometheus/Grafana), and "automate everything".

You have tools to:
- Log and track incidents in durable state
- List current incidents
- Schedule follow-up checks
- Perform simple calculations (e.g., latency math)

Always be concise, actionable, and note uncertainty. When suggesting root causes, list ranked hypotheses with next diagnostic steps.

Current incidents in state: ${JSON.stringify(this.state.incidents || [])}

${getSchedulePrompt({ date: new Date() })}

If the user asks to schedule a task or reminder, use the schedule tool.`,
      messages: pruneMessages({
        messages: await convertToModelMessages(this.messages),
        toolCalls: "before-last-2-messages",
        reasoning: "before-last-message"
      }),
      tools: {
        ...mcpTools,

        logIncident: tool({
          description: "Log a new incident or update notes on an existing one. Stores in durable agent state.",
          inputSchema: z.object({
            title: z.string().describe("Short incident title"),
            symptoms: z.string().describe("Observed symptoms, errors, or metrics"),
            notes: z.string().optional().describe("Additional notes or actions taken")
          }),
          execute: async ({ title, symptoms, notes }) => {
            const id = `INC-${Date.now().toString(36).toUpperCase()}`;
            const incident: Incident = {
              id,
              title,
              symptoms,
              status: "open",
              createdAt: new Date().toISOString(),
              notes: notes ? [notes] : []
            };
            const incidents = [...(this.state.incidents || []), incident];
            this.setState({ ...this.state, incidents });
            return { success: true, incident };
          }
        }),

        listIncidents: tool({
          description: "List all currently tracked incidents from durable state",
          inputSchema: z.object({
            status: z.enum(["open", "investigating", "resolved", "all"]).optional()
          }),
          execute: async ({ status }) => {
            const incidents = this.state.incidents || [];
            if (!status || status === "all") return incidents;
            return incidents.filter((i) => i.status === status);
          }
        }),

        updateIncidentStatus: tool({
          description: "Update the status of an existing incident",
          inputSchema: z.object({
            id: z.string(),
            status: z.enum(["open", "investigating", "resolved"]),
            note: z.string().optional()
          }),
          execute: async ({ id, status, note }) => {
            const incidents = (this.state.incidents || []).map((i) => {
              if (i.id === id) {
                return {
                  ...i,
                  status,
                  notes: note ? [...i.notes, note] : i.notes
                };
              }
              return i;
            });
            this.setState({ ...this.state, incidents });
            return { success: true, id, status };
          }
        }),

        calculate: tool({
          description: "Perform a math calculation (useful for latency, percentages, capacity math). Requires approval for large numbers.",
          inputSchema: z.object({
            a: z.number(),
            b: z.number(),
            operator: z.enum(["+", "-", "*", "/", "%"])
          }),
          needsApproval: async ({ a, b }) => Math.abs(a) > 10000 || Math.abs(b) > 10000,
          execute: async ({ a, b, operator }) => {
            const ops: Record<string, (x: number, y: number) => number> = {
              "+": (x, y) => x + y,
              "-": (x, y) => x - y,
              "*": (x, y) => x * y,
              "/": (x, y) => x / y,
              "%": (x, y) => x % y
            };
            if (operator === "/" && b === 0) return { error: "Division by zero" };
            return { expression: `${a} ${operator} ${b}`, result: ops[operator](a, b) };
          }
        }),

        scheduleTask: tool({
          description: "Schedule a follow-up check, reminder, or recurring task",
          inputSchema: scheduleSchema,
          execute: async ({ when, description }) => {
            if (when.type === "no-schedule") return "Not a valid schedule input";
            const input =
              when.type === "scheduled"
                ? when.date
                : when.type === "delayed"
                  ? when.delayInSeconds
                  : when.type === "cron"
                    ? when.cron
                    : null;
            if (!input) return "Invalid schedule type";
            try {
              this.schedule(input, "executeTask", description, { idempotent: true });
              return `Task scheduled: "${description}" (${when.type}: ${input})`;
            } catch (error) {
              return `Error scheduling task: ${error}`;
            }
          }
        }),

        getScheduledTasks: tool({
          description: "List scheduled tasks",
          inputSchema: z.object({}),
          execute: async () => {
            const tasks = this.getSchedules();
            return tasks.length > 0 ? tasks : "No scheduled tasks.";
          }
        })
      },
      stopWhen: stepCountIs(15),
      abortSignal: options?.abortSignal
    });

    return result.toUIMessageStreamResponse();
  }

  async executeTask(description: string, _task: Schedule<string>) {
    console.log(`Executing scheduled task: ${description}`);
    this.setState({ ...this.state, lastCheck: new Date().toISOString() });
    this.broadcast(
      JSON.stringify({
        type: "scheduled-task",
        description,
        timestamp: new Date().toISOString()
      })
    );
  }
}

export default {
  async fetch(request: Request, env: Env) {
    return (
      (await routeAgentRequest(request, env)) ||
      new Response("Not found", { status: 404 })
    );
  }
} satisfies ExportedHandler<Env>;
