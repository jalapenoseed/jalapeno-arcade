# Jalapeño Seed Arcade

Seventeen browser games from Jalapeño Seed Productions. Pick a cabinet to play solo, meet another player in a shared world, or hand the controls to a friend.

**[Enter the arcade](https://jalapenoseed.github.io/jalapeno-arcade/)**

[![BŌSŌ ’86 motorcycle racing gameplay](covers/boso86.jpg)](https://jalapenoseed.github.io/jalapeno-arcade/#boso86)

| Play | What you do | Mode |
|---|---|---|
| [Pepper Pinball](https://jalapenoseed.github.io/jalapeno-arcade/games/pepper-pinball/) | Cook a hot sauce with two flippers, then fall down the hatch and keep playing inside the stomach that ate it. | Solo |
| [The Lucky Seven Open](https://jalapenoseed.github.io/jalapeno-arcade/games/lucky-seven-open/) | Flick through the seven-hole Night Tour, pass the phone for a match, or build a hole for the public course board. | Solo |
| [Klaus: The Midnight Post](https://jalapenoseed.github.io/jalapeno-arcade/games/klaus/) | Run snowy delivery routes. | Solo |
| [Fishing Frenzy Deluxe](https://jalapenoseed.github.io/jalapeno-arcade/games/fishing-frenzy/) | Aim for rising fish, load the rod and play each run with adjustable drag. | Solo |
| [Noir Palace Casino](https://jalapenoseed.github.io/jalapeno-arcade/games/noir-palace-casino/) | Take a seat at blackjack, poker or roulette, or visit the dice and slot machines. | Solo |
| [Beamwright](https://jalapenoseed.github.io/jalapeno-arcade/games/beamwright/) | Turn mirrors and split beams through prisms to light every photocell. | Solo |
| [Yolk Flip](https://jalapenoseed.github.io/jalapeno-arcade/games/yolk-flip/) | Land a clean egg flip in Flip School, then clock in for a four-skillet diner shift. | Solo |
| [Murchison Hill](https://jalapenoseed.github.io/jalapeno-arcade/games/murchison-hill/) | Ride the hill, throw paper airplanes, or join pickup soccer and chipping practice on foot. | Solo with CPU friends |
| [Brangus Ropin](https://jalapenoseed.github.io/jalapeno-arcade/games/brangus-ropin/) | Rope, flank and tie three calves at a sunset rodeo to keep the ranch from the railroad, or go rope Abraham Lincoln. | Solo |
| [BŌSŌ ’86](https://jalapenoseed.github.io/jalapeno-arcade/#boso86) | Drift and brawl on stacked-sprite motorcycles. | Shared cabinet |
| [Terra Cognita](https://jalapenoseed.github.io/jalapeno-arcade/games/terra-cognita/) | Fly into a country and earn a passport stamp. | Solo |
| [Drifter’s Quest 2.5D](https://jalapenoseed.github.io/jalapeno-arcade/#drifters-quest) | Build a character and explore a shared fantasy world. | Online RPG |
| [Goldwing](https://jalapenoseed.github.io/jalapeno-arcade/games/goldwing/) | Pollinate wildflowers and establish three spring colonies. | Solo |
| [Penny Pusher Wars](https://jalapenoseed.github.io/jalapeno-arcade/#penny-pusher) | Play seven daily cabinets, feed quarters and collect physical payouts; Classic duels remain available. | Solo cabinets + Classic duels |
| [Backfire](https://jalapenoseed.github.io/jalapeno-arcade/#backfire) | Work a moving wildfire from behind the fire crew. | Shared cabinet |
| [ZERO//DAY ’95](https://jalapenoseed.github.io/jalapeno-arcade/#zero-day) | Grind rails and hack terminals in a pixel city. | Shared cabinet |
| [Last Cell Standing](https://jalapenoseed.github.io/jalapeno-arcade/#last-cell) | Take Neil the Neuron through four boss-filled brain lobes. | Shared cabinet |

## Share a cabinet

Open a game, choose **Invite a friend**, then **Copy invite**. The host can pass keyboard controls and take them back. The guest receives the host’s game canvas without audio. Progress stays in the host’s browser. A modern desktop browser with WebRTC and a keyboard is recommended. Both players must keep their tabs open. Direct connections depend on network conditions.

## Hosting

Serve the repository root with a static HTTP server to run the arcade locally. Drifter’s Quest uses its shared-world server. Penny Pusher Wars opens its bundled November 30 daily-cabinet build in `games/penny-pusher`, imported from Sites version 12 source `1518cca12a476a9b913ec371a89ce92df6fc6157`. The default cabinets are single-player. Classic duels are available from the game menu and use the existing online authority. The launcher and direct game URL both serve the same current build.

GitHub Pages serves the root of main. Each games directory contains a playable browser distribution. The launcher loads one cabinet at a time. Cabinet artwork was captured from these builds. Shared cabinets use PeerJS 1.5.5 and the PeerJS public signaling service. The room link grants access to the live cabinet while the host has it open.

