# gallery-additions

Everything in this folder is **new**: it was built because the dev team's gallery (animation.tandemloop.tech/gallery) showed
a template or element we did not have. The gallery was only the list of what was missing. The look is ours:
tinted nodes, focus walk, pills, `Card`, `WordReveal`, theme colours and springs. See `GALLERY-GAP-ANALYSIS.md` (project root).

In the Remotion Studio sidebar they all appear together under **0-New-From-Gallery** (Diagrams, Text-and-Layout, Story-Verbs, Extra-Layouts-of-Existing); the list is in `src/previews/galleryAdditions.ts`.

Each component still registers in its own group's `index.ts` (so the registry and Story Studio see it as before) and
has its previews in `src/previews/<group>.tsx`. Only the source files live here.

## What is here

| Group | Component | Replaces the gallery's |
|---|---|---|
| diagram | `Compare` | before-after (a side by side with a VS badge) |
| diagram | `FlowShape` | converge / diverge / transform |
| diagram | `SequenceDiagram` | exchange |
| diagram | `ArchitectureDiagram` | architecture |
| diagram | `StateMachine` | state machine |
| diagram | `DataStructure` | array, linked list, stack, queue |
| diagram | `MessageAnatomy` | anatomy (URL, request, token) |
| diagram | `GitGraph` | git graph |
| diagram | `AlgorithmTrace` | trace |
| diagram | `nodeKit` | shared look for the diagrams above (not a component) |
| text | `CodeScene`, `Body`, `Callout`, `TitleScene` | code notes layouts, body, callout, title |
| visual | `Logo` | logo |
| layout | `CardGrid` | card collection |
| focus | `PacketSend` | send / fail / wait / stream |
| focus | `VisitRing` | visit |
| focus | `StatusMark` | mark |
| focus | `Shake` | shake |
| focus | `SetText` | set |
| focus | `CloneMerge` | clone / merge |
| focus | `Carry` | carry |
| focus | `ZoomInto` | into |

## Changes to existing components (these could not move)

They are extra layouts or options on components we already had, so they stay in their own folders:

- `diagrams/Timeline.tsx`, `TimelineScenes.tsx`: `layout` ribbon / camera / filmstrip / vertical, `entrance`, `order`, `pace`, `cardSide`
- `diagrams/CycleDiagram.tsx`: `layout: 'arc'`
- `diagrams/ProcessSteps.tsx`: `layout: 'grid'`
- `diagrams/Flowchart.tsx`, `flowLayout.ts`: `auto` placement
- `data/ComparisonTable.tsx`: `keyRow`
- `html-templates/variations/timeline-component/`: the HTML timeline set

## Rule for new gallery gaps

Put new components here, register them in their group's `index.ts`, add previews, and add a row to the table above.
