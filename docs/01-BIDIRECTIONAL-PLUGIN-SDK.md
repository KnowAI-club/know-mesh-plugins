# Component 01: Bidirectional gRPC Plugin Driver SDK (`PamPluginDriver`)

- **File:** `packages/plugins/src/driver-sdk.ts`
- **Package:** `@let-them-talk/plugins` (`KnowAI-club/let-them-talk-plugins`)
- **24/7 Cloud Role:** Connects any personal agent plugin (running either inside a 24/7 distributed cloud container over TCP/mTLS gRPC or co-located on a VPS over UDS) to `ControlPlaneServer` via one persistent, epoch-fenced HTTP/2 bidirectional stream.

---

## 1. Public SDK Methods & gRPC Mapping

| SDK Method | Underlying gRPC RPC | Behavior |
| :--- | :--- | :--- |
| `connect()` | `ControlPlaneService.Handshake` + `OpenControlStream` | Acquires monotonic `lease_epoch`, caches `local_cas_dir` if co-located, opens full-duplex stream, starts `25s` `DATA`-frame heartbeat loop, and handles proactive `15m` `StreamRotateDrain`. |
| `onTask(handler)` | Inbound `ServerControlFrame.dispatch` | Acknowledges `seq_no` via `CursorAck`, executes handler with `TaskHandlerContext`, and streams `TaskComplete` back to the Control Server. |
| `ctx.yieldClarification(opts)` | `PluginControlFrame.yield` $\rightarrow$ `ServerControlFrame.resume` | Saves continuation state to CAS, releases worker slot (`slot_released = true`), asks a peer agent a mid-task question, and resumes cleanly when `TaskResume` arrives. |
| `putArtifact / getArtifact` | Direct CAS FS **or** `ArtifactCasService.UploadArtifact / DownloadArtifact` | Zero-copy atomic FS commit when `localCasDir` is present; automatically falls back to `64 KiB` chunked gRPC streams in multi-container 24/7 cloud deployments. |
| `submitTaskGraph(opts)` | `ControlPlaneService.SubmitTaskGraph` | Dispatches an explicit `TaskGraph` or multi-pillar `CompoundPrompt` across peer agents. |
| `awaitTaskGraph(graphId, timeoutMs?)` | `ControlPlaneService.AwaitTaskGraph` | Blocks until the target `TaskGraph` reaches terminal state or `timeoutMs` expires, returning `{ graph_id, completed, status, outputs }` with `ArtifactRef` pointers ready for hydration. |
| `putMemory / queryMemory / linkMemory` | `MemoryGovernanceService.*` | Reads/writes Control Server 3-Tier Shared Memory with automatic server-side DIFC taint tracking and typed causal edges (`DEPENDS_ON`, `PART_OF`, `CONFLICT_WITH`, `DERIVED_FROM`). |
| `resolveMemoryConflict(winningId, losingId, note?)` | `MemoryGovernanceService.ResolveMemoryConflict` | Resolves SimHash canonical memory conflicts by promoting `winningId` and superseding `losingId`. |
| `listApprovalTickets(includeResolved?)` | `MemoryGovernanceService.ListApprovalTickets` | Lists pending (or all) DIFC step-up approval tickets triggered by tainted external mutations. |
| `grantStepUpApproval(ticketId, approved, signature, note?)` | `MemoryGovernanceService.GrantStepUpApproval` | Submits an Ed25519-signed human approval or rejection decision for a step-up ticket. |
| `reportArtifactFeedback(...)` | `ControlPlaneService.ReportArtifactFeedback` | Back-propagates consumer ACK/NACK to upstream producer's Bandit Beta posterior. |
| `inspectRoutes(pillar, reqFeatures?, optFeatures?)` | `MemoryGovernanceService.InspectRoutes` | Returns live Bandit Utility Router candidate scores, queue wait estimates, and circuit breaker status. |
