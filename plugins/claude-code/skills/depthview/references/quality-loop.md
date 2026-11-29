# The quality loop: build, measure, fix, until it passes

A 3D page is not finished when the code is written. It is finished when it has passed every
gate below, measured on the running page. This guide is the loop you run without being asked,
after the first build and after every change that follows. Do not hand the work back between
rounds: the developer wants the finished page, not a report of what is still wrong.

## The rule

**Never judge from the code. Never stop on a failed gate. Never claim a pass you did not
measure in this round.** A fix can break something that passed: after any source edit the
gates it could touch are measured again.

## One round

1. **Reload**: `open_preview { url }` (or the extension's page after hot reload).
2. **Measure** every gate that is not yet green, plus the ones the last edit could have broken.
3. **List** the failures, worst first. Pick the one with the largest effect on the picture.
4. **Find the cause**, not the symptom: where a tool gives `tryLive`, run it and compare
   screenshots; where it does not, change the value live (`set_value`, `set_look`,
   `set_effect`, `patch_shader`) and look. A fix that did not change the picture was not the
   cause: undo it.
5. **Write** the confirmed fix into the source. One cause per edit.
6. **Record** one line in the scorecard: gate, before, after.
7. Next round.

Fix causes in this order, because each one changes how the later ones look:
errors, then resolution and edges, then light and exposure, then materials, then composition
and copy, then motion, then lens effects, then performance, then the phone.

## The gates

A gate passes on numbers where a tool gives them, and on your answer from the picture where
it cannot. All of them, in this order.

| #   | Gate        | Measure with                                               | Passes when                                                                                                                |
| --- | ----------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1   | Runs clean  | `get_errors`, `diagnose`                                   | No error, no failed shader, no warning from three.js about deprecated or missing things                                    |
| 2   | Sharp       | `audit_visuals { scroll: [0, 25, 50, 75, 100] }`           | No `canvas-upscaled`, `target-upscaled`, `pixel-blocks`, `soft-picture`; `measured.sharpEdgeWidth` between 1 and 1.6       |
| 3   | Clean edges | same call (the `antialiasing` guide)                       | No `jagged-edges`; `measured.hardEdgeShare` under 0.5 at every stop; no shimmer between two scroll positions 1 % apart     |
| 4   | Lit         | `get_lighting`, `get_realism`, `review_site`               | No `glare`, `clipped-highlights`, `flat-frame`, `banding`; no lighting issue; realism 90 or more (the `lighting` guide)    |
| 5   | Composed    | `review_site`, then its pictures                           | No high or medium issue; every `lookFor` answered yes; subject and copy never overlap                                      |
| 6   | Moves well  | `audit_camera_motion`, `audit_motion`                      | Camera score 85 or more with no high issue; no `teleport`, `scroll-jump`, `frozen-at-rest`, `animating-out-of-view`        |
| 7   | Fast        | `get_performance`, `get_resources`                         | Frame time p95 under 16.7 ms in the extension (in the preview: no worse than before the last change); draw calls under 100 |
| 8   | Phone       | `review_site { phone: true }`, `set_viewport` 390 × 844 @3 | Gates 2, 3 and 5 pass at phone size; copy readable; frame time holds                                                       |
| 9   | Taste       | the self-critique of the `creative-direction` guide        | Every question 7 or more, answered from the pictures                                                                       |
| 10  | Fresh eyes  | the `second-opinion` prompt (a new agent, pictures only)   | Nothing it names is high; what it names is fixed or answered                                                               |

Gates 1 to 8 are measured. 9 and 10 are judged, and only after 1 to 8 are green: taste spent
on a page with a glare over it is wasted.

## With a reference: the match gate comes first

When the brief names a reference and `capture_reference` has read it, one more gate runs
before the ten:

| #   | Gate    | Measure with                              | Passes when                                                                                 |
| --- | ------- | ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| 0   | Matches | `match_reference`, then `{ phone: true }` | `match` 85 or more on desktop and phone; no high difference left; the pictures agree by eye |

It comes first because it moves the most: page length, sections, type and camera keys all
change while it is open, and every other gate would have to be measured again after each.
Close it, run gates 1 to 8, then `match_reference` once more: a fix for a glare or an edge
can move a stop. The `reference-build` guide has the loop and what the score cannot see.

## The scorecard

Keep it in your working notes and give it to the developer at the end, with the pictures.

```
round  gate          before                         after
1      runs clean    1 shader failed (label)        0
1      clean edges   hardEdgeShare 0.86 @ 50 %      0.31
2      lit           glare @ 0 %, exposure 1.4      none, exposure 1.0, key 2.2
3      composed      copy over subject @ 75 %       view offset -0.18, clear
...
final  1 ✓ 2 ✓ 3 ✓ 4 ✓ 5 ✓ 6 ✓ (91) 7 ✓ (11.8 ms) 8 ✓ 9 ✓ 10 ✓
```

## When a gate will not pass

- **Same failure three rounds running**: stop repeating the fix. Read the guide for that area
  again (`get_guide`), read `three_docs` for the class involved, and change the approach, not
  the number. A value tuned three times is the wrong lever.
- **Two gates fight** (anti-aliasing against frame time, bloom against glare, a long camera
  move against a short page): the earlier gate in the table wins, and the later one is met by
  doing less of the costly thing, never by accepting the fault.
- **The fault is a decision** (pixel art, heavy depth of field, a deliberate hard cut): confirm
  with the developer once, write it in the scorecard as intended, and stop measuring it.
- **Outside what you can change** (a slow machine, a third-party embed): say so with the
  measurement, and go on with the rest.

## Budget

Six to ten rounds is normal for a page built from nothing; two to four for a change to an
existing one. There is no round limit while a measured gate is red and you still have a
cause to try. Stop when all ten are green, or when the only red gates are ones marked as a
decision or as outside your reach, and say which.

## What to hand over

1. The pictures of every stop, desktop and phone.
2. The scorecard.
3. What the idea is and where the signature moment sits, in two lines.
4. What the developer can now place by hand in the extension: the view of each section and
   the flow between them.
5. Anything left red, with its measurement and why.

Never: "it should look good now", a list of what you changed with no picture, or a score
without the round it was measured in.
