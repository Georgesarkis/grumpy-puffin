# Grumpy Puffin

A rude puffin in an ugly sweater. Every morning it reads your open pull requests, mocks the code, and takes your reviewer's side.

Built for Fly.io Hack-mas 2026. Runs on a Sprite, reads GitHub through a Sprites connector.

## What it does
- **Ignored comments first.** If another developer commented and you never answered, the puffin quotes them and rubs it in.
- **It knows whose turn it is.** Changes requested: do them. Reviewer hasn't looked: nudge them. Approved: merge it already.
- **Code quality and architecture.** SQL inside a screen, giant files, no tests, swallowed errors, `any`, junk drawer files, changes smeared over many folders.
- **It holds grudges.** It remembers every morning. Old pull request: the eagle comes. Ignore that too: the puffin ends up bandaged.
- **It decides where to look.** With Claude as its brain, it picks up to two pull requests to open and read before it judges.
- **It talks.** Press "Make him talk" and he reads the roast out loud in his own squeaky voice.
- **It also helps.** Every roast ends with one thing to do now.

## Safe by design
- Only reads from GitHub, never writes. No GitHub key on the Sprite.
- Private repositories are always skipped, because the page is public.
- Pull request text goes to a model with all tools switched off.

## Try it without an account
`npm run demo`, then open http://localhost:8080. Needs Node 20, nothing to install.

## Put it on a Sprite
1. Fly dashboard: Sprites, Connectors, add GitHub. Give access to Sprites whose name starts with `grumpy-puffin`.
2. `fly sprites create --skip-console grumpy-puffin && fly sprites use grumpy-puffin`
3. `fly sprites exec -- bash -c "cd /home/sprite && git clone https://github.com/Georgesarkis/grumpy-puffin grumpy-puffin"`
4. Test one morning: `fly sprites exec -- bash -c "cd /home/sprite/grumpy-puffin && REPOS=owner/name npm run roast"`
5. Keep it running: `fly sprites exec -- sprite-env services create web --cmd env --args "REPOS=owner/name,node,server.mjs" --dir /home/sprite/grumpy-puffin --http-port 8080` (one repository here, because commas split the arguments)
6. Show the world: `fly sprites config update --url-auth public`

The Sprite sleeps when nobody looks. The first visit of the day wakes it and starts a new roast.

| Setting | Meaning |
|---|---|
| `REPOS` | `owner/name`, comma separated. Empty: your 30 most recently pushed public ones |
| `BRAIN=claude` | Use the Claude Code on the Sprite (sign in there first). Without it: built-in insults |
| `VOICE_DIR` | Folder with a Python `venv` that has `kokoro-onnx`, plus `kokoro-v1.0.int8.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases. Without it: the browser's own voice |
| `EVERY_HOURS` | Hours between roasts, 20 by default |

## Artwork
The puffin and eagle are BytePuffin's own drawings, first made for another BytePuffin project. The sweater, page and agent were made for Hack-mas.
