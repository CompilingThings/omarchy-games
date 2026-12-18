# Omarchy Games

Small arcade games for [Omarchy](https://omarchy.org)'s Game Vibes. They wear the colours of your theme, and play with the keyboard or a controller.

```
git clone https://github.com/CompilingThings/omarchy-games && omarchy-games/install
```

Then open **Game Vibes** from the app launcher. `omarchy-games/install avalanche` installs just one.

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
| Steer | ← → or A D | Stick or D-pad |
| Hop, flip, shoot, start | Space | ✕ / A |
| Pause | Esc | Options / Menu |
| Sound on or off | M | Share / View |
| All controls | ? | △ / Y |

## Changing a game

The source is in `src/<game>/`. On an Omarchy computer, `python3 src/<game>/make.py` builds it into `games/<game>/` and into your own Game Vibes.
`python3 src/pad_test.py <game>` checks every screen with a pretend controller.

MIT licence. By LabZero ([CompilingThings](https://github.com/CompilingThings)).
