# Self-hosted fonts

Cortex serves its own fonts so pages render without third-party requests. Each file is a Latin subset in WOFF2. A browser downloads a face only when the page uses it.

| File | Family | Role | License |
| :--- | :--- | :--- | :--- |
| `overused-grotesk-vf-latin.woff2` | Overused Grotesk (variable, weight 300 to 900) | Headings and interface | SIL Open Font License 1.1, see `OFL-overused-grotesk.txt` |
| `source-serif-4-opsz-latin.woff2` | Source Serif 4 (variable, optical size and weight) | Lesson reading text | SIL Open Font License 1.1, see `OFL-source-serif-4.md` |
| `source-serif-4-opsz-italic-latin.woff2` | Source Serif 4 Italic | Emphasis in lessons | SIL Open Font License 1.1, see `OFL-source-serif-4.md` |
| `departure-mono-latin.woff2` | Departure Mono | Labels and the accent word in headings | MIT, see `LICENSE-departure-mono.txt` |
| `jetbrains-mono-wght-latin.woff2` | JetBrains Mono (variable weight) | Code | SIL Open Font License 1.1, see `OFL-jetbrains-mono.txt` |

Overused Grotesk was subset to Latin with `pyftsubset` (fontTools) from the upstream variable font. The other files come from the Fontsource builds of the upstream fonts.

The `@font-face` rules live in `src/styles/cortex.css`. The system font stacks stay as fallbacks, so text renders immediately and swaps when a font arrives.
