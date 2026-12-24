# Hotspots, slots and item art

What is drawn in the scenes. Use these ids in `spot` and `place` levels. The player never sees an id.
An id nobody drew still works, but shows as a mystery parcel (spot) or a plain button (place).

## dodgy-kitchen: hazards

| id | what is wrong with it | name before it is found |
|---|---|---|
| `adaptor-stack` | Cube adaptors piled on one socket, six flexes hanging off it | Socket by the fridge |
| `taped-flex` | Kettle flex mended with tape | Kettle |
| `fork-in-toaster` | Metal fork stuck in a plugged-in toaster | Toaster |
| `flex-in-sink` | Radio flex trailing through the wet sink | Radio by the sink |
| `hob-flex` | Flex lying across the hot hob and melting | The hob |
| `scorched-socket` | Brown burn marks round a socket, smoking | Socket on the right |
| `open-board` | A blank missing from the consumer unit, live parts showing | Consumer unit |
| `cracked-switch` | Switch plate broken, wires visible | Light switch |
| `bare-pendant` | Lampholder hanging by its cores, insulation bare | Ceiling light |
| `coiled-reel` | Extension reel still wound up, running a heater | Things on the floor |

## dodgy-kitchen: safe things (red herrings)

| id | what is drawn |
|---|---|
| `fridge` | Fridge |
| `cooker-switch` | Big red switch |
| `fused-spur` | Plate with a little fuse in it |
| `washing-machine` | Washing machine |
| `extractor` | Cooker hood |
| `under-cupboard-lights` | Lights under the cupboards |
| `double-socket` | Double socket |
| `microwave` | Microwave |

## dodgy-lounge: hazards

| id | what is wrong with it | name before it is found |
|---|---|---|
| `tree-lights` | Damaged tree light string, bare copper showing | Christmas tree |
| `daisy-chain` | One extension lead plugged into another | Extension leads |
| `cable-under-rug` | Flex run under a rug, worn and scorched | Rug |
| `phone-under-pillow` | Phone charging under a cushion, getting hot | Sofa cushions |
| `vase-on-telly` | Vase leaking water into the telly | Vase of flowers |
| `broken-plug` | Plug with a broken cover, cores showing | Plug by the telly |
| `scorched-shade` | Bulb too big for the lamp, shade burning | Standard lamp |
| `nail-over-socket` | Nail going in straight above a socket, where the cable runs | Hammer and picture hook |
| `loose-socket` | Socket hanging off the wall by its cores | Socket behind the sofa |
| `heater-on-extension` | Plug-in heater on an extension lead | Plug-in heater |

## dodgy-lounge: safe things (red herrings)

| id | what is drawn |
|---|---|
| `table-lamp` | Table lamp |
| `telly` | Telly |
| `router` | Broadband box |
| `smoke-alarm` | Thing on the ceiling |
| `double-socket` | Double socket |
| `fairy-lights` | Fairy lights on the mantelpiece |

Only the hazards and red herrings a level lists are drawn, so a scene can be reused with fewer of them.

## bathroom-zones: slots

- `zone-1`: Above the bath, up to 2.25 m
- `zone-0`: Inside the bath
- `zone-2`: 0.6 m out from the bath
- `outside`: In the bathroom, past zone 2
- `beyond`: 2.5 m or more from zone 1

## safe-zones: slots

- `open-wall`: Middle of the wall, nothing nearby
- `diagonal`: Slanting line between fittings
- `ceiling-band`: Within 150 mm of the ceiling
- `corner-band`: Within 150 mm of the corner
- `vertical`: Straight up from a fitting
- `horizontal`: Straight across from a fitting
- `skirting`: Along the bottom of the wall

## Item art for `place` levels

`socket`, `shaver`, `bath-light`, `downlight`, `light`, `pendant`, `pull-cord`, `switch`, `towel-rail`, `fused-spur`, `mirror`, `cable-vertical`, `cable-horizontal`, `cable-diagonal`, `cable-top`, `cable-corner`, `cable-bend`, `picture`, `nail`, `shelf`, `drill`

Anything else shows its label on a plain card.
