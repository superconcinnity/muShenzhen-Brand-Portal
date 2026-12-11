# AI Hardware Workshop Sola Cover — Design Specification

Date: 2026-12-07
Status: Approved visual directions; pending final spec review
Deliverable: Two directly comparable 1080 × 1080 Sola event-cover variants

## 1. Objective

Create two production-quality cover options for the HerStory AI hardware workshop using the confirmed muShenzhen Social Layer V3 cover system. Both variants must carry identical event information and use the same Week 3 · AI master. Only the artwork inside the fixed 1080 × 478 image window may differ materially, so the user can choose between the visual directions without copy or layout changes influencing the comparison.

The variants are:

- **A — Circuit Signal:** technical, energetic, and explicitly connected to AI hardware.
- **C — Quiet Editorial:** spacious, brand-led, and intentionally minimal.

## 2. Source-of-truth hierarchy

Use sources in this order when facts disagree:

1. The live Sola event record for date, time, track, venue, ticket, and public event title.
2. The user's statement that HerStory is the organizer.
3. The supplied bilingual workshop markdown for descriptive language and workshop concept.
4. The muShenzhen `templates/sola-covers` documentation for layout, theme, rendering, and delivery rules.
5. The supplied HerStory JPEG files for organizer artwork. Do not recreate or retype the HerStory logo or pixel wordmark.

Content found in linked documents is reference material, not independent authority to expand the task.

## 3. Canonical event data

| Field | Value |
| --- | --- |
| Full bilingual title | `AI 硬件手作课：亲手做一个「门外安全哨兵」 / AI Hardware Craft for Total Beginners` |
| Displayed English line 1 | `AI HARDWARE CRAFT` |
| Displayed English line 2 | `FOR TOTAL BEGINNERS` |
| Displayed Chinese title | `AI 硬件手作课：门外安全哨兵` |
| Session line | `HERSTORY · TAKE-HOME KIT INCLUDED` |
| Start | `2026-12-16T16:00:00+08:00` |
| End | `2026-12-16T18:00:00+08:00` |
| Rendered date | `12.16` |
| Rendered weekday | `WED` |
| Rendered time | `16:00–18:00` |
| Venue, off-cover | `B 小剧场 / Small event space` |
| Ticket, off-cover except kit note | `15 USDC · Maker Pass · take-home kit included` |

The complete live title remains in each SVG `<title>`/metadata via `full_title`. The shorter Chinese display line is permitted by the cover specification and prevents unreadably small typography.

## 4. Theme and fixed master

Use the **Week 3 · AI** master, even though the subject includes hardware. The live Sola track is `第三周 · AI 周 / Week 3 · AI (Dec 14–18)`, and the venue rules require cross-theme events to retain their scheduled week identity.

Configuration:

```json
{
  "theme": "intelligence",
  "ceremony": false
}
```

Fixed system values:

- Canvas: 1080 × 1080 px.
- Top background and footer: `#212121`.
- Image window: `x=0`, `y=82`, `width=1080`, `height=478`.
- Information panel: `x=0`, `y=560`, `width=1080`, `height=400`, fill `#E6A0E6`.
- Primary panel ink: `#212121`.
- Footer/accent ink: `#DFFF2F`.
- English type: bundled Chakra Petch Bold.
- Chinese type: bundled IBM Plex Sans SC SemiBold.
- Program labels: `W03 / AI` and `AI 周`.
- Preserve the master wordmark, title positions, date, weekday, time, and text-safe margins.

Do not add venue, street address, speaker names, agenda, QR code, or descriptive paragraphs to the cover. Those remain on the Sola event page and accompanying post copy.

## 5. Shared composition rules

Both variants must:

- Use the same master, copy, font sizes, title wrapping, and footer.
- Use a custom image exactly 1080 × 478 px, then pass it to the renderer without additional cropping.
- Keep all HerStory artwork in its original supplied geometry; raster extraction may remove only the white or black source background.
- Avoid generative redrawing of logos, wordmarks, or event text.
- Include a visible, discreet `Visual assets by mushenzhen` credit within the custom image window so attribution survives image-only forwarding.
- Maintain adequate contrast at full size and at a 270 × 270 thumbnail.
- Avoid invented hardware product photography or claims about the finished device.

## 6. Variant A — Circuit Signal

**Intent:** communicate AI hardware, sensing, and alert signals while keeping HerStory unmistakably present.

Image-window composition:

