# Reusable Prompts — Dark Crimson Editor & Designer Hero Section

This file stores the exact prompts used to generate the visual layers and build the interactive website hero section saved in `D:\website anti`.

---

## 1. Master Web Hero Prompt (Full Recreation / Iteration)

```text
Create a full-viewport (100vh) luxury dark-crimson editorial portfolio hero section for a video editor and visual designer, matching a moody ink-brush studio aesthetic with an interactive ember-reveal cursor portal.

Layout & Visual Design:
- Background: Deep obsidian-to-blood-crimson gritty textured plaster/canvas (#0c0303 -> #54120c) with bold diagonal black sumi-e ink brush strokes sweeping behind the right-aligned portrait subject, subtle film grain, and dark left/top/bottom editorial vignettes for crisp readability.
- Top Navigation Bar: Left-aligned 4-point star sparkle icon + serif brand wordmark ("lakshmicrafts.sj"). Right-aligned minimal links: "About v" (dropdown), "Work v" (dropdown), "Pricing", and "Showreel".
- Left Content Column:
  - Eyebrow kicker (bold Inter sans): "Cut Sharp. Design Loud."
  - Main Headline (2-line editorial serif — Newsreader 500, large fluid scale):
    "The Editor Who Shapes"
    "Before You Blink"
  - Subtitle (2-line muted off-white sans):
    "Cinematic edits, brand visuals, and motion design for creators
    and founders — crafted in the shadows, delivered with precision."
  - Dual pill CTA buttons:
    - Solid warm cream pill (#ede7df, dark text): "Start a project ->"
    - Translucent outlined pill: "See the work ->"
- Bottom-Left Metrics Row (3 columns separated by subtle vertical hairlines):
  - "140+" / "Projects Delivered"
  - "06" / "Years Behind the Lens"
  - "48h" / "To First Rough Cut"

Interactive Effects (HTML5 Canvas, zero external dependencies):
- Layer 1 (Base + Reveal Canvas): Renders the base editorial portrait and a pixel-aligned stealth dark-mode alter-ego reveal image (`assets/hero-base.jpg` & `assets/hero-reveal.jpg`). Moving the mouse/touch drags an organic spring-damped liquid-flame portal ribbon with harmonic edge turbulence and a 4-pass glowing ember rim (deep crimson halo -> fiery orange bloom -> bright amber edge -> incandescent peach-white core filament). Includes a gentle autonomous showcase sweep before user interaction.
- Layer 2 (Micro-Glyph & Ember Canvas): Shimmering vertical matrix of crisp translucent editing/design micro-glyphs draped around the subject's silhouette and trailing diagonally toward the bottom-center metric, subtly pushed and warmed to amber when the cursor portal passes near. Spawns flying geometric ember shards off the portal rim proportional to velocity.
- Interactive Modals: Working "Start a project" commission modal (with service chips & form feedback) and "See the work" archive modal.
```

---

## 2. Base Hero Image Prompt (`assets/hero-base.jpg`)

```text
Create a widescreen 16:9 ultra-detailed cinematic hero background portrait image inspired by a moody dark crimson editorial portfolio website.
Use the exact man from the reference portrait photo. Keep his exact identity, face, confident warm smile, dark wavy voluminous hair, trimmed goatee/beard, posture, white/light-grey vertically striped button-up shirt with rolled sleeves, dark pants, hands, and Canon DSLR camera with the colorful sticker-wrapped telephoto lens hood — remove any watermark and remove the bright orange forest/trees background.
Place the man on the RIGHT side of the frame (centered horizontally around 68% from the left edge, mid-thigh up, generous headroom). Leave the entire LEFT 45% open, dark, and uncluttered for white headline typography.
Background: gritty textured crimson-burgundy plaster/oil-paint canvas (#110303 deep shadows on the left/edges glowing into #61140d blood-red behind the subject) with bold diagonal black sumi-e acrylic ink brush strokes sweeping behind him on the right.
Lighting: cinematic low-key editorial photography with warm key light and subtle crimson/amber rim light so he blends seamlessly into the backdrop.
No text, no typography, no watermarks, no UI buttons, no floating particles, no fire rings.
```

---

## 3. Pixel-Aligned Reveal Layer Prompt (`assets/hero-reveal.jpg`)

```text
Edit the base 16:9 hero image as a pixel-aligned alternate state for an interactive cursor-reveal website hero.
CRITICAL: Keep the EXACT SAME 16:9 composition, exact pixel positions, framing, dark crimson plaster background, diagonal black sumi-e ink brush strokes, and the man's exact pose, silhouette, head, hair, eyes, eyebrows, shoulders, arms, hands, and torso position. Do NOT zoom, shift, crop, or move him.
Transform ONLY his outfit, lower face, camera, and lighting mood into a stealthy dark-mode Creative Director / Master Editor alter-ego:
- Replace his striped shirt with a sleek matte-black techwear/stealth armored jacket with layered dark obsidian/carbon-fiber shoulder guards, strapped forearm cuffs, and subtle dark crimson details.
- Add a minimal matte-black tactical lower-face half-mask covering nose bridge/mouth/chin while keeping his exact eyes, eyebrows, forehead, ears, and dark wavy hair clearly visible and unmistakably him.
- Transform his Canon DSLR and colorful wrapped lens into a sleek matte-black cinema camera & telephoto lens rig (identical shape and hand grip) with a subtle glowing ember-orange/crimson aperture ring and tiny red REC dot.
- Shift his lighting darker and more sculptural with warm ember-orange and deep crimson rim highlights along his hair, shoulders, masked jaw, and cinema lens.
- Keep the background identical to the base image. No text, no watermarks, no UI, no floating particles, no fire borders.
```

---

## File Structure

- `D:\website anti\index.html` — Semantic hero markup, navigation, dropdowns, stats, modals
- `D:\website anti\styles.css` — Full editorial layout, responsive breakpoints, vignettes, film grain, animations
- `D:\website anti\script.js` — Liquid ember portal engine, pixel-aligned canvas masking, micro-glyph cloud, ember shards
- `D:\website anti\assets\hero-base.jpg` — Base 16:9 dark crimson editorial portrait
- `D:\website anti\assets\hero-reveal.jpg` — Pixel-aligned stealth dark-mode editor reveal portrait
- `D:\website anti\assets\original.jpg` — Backup copy of your original uploaded photo
- `D:\website anti\PROMPT.md` — These reusable prompts
