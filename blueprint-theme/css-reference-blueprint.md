---
title: Bearblog Blueprint CSS Reference
description: Installation and customization reference for the Blueprint technical blog theme
---

Blueprint is a minimal Bear Blog theme for technical demos, code-heavy
walkthroughs, security notes, and architecture diagrams. It has no external
font or JavaScript dependency.

## Files

| File | Purpose |
|------|---------|
| [bearblog-blueprint.css](./bearblog-blueprint.css) | Complete theme stylesheet |
| [blueprint-mermaid.js](./blueprint-mermaid.js) | Optional Mermaid renderer |
| [dataops-copilot-post.md](./dataops-copilot-post.md) | Bear-ready DataOps article using diagrams, screenshot evidence, and metric cards |
| [css-reference-blueprint.md](./css-reference-blueprint.md) | Installation and markup reference |

## Install the theme

1. Copy the full contents of [bearblog-blueprint.css](./bearblog-blueprint.css).
2. Open **Design** then **Custom CSS** in your Bear Blog dashboard.
3. Paste the stylesheet and save the design.
4. Use the optional markup in this guide when a post contains diagrams, a
   sequence, a callout, or a terminal transcript.

No Footer Directives or JavaScript are required for the base theme. Add the
optional Mermaid integration only when a blog uses Mermaid diagrams.

> [!IMPORTANT]
> CSS cannot render Mermaid source. Install the optional JavaScript integration
> below before publishing a post with `<pre class="mermaid">`. If the source
> remains visible as a code block, check the page source for
> `[data-processed="true"]`; its absence means the Footer Directive did not run.

## Design system

The light theme uses a warm paper background, ink text, a cobalt accent, and a
quiet blue grid for diagrams. Dark mode follows the reader's operating system.
Syntax colors remain readable against the same terminal-like code surface in
both modes.

The site title and navigation share one compact masthead. On screens up to 560
pixels wide, the navigation moves to a second row. Post content also starts close
to the header instead of leaving a large blank lead-in.

### Core variables

| Variable | Purpose | Default |
|----------|---------|---------|
| `--color-background` | Page background | `#f6f7f3` |
| `--color-surface` | Cards, diagrams, and tables | `#ffffff` |
| `--color-foreground` | Main text | `#17212b` |
| `--color-muted` | Metadata and supporting text | `#637079` |
| `--color-primary` | Links, markers, and focus rings | `#155eef` |
| `--color-signal` | Warnings and highlighted terms | `#e65424` |
| `--content-width` | Reading width | `760px` |
| `--wide-width` | Wide diagrams and flows | `1080px` |
| `--post-title-size` | Fluid article title size | `2rem` to `3.35rem` |
| `--post-title-measure` | Article title line length | `22ch` |
| `--font-body` | Body font stack | System sans-serif |
| `--font-mono` | Code and metadata font stack | System monospace |

Change a variable inside the existing `:root` block. Dark-mode values live in
the `@media (prefers-color-scheme: dark)` block.

```css
:root {
  --color-primary: #6d3eff;
  --content-width: 800px;
}
```

## Reading layout

Main text stays within a narrow measure for long technical explanations. Headings
use compact spacing, strong hierarchy, and a small cobalt square before each
level-two heading.

These elements stay aligned with the reading column:

* Post paragraphs
* Lists
* Blockquotes
* Tables
* Standard images
* Code blocks

Add `wide` to a diagram, flow, figure, or code block when it needs room to
breathe:

```html
<figure class="diagram wide">
  <img src="architecture.svg" alt="Service architecture">
  <figcaption>Request path through the demo environment</figcaption>
</figure>
```

## Code blocks

Normal Markdown fenced code is styled as a dark, horizontally scrollable
console. Inline code uses a compact outlined treatment.

````markdown
```python
def trace(event):
    print(event)
```
````

Add a custom label when authoring raw HTML in a post:

```html
<pre data-label="src/auth.py"><code>def authorize(user):
    return user.is_active
</code></pre>
```

Use the `terminal` class for command transcripts:

```html
<pre class="terminal"><code>$ curl -I https://example.com
HTTP/2 200
</code></pre>
```

The stylesheet includes token colors for common Pygments classes. It does not
alter line breaks or inject syntax highlighters.

## Flow diagrams

The `flow` component creates an accessible, responsive sequence without
JavaScript. Direct children become nodes, and CSS inserts the connecting arrows.

```html
<div class="flow" aria-label="Webhook processing flow">
  <span>Client</span>
  <span>Gateway</span>
  <span>Queue</span>
  <span>Worker</span>
</div>
```

Add `wide` for long flows:

```html
<div class="flow wide" aria-label="Release pipeline">
  <span>Commit</span>
  <span>Test</span>
  <span>Build</span>
  <span>Sign</span>
  <span>Deploy</span>
</div>
```

On narrow screens, nodes stack vertically and the arrows point downward.

## Diagram images and Mermaid

Wrap screenshots, exported diagrams, or SVG files in `.diagram` for a paper-grid
canvas:

```html
<figure class="diagram">
  <img src="request-flow.svg" alt="Request flow from browser to worker">
  <figcaption>Figure 1: Request handling path</figcaption>
</figure>
```

Install the optional renderer:

