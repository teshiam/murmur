# Murmur

Serverless peer-to-peer chat. Create a room, share the invite, and peers connect directly: no accounts, no backend.

**Stack:** Hyperswarm (discovery) · Hypercore + Corestore (replicated logs) · Protomux · React + TypeScript (strict) · Zustand · Vite · Vitest

## Run it

```bash
npm install
npm run dev:server -- --name Ada        # prints an invite, serves ws://localhost:8787
npm run dev:web                          # open the URL Vite prints
```

Second peer (another terminal or machine):

```bash
PORT=8788 npm run dev:server -- <invite> --name Bo
VITE_WS=ws://localhost:8788 npm run dev:web -- --port 5174
```

Prefer the terminal? `npm run cli -- [invite] --name Ada`.

Check list performance: open the web URL with `?seed=100000`.

## Test

```bash
npm test          # core sync + offline catch-up, store unit tests, typecheck
npm run test:dht  # real DHT integration test (needs UDP on loopback)
```

## How sync works

1. Every peer owns one append-only Hypercore and joins a Hyperswarm topic derived from the invite.
2. On connect, peers swap writer keys over a Protomux channel and replicate each other's cores.
3. The conversation is the merge of all logs, ordered by timestamp. Writer keys are saved, so history keeps syncing after restarts.

See [docs/decisions.md](docs/decisions.md).

## Roadmap (good first issues)

- Pear runtime packaging (replace the WebSocket bridge with worker IPC)
- File sharing, 1:1 WebRTC calls, device selection
- Autobase for causal ordering
- Join-by-invite screen in the UI
- CI matrix on macOS and Windows

## License

MIT
