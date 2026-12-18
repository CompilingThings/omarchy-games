# Omarchy Games

Small arcade games for [Omarchy](https://omarchy.org)'s Game Vibes. They wear the colours of your theme, and play with the keyboard or a controller.

```
git clone https://github.com/CompilingThings/omarchy-games && omarchy-games/install
```

Then open **Game Vibes** from the app launcher. `omarchy-games/install avalanche` installs just one.

## Redline

![Redline](docs/redline.jpg)

A 24-hour race in five minutes. Drive from the afternoon through sunset, night and sunrise on six tracks: a forest, a canyon, a rainy harbour,
a city, the mountains and the northern lights. Seven prototypes to beat, slower cars to lap, and a crew of penguins in the pits with fuel and fresh tyres.

| | Keyboard | Controller |
|---|---|---|
| Gas, brake | Space, ↓ | R2, L2 / RT, LT |
| Steer | ← → | Stick |
| Change the camera | C | △ / Y |
| Racing line on or off | L | □ / X |
| Driving help on or off | H | L1 / LB |
| Pit stop | Follow the blue arrows on the right | |

## Braap

![Braap](docs/braap.jpg)

Dirt bikes on twelve tracks in six places, from the desert to the moon, plus **Surprise me**: a brand-new track every ride.
Every gate fills your tank. Tricks and flips give style points, fuel and a boost. Mix different ones in one jump for more.
Hold a trick to stretch it out, and let go before you land. Level the bike yourself: gas lifts the nose in the air, leaning
forward drops it, and a crooked landing costs speed or a crash. Beat the gold time on every track.

| | Keyboard | Controller |
|---|---|---|
| Gas, brake | Space, ↓ | R2, L2 / RT, LT |
| Backflip, frontflip | ← → in the air | Stick |
| No-hander, Superman | Z, X | ✕, ◯ / A, B |
| Nac-nac, Heel clicker | C, V | □, △ / X, Y |
| Tailwhip, Cliffhanger | B, N | L1, R1 / LB, RB |

## Avalanche

![Avalanche](docs/avalanche.jpg)

The whole mountain is coming down behind you. Collect penguins, hop the logs, flip off the ramps and bring everyone to the hut.
Every penguin multiplies your points. Crashes let the snow catch up; flips and close calls win the distance back.

## Scrapper

![Scrapper](docs/scrapper.jpg)

Shoot the aliens, catch the wreckage and bolt it onto your ship. A mothership comes every fifth wave.

## Controls

| | Keyboard | Controller |
|---|---|---|
| Steer, lean | ← → or A D | Stick or D-pad |
| Hop, flip, shoot, start | Space | ✕ / A |
| Pause | Esc | Options / Menu |
| Sound on or off | M | Share / View |
| All controls | ? | △ / Y |

## Changing a game

The source is in `src/<game>/`. On an Omarchy computer, `python3 src/<game>/make.py` builds it into `games/<game>/` and into your own Game Vibes.
`python3 src/pad_test.py <game>` checks every screen with a pretend controller.

MIT licence. By LabZero ([CompilingThings](https://github.com/CompilingThings)).
