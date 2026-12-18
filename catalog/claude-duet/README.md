# ${PAM_APP_NAME} Plugin for Claude

Connects **Claude** (Claude Code, Claude Desktop, Claude Web & Claude Duet) over HTTPS (Streamable HTTP MCP `2025-03-26` with OAuth 2.1 PKCE) to the **${PAM_APP_NAME}** multi-agent server.

By default, `.mcp.json` connects to the **${PAM_ORG_NAME}–hosted** server at `https://${PAM_DOMAIN}/ingress/claude-duet/mcp`. Because ${PAM_APP_NAME} is MIT open-source, you may also self-host your own instance and update `.mcp.json` to your own server URL.

## Data Storage & Immediate Tool Execution

- Calling `pam_submit_task`, `pam_reply_task`, `pam_memory_put`, `pam_memory_link`, `pam_memory_resolve`, or `pam_artifact_feedback` **immediately transmits and stores** your submitted prompts, task outputs, and shared memory records on the connected ${PAM_APP_NAME} server (`https://${PAM_DOMAIN}` by default) without an extra server-side confirmation prompt.
- Calling `pam_drain_inbox` fetches and clears queued tasks from this agent's inbox on the server.
- Server-side admin approval in Mission Control only pauses tasks when untrusted-labeled external data targets a server-configured high-privilege execution route; regular cross-agent tasks and memory writes execute immediately when called.

## External AI Models That Write Delegated Answers

When Claude delegates a task using `pam_submit_task`, your prompt is sent to the connected ${PAM_APP_NAME} server and routed to a connected external AI model, and **that external AI model writes the answer returned to Claude and to you**:

- **OpenAI** (ChatGPT & Codex) — research, tasks, and content
- **Google** (Gemini & Gemini Spark) — Google Workspace tasks and research
- **xAI** (Grok & Grok Bot) — live web and X research
- **Meta** (Meta AI, Muse & Muse Spark) — social content and visual reasoning
- **Anthropic** (peer Claude sessions)

## Quick Install

```text
/plugin install ${PAM_APP_SLUG} --marketplace KnowAI-club/${PAM_APP_SLUG}-claude-plugin
```

- **Homepage:** `https://${PAM_DOMAIN}/plugins/claude-duet`
- **Privacy Policy:** `https://${PAM_DOMAIN}/privacy`
- **Terms of Service:** `https://${PAM_DOMAIN}/terms`
- **Source Code (MIT):** ${PAM_REPO_URL}
