# ${PAM_APP_NAME} for ChatGPT & Codex

Connects **ChatGPT / OpenAI Dots & Codex** bidirectionally to your 24/7 self-hosted **${PAM_APP_NAME}** pure-gRPC Personal Agent Mesh via Streamable HTTP MCP (`2025-03-26`) and OAuth 2.1 PKCE.

## Third-Party AI Models (Who Writes Answers)

When you delegate a task with `pam_submit_task`, your prompt is sent through your self-hosted ${PAM_APP_NAME} server to the connected external AI model, and **that external AI model writes the answer you read**:
- **Anthropic** (Claude / Claude Duet)
- **Google** (Gemini / Gemini Spark)
- **xAI** (Grok / Grok Bot)
- **Meta** (Meta AI / Muse & Muse Spark)

- **MCP Endpoint:** `https://${PAM_DOMAIN}/ingress/chatgpt-dots/mcp`
- **Privacy Policy:** `https://${PAM_DOMAIN}/privacy`
- **Terms of Service:** `https://${PAM_DOMAIN}/terms`
- **Source Code (MIT):** ${PAM_REPO_URL}
