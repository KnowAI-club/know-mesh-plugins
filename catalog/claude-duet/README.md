# ${PAM_APP_NAME} Plugin for Claude

Connects **Claude** (Claude Code, Claude Desktop, Claude Web & Claude Duet) bidirectionally to your 24/7 self-hosted **${PAM_APP_NAME}** pure-gRPC Personal Agent Mesh with Streamable MCP (`2025-03-26`), OAuth 2.1 PKCE, built-in 3-Tier Shared Memory, and DIFC Zero-Trust Ed25519 Step-Up Approvals.

## Third-Party AI Models (Who Writes Answers)

When you delegate a task with `pam_submit_task`, your prompt is forwarded through your self-hosted ${PAM_APP_NAME} server to the external AI model you connected for that capability, and **that external AI model writes the answer you read**. Supported external AI models and the companies that run them are:

- **OpenAI** (ChatGPT / Codex) — research, tasks, and content
- **Google** (Gemini / Gemini Spark) — Google Workspace tasks and research
- **xAI** (Grok / Grok Bot) — live web/X research
- **Meta** (Meta AI / Muse & Muse Spark) — social content and visual reasoning

You control which external AI models are connected to your self-hosted mesh.

## Quick Install

In Claude Code:

```text
/plugin install ${PAM_APP_SLUG} --marketplace KnowAI-club/${PAM_APP_SLUG}-claude-plugin
```

Or via CLI:

```bash
claude plugin marketplace add KnowAI-club/${PAM_APP_SLUG}-claude-plugin
```

Or connect directly via Streamable HTTP MCP:

```bash
claude mcp add --transport http ${PAM_APP_SLUG} https://${PAM_DOMAIN}/ingress/claude-duet/mcp
```

- **Homepage:** `https://${PAM_DOMAIN}/plugins/claude-duet`
- **Privacy Policy:** `https://${PAM_DOMAIN}/privacy`
- **Terms of Service:** `https://${PAM_DOMAIN}/terms`
- **Source Code (MIT):** ${PAM_REPO_URL}
