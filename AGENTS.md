<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- O mês da leva de um vídeo é `videos.competence_month`; prazo e competência são independentes para preservar pendências entre meses.
- Workflow ordering uses the existing video position field and an invoker RPC for atomic multi-row updates, so failed moves do not leave partial ordering.
- Video history reads the existing activity log; database triggers audit operational changes across every entry point without duplicating status/assignment events.
- Contextual next-stage actions and team lookup live in a shared operations module to keep cards and video details consistent.
- Batch views group existing video batch IDs by client and competence month through a shared pure helper; progress uses all monthly rows, not filtered rows, to keep delivery totals accurate without a new batch entity.
- Finance figures come from a shared pure helper: month value follows competence month, package usage counts linked videos (legacy unlinked ones by client family and creation date within the package period), so finance never depends on the old quota counter.
- Copilot voice records with MediaRecorder and transcribes via /api/transcribe (browser speech recognition is unreliable in embedded previews); chat auth headers are read per request.
- The signed-in app uses a top navigation bar with grouped dropdowns and a framed glass content panel, mirroring the landing-page product mockup so the app and sales page feel like one product.
- Copilot speech defaults to device voice; optional personal OpenAI voice streams through the shared ordered queue, so voice costs never apply unless a user connects their own key.
- Agency calculator math lives in a pure price-calculator module separate from client pricing resolution, so tool changes never affect batch/finance pricing.
- Shared surface utilities in src/styles.css (card-ref, card-featured, btn-cta, panel-landing, chip-ref, glass-apple, eclipse-*) style both the landing page and the signed-in app, so the two stay one visual language; prefer them over ad-hoc shadows/glows.
- Cursor spotlight is one global pointer listener (src/lib/spotlight.ts) setting --mx/--my on hovered panels plus CSS ::before layers, so every card gets hover light without per-component code.
- Visual templates live in src/lib/themes.ts and are a per-user preference applied as inline CSS variables on <html>; the "marca" template defers to workspace branding, so personal looks never change the agency's saved brand.
- Guided tours (steps in src/lib/tours.ts, runner in src/components/guided-tour.tsx) target data-tour attributes and advance on real actions; first-login auto-start is tracked on profiles.tour_completed_at so it follows the account across devices.
- Personal AI provider keys are encrypted server-side per user and never readable by browser code, so connecting Claude or OpenAI cannot expose credentials across workspace members.
- Visual effects and performance controls are per-user preferences applied as root classes and variables, so expensive effects can be disabled globally without per-screen code.
- Subscription prices live in a pure plan module separate from agency pricing, so sales-page offers never change client billing.