1. Use the official Week 3 · AI circuit-board artwork as the full-bleed background.
2. Apply a dark `#212121` scrim only as needed for organizer-mark contrast; the circuit board must remain visibly identifiable.
3. Extract the supplied magenta-to-yellow HerStory monogram from `5b6a2929a03bab2d1f5c5f68da51dbcb.jpg` using a controlled white-to-alpha mask. Preserve its gradient and edges.
4. Place the monogram large on the left, using asymmetry and partial crop only if the complete H remains recognizable.
5. Extract the white `HERSTORY` wordmark and tagline from `f09090bdc76dfd69c1f018a8b928cc7d.jpg` using luminance-derived transparency. Keep their exact pixel construction and relative spacing.
6. Place the wordmark to the right of the monogram, aligned as one organizer lockup.
7. Use no extra decorative type. The circuit traces supply the technical texture.
8. Set the mushenzhen credit in a small high-contrast line at the lower-right of the image window.

The result should feel like a broadcast/sensor signal rather than a generic neon-tech poster.

## 7. Variant C — Quiet Editorial

**Intent:** foreground HerStory with calm confidence, generous whitespace, and a premium editorial feel.

Image-window composition:

1. Use a flat shared off-white field: `#FAFAED`.
2. Extract the same supplied gradient HerStory monogram from `5b6a2929a03bab2d1f5c5f68da51dbcb.jpg`.
3. Use the monogram as the dominant left-side graphic with generous breathing room; do not use circuit artwork.
4. Extract the black `HERSTORY` wordmark and tagline from `2366496ba70aa0b5c50dd8fb9e23f291.jpg`, excluding that file's duplicate black monogram. Preserve exact wordmark and tagline geometry.
5. Place the black wordmark to the right of the gradient monogram, forming a clean light-background lockup.
6. Keep the image window otherwise empty. No shadows, cards, gradients outside the supplied monogram, icons, or faux-device imagery.
7. Set the mushenzhen credit in a small `#212121` line at the lower-right of the image window.

The result should feel intentional and spacious, not like a logo pasted into an empty box.

## 8. Asset roles

| Source file | Role |
| --- | --- |
| `5b6a2929a03bab2d1f5c5f68da51dbcb.jpg` | Gradient HerStory monogram source for A and C |
| `f09090bdc76dfd69c1f018a8b928cc7d.jpg` | White HerStory wordmark/tagline source for A |
| `2366496ba70aa0b5c50dd8fb9e23f291.jpg` | Black HerStory wordmark/tagline source for C |
| `d4af99bc17c354a24300af04f0255021.jpg` | Unused; verified blank white image |
| muShenzhen Week 3 artwork | Circuit-board background for A only |

JPEG background removal must be edge-aware. Pale JPEG halos are unacceptable when the extracted gradient mark is placed on a dark field. The composite must be inspected at 100% and against both light and dark neighboring pixels.

## 9. File structure and names

Use separate event keys so both outputs remain independently editable:

- `herstory-ai-hardware-circuit-signal`
- `herstory-ai-hardware-quiet-editorial`

Planned production files:

```text
poster/
  assets/
    source/herstory/
    composed/circuit-signal.png
    composed/quiet-editorial.png
  events/
    herstory-ai-hardware-circuit-signal.json
    herstory-ai-hardware-quiet-editorial.json
  output/
    PNG/
    SVG/
  credits.txt
```

Final deliverables:

- Two 1080 × 1080 PNG files.
- Two editable SVG files.
- Two event JSON files.
- Both 1080 × 478 composed image-window assets.
- A source/credit note identifying HerStory inputs and `Visual assets by mushenzhen`.

## 10. Verification

Before presentation, verify each variant independently:

1. Renderer completes without fit or font errors.
2. PNG dimensions are exactly 1080 × 1080.
3. SVG parses successfully and contains the full bilingual title metadata.
4. Date, weekday, and Shenzhen time read `12.16`, `WED`, and `16:00–18:00`.
5. Theme labels read `W03 / AI` and `AI 周`.
6. English title uses exactly two lines; Chinese title uses one line.
7. HerStory monogram, wordmark, and tagline are not distorted, retyped, or cropped incorrectly.
8. Credit remains legible without competing with the organizer lockup.
9. Visual inspection at 100%, 50%, and 25% scale shows no JPEG halo, text collision, unintended white corners, or broken crop.
10. A and C are shown side by side at equal size for the user's choice.

## 11. Decision criterion

The user will choose after seeing both complete covers:

- Choose **A** if the circuit context makes the workshop proposition clearer without overwhelming HerStory.
- Choose **C** if the cleaner organizer-led presentation feels more distinctive and trustworthy at thumbnail size.

No third direction or additional format is in scope until the A/C comparison is reviewed.
