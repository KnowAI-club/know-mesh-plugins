# ${PAM_APP_NAME}

Connects Claude over HTTPS with OAuth 2.1 PKCE to the ${PAM_APP_NAME} service operated by ${PAM_ORG_NAME} for cross-model task delegation and shared memory.

## Data Storage and Immediate Tool Execution

- Calling `pam_submit_task`, `pam_reply_task`, `pam_memory_put`, `pam_memory_link`, `pam_memory_resolve`, or `pam_artifact_feedback` immediately transmits and stores your submitted prompts, task outputs, and shared memory records on the connected ${PAM_APP_NAME} server operated by ${PAM_ORG_NAME} without an extra server-side confirmation prompt.
- Calling `pam_drain_inbox` fetches and clears queued tasks from your inbox on the server.
- Calling `pam_memory_query` and `pam_inspect_routes` reads stored memory records and routing rankings from the server without modifying stored records.

## External AI Models That Write Delegated Answers

When Claude delegates a task using `pam_submit_task`, your prompt is sent to the connected ${PAM_APP_NAME} server and routed to a connected external AI model, and that external AI model writes the answer returned to Claude and to you:

- **OpenAI** (ChatGPT and Codex) — research, tasks, and content
- **Google** (Gemini and Gemini Spark) — Google Workspace tasks and research
- **xAI** (Grok and Grok Bot) — live web and X research
- **Meta** (Meta AI, Muse, and Muse Spark) — social content and visual reasoning
- **Anthropic** (peer Claude sessions)

## Links

- [Homepage](https://${PAM_DOMAIN}/plugins/claude-duet)
- [Privacy Policy](https://${PAM_DOMAIN}/privacy)
- [Terms of Service](https://${PAM_DOMAIN}/terms)
- [Source Repository](${PAM_REPO_URL})
