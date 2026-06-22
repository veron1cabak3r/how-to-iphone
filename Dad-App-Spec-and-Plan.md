# How To iPhone. Product & Technical Spec

*Draft v2 · June 22, 2026*

## 1. What it is

An app that helps a less-techy person (the "dad") figure out how to do something on their phone — whether that's inside another app **or** in the phone's own Settings (brightness, Wi-Fi, text size, ringtone, etc.). The user tells the app **what they're stuck in** (by typing the name or uploading a screenshot) and **what they want to do** ("how do I send a photo to my granddaughter on WhatsApp?"). The app then shows **visual, step-by-step instructions** — annotated images that look like the app's screen with an arrow or circle pointing exactly where to tap — and reads each step aloud for users who prefer to listen.

Think of it as a patient grown child who always answers, points right at the screen, and walks Dad through it one step at a time.

## 2. Who it's for

The primary user is an older or non-technical parent. Every design decision bends toward them:

- Large text and big tap targets.
- Plain language, zero jargon ("the blue button at the bottom," not "the compose action").
- One step shown at a time, with a big "Next" button.
- **Visual first** — each step shows a picture of where to tap; spoken/written words support the picture.
- Forgiving input — typos, vague questions, and "it's not working" are all expected.
- Reassuring, calm tone. Never makes the user feel dumb.

## 3. The core challenge (and our answer)

The original idea was that the app would *automatically know* the last app you used. **iOS does not allow this.** Apple sandboxes apps so a third-party app can't see what other apps you've opened. So instead the user tells us the app one of two easy ways:

1. **Type / say the app name.** Tap a big field, type "Instagram" (or use voice dictation). Recent apps can be saved as shortcuts.
2. **Upload a screenshot — for better, more accurate help.** The user screenshots the app they're stuck in and uploads it. AI vision reads the screenshot to identify the app *and* what's currently on screen, so instructions match exactly what Dad is looking at.

**App-version awareness.** App layouts change between versions, so the system actively tries to determine *which version* of the app the user is on — inferred from the screenshot's visual layout and/or confirmed by searching the internet — and tailors the instructions to that version. This is what lets us avoid vague "it might look different" hedging.

## 4. How a session flows

1. **Home screen.** One big question: *"What do you need help with?"* Plus two buttons: **Type the app** and **Upload a screenshot (for better help)**.
2. **Tell us the app + the goal.** e.g. App = "WhatsApp", Goal = "send a photo to my daughter." Uploading a screenshot here gives noticeably more accurate steps.
3. **App finds the accurate method.** The backend searches the internet for the current, correct way to do this in that app (and version) and combines it with the screenshot.
4. **Visual walkthrough.** Steps shown **one at a time**: a picture of the relevant screen with an arrow/circle on the exact spot to tap, a short plain-language caption, and a **"Read it to me"** button. Big **Back / Next** controls.
5. **Stuck?** A "This isn't working" button asks a quick follow-up ("Take another screenshot of what you see now") and regenerates from where they are.
6. **Done.** "Did that work?" → Yes saves it as a quick shortcut; No loops back to step 5.

## 5. Architecture

A native iOS app (built in SwiftUI, designed and coded with Claude) plus a Supabase backend that handles AI, web search, and image annotation. The backend keeps API keys off the device and lets us control accuracy and cost.

```
[ Native iOS app (SwiftUI, built with Claude) ]
   |  app name + goal + optional screenshot
   v
[ Backend (Supabase: auth, storage, functions) ]
   |  1) search internet for the accurate, current method (+ app version)
   |  2) read the uploaded screenshot (AI vision)
   |  3) build visual steps: annotate a real screen image with arrows/circles
   v
[ AI model (text + vision) + web search ]
   |  ordered visual steps + captions + spoken text
   v
[ Backend ] -> [ app shows one annotated step at a time, reads aloud ]
```

Key pieces:

- **Front end (native SwiftUI, built with Claude):** the screens, screenshot upload, step viewer with annotated images, voice playback. Native gives the best accessibility (Dynamic Type, VoiceOver, large text) for this audience. Claude designs the UI and writes the Swift code.
- **Supabase:** authentication (light, optional), file storage for screenshots, database for favorites/shortcuts and cached answers, and edge functions that call the AI and web search.
- **AI + web search:** a multimodal model reads screenshots and writes steps; a web-search step grounds the instructions in the current, correct method for the user's app version.
- **GitHub:** source control and CI for both the SwiftUI app and the Supabase functions.

## 6. How the visual + accurate instructions are built

This is the heart of the app:

- **Accuracy via search, not guessing.** Before writing steps, the backend searches the internet for the current, official way to do the task in that specific app (and version where known). No "layouts may vary" hedging — we look it up.
- **Version awareness.** Determine the app version from the screenshot layout and/or search, and tailor steps to it.
- **Visual steps (primary).** Each step is an image of the relevant screen with a clear arrow or circle on exactly where to tap. We **annotate real screenshots** — Dad's own upload when available, or a real reference image — and never generate fake app screens (generated screens look wrong and mislead). Annotation of real images is the locked-in approach.
- **Verbal/written steps (secondary).** Every visual step has a short plain caption and a "Read it to me" voice option for users who prefer listening — explicitly the less common case, but supported.
- **One action per step**, fewest steps possible, no jargon (and any unavoidable term explained in parentheses).
- **Recovery loop.** If a step doesn't match, ask for a fresh screenshot and regenerate from there.

## 7. MVP scope (build this first)

- Home screen with the big question and the two input buttons.
- Type-the-app-name input with voice dictation.
- Screenshot upload + AI vision.
- Internet search for the accurate, current method + best-effort version detection.
- Visual step-by-step instructions: annotated screen images, one at a time, large text.
- "Read it to me" voice playback.
- "This isn't working" recovery loop.
- Save recent / favorite apps as quick shortcuts.
- **Phone Settings tasks** (brightness, Wi-Fi, text size, sound, etc.) handled the same way as apps.

Deliberately **out of scope for v1:** automatic app detection (not possible on iOS), live screen-sharing, in-app remote control of other apps, and full native iOS features.

## 8. Tech stack

- **App:** **native SwiftUI** (iOS 17+), designed and coded with **Claude**. Best accessibility support (Dynamic Type, VoiceOver, large text) for this audience.
- **Backend & data:** **Supabase** — auth, screenshot storage, database (favorites, cached answers), and edge functions that call the AI and web search.
- **AI:** **Anthropic Claude** (multimodal), called from a Supabase function. A single Anthropic API key covers both reading screenshots (vision) and the **built-in web search** used to ground steps in the current, accurate method — no separate search provider needed.
- **Image annotation:** server-side drawing of arrows/circles onto real screen images.
- **Source control / CI:** **GitHub** — for both the SwiftUI app and Supabase functions.
- **Voice:** Apple's Speech framework (dictation) and AVSpeechSynthesizer (read aloud) — on-device, no extra cost.

## 9. Risks & open questions

- **Visual generation quality.** Producing accurate "where to tap" images is the hardest part. Mitigation: annotate *real* screenshots rather than generating fake screens; lean on Dad's own upload.
- **Search accuracy.** Internet results can be outdated or wrong. Mitigation: prefer official help pages, cross-check, and still offer the recovery loop.
- **Cost & latency.** Search + vision + annotation per request costs money and a few seconds. Mitigation: cache common (app + goal + version) answers in Supabase; show a friendly "finding the steps…" state.
- **Privacy.** Screenshots may contain personal info. Process transiently, delete after use, and say so plainly.
- *(Resolved)* Non-app phone Settings tasks (brightness, Wi-Fi, text size, sound) are **in scope**.
- *(Resolved)* AI provider is **Anthropic Claude** — single key for vision + web search; key is in hand.

## 10. Roadmap

**Phase 1 — Prototype.** Clickable mockup of the screens and the annotated-step flow so you can feel it before full build.

**Phase 2 — MVP.** Native SwiftUI app + Supabase functions: type/screenshot input, internet-grounded accurate steps, visual annotated walkthrough, voice, recovery loop. Wired to GitHub.

**Phase 3 — Polish.** Favorites/shortcuts, caching for speed and cost, testing with real "dad" users, app-version detection improvements.

**Phase 4 — Later ideas.** Family mode (a child pre-loads common tasks for their parent), non-app phone tasks, multi-language support.

---

### Decisions captured so far
- **Input:** type the app name *or* upload a screenshot (screenshot = better, more accurate help).
- **Instructions:** AI-generated live, **grounded in internet search** for accuracy, and **version-aware**.
- **Format:** **visual first** — annotate **real** screenshots with arrows/circles (never generate fake screens); verbal/written as a supporting option.
- **Audience:** older / less-techy parent — accessibility and plain language first.
- **Scope:** apps **and** phone Settings tasks (brightness, Wi-Fi, text size, sound, etc.).
- **AI:** Anthropic Claude — one key for vision + built-in web search.
- **Tech stack:** native SwiftUI (built with Claude) + Supabase + GitHub.
- **This deliverable:** spec + plan (this document).
