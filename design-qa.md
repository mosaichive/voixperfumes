# VOIX intro verification

Source: `/Users/mosaic/Desktop/Screen Recording 2026-10-06 at 10.06.12 PM.mov`, sampled in `../work/frames/reference.png`.
Implementation: `../work/intro-desktop.png`, `../work/intro-slit.png`, `../work/intro-mobile.png`, `../work/intro-ultrawide.png`.
Combined comparison: `../work/comparison.png`. Reference includes browser chrome; comparison is proportional rather than pixel exact. Desktop capture is 1440×900 CSS/pixel dimensions at 1x; mobile 390×844; ultrawide 2560×1080. Comparison composite uses equal 720×450 regions; source browser chrome makes its content region slightly shorter. Original monogram is intentionally replaced with the existing VOIX vector.

Full view and original-resolution focused brand inspection: small centered vector, delayed tracked wordmark, subtle split gold axis, opaque near-black field. Slit capture shows live announcement/hero content through the center. Measured panel translations are symmetric. No actionable visual differences beyond the requested brand adaptation and the specified warm background range.

Timing refinement before final capture: wordmark completion adjusted from 1300ms to 1250ms to allow a 400ms hold. Mark animation retains its clock until 1650ms so hydration timing is accounted for. Fade is 250ms, curtain is 400ms, normal total approximately 2300ms.

Browser checks: hard reload replays; Fragrance → For Her → home → browser back does not replay; mobile and ultrawide mark centers are exactly (195,422) and (1280,540); overlay detaches and document overflow is restored. No browser error logs. Six tests pass, including readiness timeout, slow-image resolution, reduced-motion duration, scroll input cleanup and route-child replacement. TypeScript and production build pass. New component/tests pass ESLint.

Residual gaps: reduced-motion and slow-network behavior are covered by lifecycle tests, not emulated browser network/media sessions. Actual mobile-device frame-rate measurements were not performed. Existing page content/layout was preserved. No publication or remote sync performed.

final result: passed
