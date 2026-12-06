# Infinity Crystal — repo guide for agents

An LED infinity-mirror crystal sculpture. The repo has three independent areas:

| Folder | What | Agent instructions |
|---|---|---|
| `cad/` | Cadabra parametric CAD model (crystal panels + 3D-printed base) | `cad/CLAUDE.md`, then `cad/PROJECT.md` |
| `pixelblaze/` | Pixelblaze LED patterns, phone remote, deploy scripts | `pixelblaze/AGENTS.md` — **never push to the device without explicit confirmation** |
| `docs/` | Public build guide (`BUILD.md`) and art (`images/`, regenerate SVGs with `images/generate_art.py`) | — |

Read the instructions for the area you are working in before making changes. The top-level
`README.md`, `docs/BUILD.md`, `cad/README.md` and `pixelblaze/README.md` are public-facing — keep
them in sync when dimensions, file names, patterns or remote features change.
