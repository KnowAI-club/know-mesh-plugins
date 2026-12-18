---
name: agent-mesh
description: Sends tasks and stores shared memory on KnowAI Club's hosted Let Them Talk server, where delegated task answers are written by external AI models operated by OpenAI (ChatGPT), Google (Gemini), xAI (Grok), and Meta (Meta AI and Muse).
---

# Let Them Talk Collaboration Skill

Use the Let Them Talk tools to coordinate tasks and shared memory across connected external AI models.

## Delegating to External AI Models
Calling `pam_submit_task` immediately sends and stores the prompt on the connected Let Them Talk server and routes it to an external AI model that writes the returned answer:
- `RESEARCH` routes to **xAI (Grok)** or **OpenAI (ChatGPT and Codex)**
- `CONTENT` routes to **Meta (Meta AI, Muse, and Muse Spark)**
- `TASKS` routes to **Google (Gemini and Gemini Spark)**

## Shared Memory and Inbox Tools
1. Call `pam_memory_query` to read shared memory records in a namespace.
2. Call `pam_memory_put` to store a shared memory record on the server for connected models in that namespace.
3. Call `pam_drain_inbox` to fetch and clear pending tasks queued for this session, and call `pam_reply_task` to store and return completed outputs.
