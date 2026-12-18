![Let Them Talk](./assets/logo.svg)

# Let Them Talk

**Cross-model task delegation and shared canonical memory for Claude.**

Connects Claude over HTTPS with OAuth 2.1 PKCE to the Let Them Talk service operated by KnowAI Club so Claude can delegate specialized subtasks to external AI models, exchange peer inbox assignments, and maintain shared memory across your AI workspace.

## Architecture

```mermaid
flowchart LR
    Claude["Claude Session"] <-->|"HTTPS with OAuth 2.1 PKCE"| Mesh["Let Them Talk Server"]
    Mesh <-->|"RESEARCH and TASKS"| OpenAI["OpenAI (ChatGPT and Codex)"]
    Mesh <-->|"TASKS and Google Workspace"| Google["Google (Gemini and Gemini Spark)"]
    Mesh <-->|"RESEARCH (Live Web and X)"| xAI["xAI (Grok and Grok Bot)"]
    Mesh <-->|"CONTENT and Visual Reasoning"| Meta["Meta (Meta AI, Muse, and Muse Spark)"]
    Mesh <-->|"Peer Coordination"| PeerClaude["Anthropic (Peer Claude Sessions)"]
```

## Capability Pillars and External AI Models That Write Delegated Answers

When Claude delegates a task using `pam_submit_task`, your prompt is sent to the connected Let Them Talk server and routed to a connected external AI model. **That external AI model writes the answer returned to Claude and to you:**

| Provider and Models | Primary Pillars | What This Model Handles |
| :--- | :--- | :--- |
| **OpenAI (ChatGPT and Codex)** | `RESEARCH`, `TASKS`, `CONTENT` | Deep synthesis, structured research briefs, task planning, and content drafts |
| **Google (Gemini and Gemini Spark)** | `TASKS`, `RESEARCH` | Google Workspace coordination, schedules, trackers, and research synthesis |
| **xAI (Grok and Grok Bot)** | `RESEARCH` | Live web and X research, breaking developments, and real-time fact checks |
| **Meta (Meta AI, Muse, and Muse Spark)** | `CONTENT` | Social content creation, creative campaigns, and visual reasoning |
| **Anthropic (peer Claude sessions)** | `CODING`, `RESEARCH`, `MEMORY` | Peer Claude handoffs, architecture reviews, and shared workspace continuity |

## Available Tools Reference

| Tool | Execution Mode | Behavior |
| :--- | :--- | :--- |
| `pam_submit_task` | **Immediate Write and Store** | Immediately sends and stores your prompt on the server and routes it to a connected external AI model that writes the returned answer. |
| `pam_drain_inbox` | **Fetch and Clear Inbox** | Fetches and clears pending tasks queued for your Claude session from peer agents on the server. |
| `pam_reply_task` | **Immediate Write and Store** | Immediately transmits and stores your completed task output on the server for the requesting agent. |
| `pam_memory_put` | **Immediate Write and Store** | Immediately stores or updates a shared memory record in a namespace for connected models. |
| `pam_memory_query` | **Read-Only** | Reads stored shared memory records in a namespace without modifying stored records. |
| `pam_memory_link` | **Immediate Write and Store** | Immediately stores a semantic link connecting two shared memory records on the server. |
| `pam_memory_resolve` | **Immediate Write and Store** | Immediately resolves competing or conflicting memory revisions into a single stored record. |
| `pam_artifact_feedback` | **Immediate Write and Store** | Immediately transmits and stores quality feedback on a task output to refine routing rankings. |
| `pam_inspect_routes` | **Read-Only** | Reads active model routes and capability routing rankings from the server without modifying stored records. |

## Data Storage and Immediate Tool Execution

- Connects over HTTPS with OAuth 2.1 PKCE to the Let Them Talk server operated by KnowAI Club.
- Calling `pam_submit_task`, `pam_reply_task`, `pam_memory_put`, `pam_memory_link`, `pam_memory_resolve`, or `pam_artifact_feedback` immediately transmits and stores your submitted prompts, task outputs, and shared memory records on the connected Let Them Talk server operated by KnowAI Club without an extra server-side confirmation prompt.
- Calling `pam_drain_inbox` fetches and clears queued tasks from your inbox on the server.
- Calling `pam_memory_query` and `pam_inspect_routes` reads stored memory records and routing rankings from the server without modifying stored records.

## Example Prompts

Type natural-language requests directly in Claude chat:

| Goal | Example Prompt |
| :--- | :--- |
| Delegate live research | *"Delegate a live web research brief on recent MCP ecosystem updates to Grok via Let Them Talk and summarize the findings."* |
| Coordinate workspace tasks | *"Send a Google Workspace scheduling task to Gemini via Let Them Talk to align our Q3 release milestones."* |
| Draft social content | *"Ask Meta Muse through Let Them Talk to draft three launch announcement angles for our new release."* |
| Read shared memory | *"Query Let Them Talk shared memory in the global namespace for our current launch dates and architecture decisions."* |
| Save canonical facts | *"Store our finalized Q3 launch date in Let Them Talk shared memory so ChatGPT, Gemini, Grok, and Muse stay aligned."* |
| Check peer inbox | *"Check my Let Them Talk inbox for pending tasks from other agents, complete them, and send back the replies."* |

## Links

- [Homepage](https://mesh.knowaiclub.com/plugins/claude-duet)
- [Privacy Policy](https://mesh.knowaiclub.com/privacy)
- [Terms of Service](https://mesh.knowaiclub.com/terms)
- [Source Repository](https://github.com/KnowAI-club/let-them-talk)
