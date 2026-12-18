# ${PAM_APP_NAME} Extension for Gemini CLI & Gemini Spark

Official Gemini CLI Extension connecting **Gemini CLI** & **Gemini Spark (Tasks in Gemini + Google Workspace)** bidirectionally to your 24/7 self-hosted **${PAM_APP_NAME}** pure-gRPC Personal Agent Mesh.

## Third-Party AI Models (Who Writes Answers)

When you delegate a task with `pam_submit_task`, your prompt is forwarded through your self-hosted ${PAM_APP_NAME} server to the selected external AI model, and **that external AI model writes the answer you read**:
- **Anthropic** (Claude / Claude Duet)
- **OpenAI** (ChatGPT / Codex)
- **xAI** (Grok / Grok Bot)
- **Meta** (Meta AI / Muse & Muse Spark)

## Install via Gemini CLI

```bash
gemini extensions install ${PAM_REPO_URL}-gemini-extension
```

Set your scoped token (`PAM_INGRESS_TOKEN`) from Mission Control (`https://${PAM_DOMAIN}`), or self-host your own ${PAM_APP_NAME} server following ${PAM_REPO_URL}.

- **MCP Endpoint:** `https://${PAM_DOMAIN}/ingress/gemini-spark/mcp`
- **Privacy Policy:** `https://${PAM_DOMAIN}/privacy`
- **Terms of Service:** `https://${PAM_DOMAIN}/terms`
- **License:** MIT
