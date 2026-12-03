# Jalapeño Seed Arcade

Eight browser games from Jalapeño Seed Productions. Pick a cabinet to play solo, meet another player in a shared world, or hand the controls to a friend.

**[Enter the arcade](https://jalapenoseed.github.io/jalapeno-arcade/)**

[![BŌSŌ ’86 motorcycle racing gameplay](covers/boso86.jpg)](https://jalapenoseed.github.io/jalapeno-arcade/#boso86)

| Play | What you do | Mode |
|---|---|---|
| [BŌSŌ ’86](https://jalapenoseed.github.io/jalapeno-arcade/#boso86) | Drift and brawl on stacked-sprite motorcycles. | Shared cabinet |
| [Terra Cognita](https://jalapenoseed.github.io/jalapeno-arcade/games/terra-cognita/) | Fly into a country and earn a passport stamp. | Solo |
| [Drifter’s Quest 2.5D](https://jalapenoseed.github.io/jalapeno-arcade/#drifters-quest) | Build a character and explore a shared fantasy world. | Online RPG |
| [Goldwing](https://jalapenoseed.github.io/jalapeno-arcade/games/goldwing/) | Pollinate wildflowers and establish three spring colonies. | Solo |
| [Penny Pusher Wars](https://jalapenoseed.github.io/jalapeno-arcade/#penny-pusher) | Time coin drops against a rival on a shared moving tray. | Online duel or CPU |
| [Backfire](https://jalapenoseed.github.io/jalapeno-arcade/#backfire) | Work a moving wildfire from behind the fire crew. | Shared cabinet |
| [ZERO//DAY ’95](https://jalapenoseed.github.io/jalapeno-arcade/#zero-day) | Grind rails and hack terminals in a pixel city. | Shared cabinet |
| [Last Cell Standing](https://jalapenoseed.github.io/jalapeno-arcade/#last-cell) | Take Neil the Neuron through four boss-filled brain lobes. | Shared cabinet |

## Share a cabinet

Open a game, choose **Invite a friend**, then **Copy invite**. The host can pass keyboard controls and take them back. The guest receives the host’s game canvas without audio. Progress stays in the host’s browser. A modern desktop browser with WebRTC and a keyboard is recommended. Both players must keep their tabs open. Direct connections depend on network conditions.

## Hosting

Serve the repository root with a static HTTP server to run the arcade locally. Drifter’s Quest uses its shared-world server. The Penny Pusher cabinet opens the live game origin for online rooms. Its bundled client in `games/penny-pusher` comes from revision `626dc286c274db57404ef788538e462779c907df`.

GitHub Pages serves the root of main. Each games directory contains a playable browser distribution. The launcher loads one cabinet at a time. Cabinet artwork was captured from these builds. Shared cabinets use PeerJS 1.5.5 and the PeerJS public signaling service. The room link grants access to the live cabinet while the host has it open.
