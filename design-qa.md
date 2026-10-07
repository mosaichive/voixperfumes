# VOIX intro verification

Source: `/Users/mosaic/Desktop/Screen Recording 2026-10-06 at 10.06.12 PM.mov`, sampled in `../work/frames/reference.png`.
Implementation: `../work/intro-desktop.png`, `../work/intro-slit.png`, `../work/intro-mobile.png`, `../work/intro-ultrawide.png`.
Combined comparison: `../work/comparison.png`. Reference includes browser chrome; comparison is proportional rather than pixel exact. Desktop capture is 1440×900 CSS/pixel dimensions at 1x; mobile 390×844; ultrawide 2560×1080. Comparison composite uses equal 720×450 regions; source browser chrome makes its content region slightly shorter. Original monogram is intentionally replaced with the existing VOIX vector.

Full view and original-resolution focused brand inspection: small centered vector, delayed tracked wordmark, subtle split gold axis, opaque near-black field. Slit capture shows live announcement/hero content through the center. Measured panel translations are symmetric. No actionable visual differences beyond the requested brand adaptation and the specified warm background range.

Timing refinement before final capture: wordmark completion adjusted from 1300ms to 1250ms to allow a 400ms hold. Mark animation retains its clock until 1650ms so hydration timing is accounted for. Fade is 250ms, curtain is 400ms, normal total approximately 2300ms.

Browser checks: hard reload replays; Fragrance → For Her → home → browser back does not replay; mobile and ultrawide mark centers are exactly (195,422) and (1280,540); overlay detaches and document overflow is restored. No browser error logs. Six tests pass, including readiness timeout, slow-image resolution, reduced-motion duration, scroll input cleanup and route-child replacement. TypeScript and production build pass. New component/tests pass ESLint.

Residual gaps: reduced-motion and slow-network behavior are covered by lifecycle tests, not emulated browser network/media sessions. Actual mobile-device frame-rate measurements were not performed. Existing page content/layout was preserved. No publication or remote sync performed.

final result: passed

## Contact page — 2026-10-07
Source visual: /Users/mosaic/Desktop/Screen Recording 2026-10-07 at 4.43.27 PM.mov (5s form state), plus the user's explicit Contact specification.
Implementation: /Users/mosaic/Documents/Codex/2026-10-06/co/outputs/contact-desktop.png and contact-hero.png; mobile: contact-mobile.png in the same directory.
Combined comparison: /Users/mosaic/Documents/Codex/2026-10-06/co/outputs/contact-comparison.png.
Viewport: desktop 1280×900 CSS pixels, mobile 390×844. Browser capture is 1x. Comparison sheet is 2880×960 at 2x, both panels scaled to common width; source includes browser chrome and differs in scroll offset, so this is a composition comparison, not a pixel-perfect claim.
Findings: no blocking layout or interaction issues for the scoped VOIX adaptation. Existing Jost/Cormorant typography retained; warm ivory, near-black and gold tokens retained; two-column form and restrained bordered cards match the reference hierarchy. Existing imagery reused as requested. Approved extra address/phone rows intentionally increase sidebar height. One real location replaces three legacy branches. Desktop hero follows the explicit written brief. Social profiles are unavailable and remain unlinked labels; form is a clearly labeled mailto handoff, not server-side delivery. FAQs and order tracking use existing routes.
Focused evidence: desktop form screenshot confirms underlined controls, labels, button placement and contact values. Hero screenshot confirms split composition and typography. Mobile screenshot confirms stacking with no horizontal overflow.
Interactions: internal Home → Contact returns scrollY=0 and does not mount the initial loader; hero anchor works; empty form invalid, completed form valid; no submission or external message sent during QA. No console errors observed. Heading reveals use 10px/450ms; card reveals use 8px/400ms with 75ms stagger; reduced-motion disables transitions; shared gallery is static. Existing footer reused with a backwards-compatible separator prop for Contact only.
Follow-up: verified social profile URLs and an email delivery service are needed for live social navigation and server-delivered messages. Existing product photography is not a verified storefront photo.
final result: passed