1. Open **Design** then **Footer Directives**.
2. Paste the full contents of [blueprint-mermaid.js](./blueprint-mermaid.js)
   inside `<script>...</script>` tags.
3. Keep other script blocks in the Footer Directives.

```html
<script>
/* Paste the full contents of blueprint-mermaid.js here. */
</script>
```

The integration loads Mermaid 11 from jsDelivr only when a page contains a
`.mermaid` block. It uses strict rendering and follows the reader's light or
dark system preference. Changing that preference redraws the diagrams with the
matching Blueprint palette.

The live page should contain an SVG inside `pre.mermaid` after loading. A
successful render also adds `data-processed="true"` to the `pre` element. If a
block retains only its text, confirm that the script block was saved in Footer
Directives and not mixed into the post body.

Place Mermaid source in a `pre` with the `mermaid` class:

```html
<pre class="mermaid">
flowchart LR
  A[Request] --> B[Policy]
  B --> C[Result]
</pre>
```

The grid-backed frame remains visible before the renderer loads. If the CDN is
blocked, the original diagram source remains readable and the page reports the
rendering error in the browser console.

For a dense architecture diagram, add `diagram-scroll` to its `.diagram` figure.
The optional renderer preserves the SVG's natural width instead of shrinking
labels to fit the page. A `46rem` minimum canvas is the fallback before rendering.
The figure scrolls horizontally; make it keyboard-focusable and describe this
behavior. Install the updated CSS and Mermaid script together to use this sizing:

```html
<figure class="diagram wide diagram-scroll" tabindex="0" role="group" aria-label="Architecture diagram. Scroll horizontally on small screens.">
<pre class="mermaid">
flowchart TB
  A[Agent] --> B[Knowledge base]
</pre>
<figcaption>Agent retrieval architecture</figcaption>
</figure>
```

## Screenshot evidence

Use `.screenshot` for uncropped product screenshots, with optional `wide` for
desktop detail. Link the image to its original URL so readers can inspect small
labels without a lightbox script. Set the real image dimensions to reserve space
while loading. Do not recolor screenshots in dark mode.

```html
<figure class="screenshot wide">
<a href="portal.webp" target="_blank" rel="noopener noreferrer">
<img src="portal.webp" width="1200" height="600" loading="lazy" decoding="async" alt="Azure resources used by the agent">
</a>
<figcaption>Select the screenshot to view the original.</figcaption>
</figure>
```

Keep dense source images in native `details` elements when a Mermaid diagram or
HTML table already presents their contents. Omit `wide` from figures inside
`details` so they stay within the disclosure.

## Metric cards

Use a `.metrics` description list for evaluation snapshots or measured results.
Each card has a label (`dt`), a value (`dd`), and optional context (`small`).
Cards wrap to the available width without JavaScript.

```html
<dl class="metrics" aria-label="Evaluation snapshot">
<div><dt>Groundedness</dt><dd>100%<small>14 / 14 scored cases</small></dd></div>
<div><dt>Task completion</dt><dd>70%<small>14 / 20 scored cases</small></dd></div>
<div><dt>Tool selection</dt><dd>N/A<small>Not scored</small></dd></div>
</dl>
```

Retain per-metric denominators and missing values rather than presenting them as
uniform pass rates. The [DataOps article](./dataops-copilot-post.md) pairs its
cards with the original screenshot for verification.

## Walkthrough steps

Use an ordered list with the `steps` class for procedures:

```html
<ol class="steps">
  <li>
    <strong>Capture the request</strong>
    <p>Start with the smallest reproducible input.</p>
  </li>
  <li>
    <strong>Trace the boundary</strong>
    <p>Record what enters and leaves each component.</p>
  </li>
  <li>
    <strong>Verify the result</strong>
    <p>Compare the observed output with the expected invariant.</p>
  </li>
</ol>
```

CSS adds zero-padded step numbers and a connecting line. The list remains
ordered for screen readers.

## Callouts

Markdown blockquotes receive the default callout style. For a stronger semantic
signal, author an HTML callout:

```html
<div class="callout tip">
  <p><strong>Tip</strong></p>
  <p>Run the trace before changing the configuration.</p>
</div>

<div class="callout warning">
  <p><strong>Warning</strong></p>
  <p>This step sends data to the configured endpoint.</p>
</div>
```

Available variants are:

* `.tip`
* `.success`
* `.warning`
* `.caution`
* `.danger`

## Expandable notes

Use native `details` and `summary` elements for optional setup, longer logs, or
alternate paths:

```html
<details>
  <summary>Show the full debug trace</summary>
  <pre><code>request_id=0192f6a
status=200
</code></pre>
</details>
```

## Responsive and accessible behavior

* Content uses fluid type and viewport-aware spacing
* Flows become vertical on screens up to 720 pixels wide
* Code blocks scroll horizontally without compressing the code
* Focus rings remain visible for keyboard navigation
* Color contrast is adjusted in dark mode
* Motion transitions respect reduced-motion preferences
* Navigation, footer, and pagination are hidden for printing

## Recommended post structure

A technical walkthrough is easiest to scan when it follows this sequence:

1. State the problem and expected result
2. Show the architecture or request flow
3. Present the smallest reproducible command or snippet
4. Walk through the implementation as numbered steps
5. Add an expandable trace for optional detail
6. Close with the verified result and limitations
