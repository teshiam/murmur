# Design decisions

**One Hypercore per peer, merged at read time (instead of Autobase).**
Each peer appends only to its own log, so there are no write conflicts to resolve. Peers swap writer keys over a Protomux channel when they connect and replicate each other's logs with Corestore. The UI merges all logs ordered by `(timestamp, id)`. The trade-off: ordering depends on sender clocks, so messages from a badly skewed clock can land out of place. Autobase would give a causal linearized order; it is the natural next step (see issue ideas in the README).

**Remember writers on disk.** Writer keys go into a local `known-writers` core. After a restart, the room re-opens every known log and keeps syncing as soon as any peer is reachable.

**The UI only knows a `Bridge`.** `web/src/bridge.ts` is the single seam between React and the P2P core. Today it is a local WebSocket to `src/server/dev-server.js`; a Pear build swaps it for worker IPC without touching components.

**Virtualized list.** `@tanstack/react-virtual` renders only visible rows; `?seed=100000` loads 100k fake messages to check it.

**Injectable swarm.** `Room` accepts a `swarm` option so tests run the real Corestore replication over encrypted in-process streams, without needing a DHT.
