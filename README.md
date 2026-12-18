# Omarchy Games

Small arcade games for [Omarchy](https://omarchy.org)'s Game Vibes. They wear the colours of your theme, and play with the keyboard or a controller.

```
git clone https://github.com/CompilingThings/omarchy-games && omarchy-games/install
```

Then open **Game Vibes** from the app launcher. `omarchy-games/install avalanche` installs just one.

## Braap

![Braap](docs/braap.jpg)

Dirt bikes on twelve tracks in six places, from the desert to the moon, plus **Surprise me**: a brand-new track every ride.
Every gate fills your tank. Flips and passing the other riders give a little extra fuel, and flips give a boost.
Hold the gas, lean in the air, and land on your wheels. Beat the gold time on every track.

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
| Gas, hop, flip, shoot, start | Space | ✕ / A |
| Brake (Braap) | ↓ | ◯ / B |
| Pause | Esc | Options / Menu |
| Sound on or off | M | Share / View |
| All controls | ? | △ / Y |

## Changing a game

The source is in `src/<game>/`. On an Omarchy computer, `python3 src/<game>/make.py` builds it into `games/<game>/` and into your own Game Vibes.
`python3 src/pad_test.py <game>` checks every screen with a pretend controller.

MIT licence. By LabZero ([CompilingThings](https://github.com/CompilingThings)).
