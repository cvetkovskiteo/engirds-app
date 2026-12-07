# PART 3 of 3: Channels, Growth Features and the Strategy Lab

Read `CLAUDE.md` and `COMPETITORS.md` first. Parts 1 and 2 built the shell and the working core (offers, experiments, Telegram and partner publishing, tracked links, checkout, reports).

**This part has three jobs:**
1. Connect Test Market to as many markets as is realistic: social networks, communities, launch sites, marketplaces and ad platforms.
2. Add the strategy theory and competitor tools that make it a **strategy** app, not just a link tracker.
3. Finish with full testing and a class demo.

The working rules are the same as before (no Terminal for me, phases, preview, 0 errors, 2-line reports, commits, no secrets in chat).

**Before coding any platform adapter, check that platform's current official developer docs.** These APIs change often. If something differs from `COMPETITORS.md`, follow the official docs and note the difference in `CLAUDE.md`.

---

## 1. One adapter system, three tiers of channel

Extend Part 2's `PublisherAdapter` so every channel declares:
- `capabilities`: text, image, video, link-clickable, schedule, delete, metrics;
- `authType`: none, bot token, webhook, OAuth, app password;
- `limits`: characters, links per post, posts per day;
- `requiresReview`: whether the platform must approve the app first;
- `publish()`, `getStatus()`, `getMetrics()` (applause only), `disconnect()`.

**Every adapter must:**
- go through the same worker, idempotency keys, the `UNCERTAIN` and reconcile flow, and retry rules;
- respect each platform's daily limits before scheduling. Where a platform has a limit endpoint, call it instead of hard-coding the number;
- store OAuth tokens **encrypted at rest** (key in `.env.local`), refresh them, and offer a **Disconnect** button;
- fall back to **SimulatedPublisher** in demo mode or when credentials are missing.

**Tier A: real automatic publishing now (open APIs, no app review)**

| Channel | How |
|---|---|
| Telegram | Already built in Part 2. Add posting photos with a caption. |
| Discord | A channel **webhook URL** given by the server owner. |
| Slack community | An **incoming webhook** given by the workspace admin. |
| Bluesky | Handle plus **app password** (AT Protocol). Link facets so URLs are clickable. |
| Mastodon | Instance URL plus access token. |

**Tier B: OAuth adapters (work for my own test accounts; need platform review before other users can use them)**

| Channel | Key constraints to build for |
|---|---|
| **Facebook Page** | Meta app; Page publishing permissions; Meta App Review before outside users can use it |
| **Instagram** | **Professional** (business or creator) account. Images and videos must be at a **publicly reachable URL** at publish time, so localhost won't work: add a `PUBLIC_MEDIA_BASE_URL` setting and explain it in the README. Captions don't have clickable links (see section 2). There is a daily API post limit: read it from the `content_publishing_limit` endpoint. |
| **Threads** | `threads_content_publish`; 250 API posts per 24h; posts with more than 5 links fail |
| **LinkedIn** | Personal profile via `w_member_social`. Company pages need LinkedIn's vetted **Community Management API** (`w_organization_social`, page admin role): build it, but put it behind a feature flag |
| **TikTok** | Content Posting API (video and photo). **Unaudited apps can only post privately (SELF_ONLY), to at most 5 users per 24h.** Show this clearly in the UI until the app passes TikTok's audit. Follow TikTok's required posting UX: a preview, explicit consent, privacy choice. |
| **X** | Pay-per-use API credits; a post with a link costs more than one without. Show an estimated cost before booking, and count it in the placement cost. |
| **YouTube (Community / Shorts)** and **Pinterest** | Build OAuth adapters only after checking the current docs. If posting isn't available for our use, set them to Tier C. |

**Unified posting API (optional).** Add one more adapter for a unified social-posting API (the kind that posts to many networks through its own already-approved apps). This lets a founder reach Instagram, LinkedIn pages and TikTok publicly **without** waiting for our own app reviews. Keep it provider-agnostic: `AGGREGATOR_PROVIDER` and `AGGREGATOR_API_KEY` in `.env.local`. Tell me in the README which provider you wired up and why.

**Tier C: launch kits (the app prepares everything; a human posts it)**

For places where automated promotional posting is not allowed or not possible:
- **Reddit:** Data API access needs approval, and most subreddits ban self-promotion bots.
- **Product Hunt, BetaList, Indie Hackers, Hacker News "Show HN"**
- **WhatsApp groups and channels, Discord or Slack communities without a webhook**
- **University groups, student unions, campus noticeboards**
- **Email newsletters** (also available as the partner path)

A launch kit contains:
- copy tailored to that place's norms and limits;
- the tracked link;
- a QR code;
- a checklist of the place's rules (for example "read the subreddit rules; disclose that you are the maker");
- a **"Mark as posted"** button that asks for the URL and the time, which then sets the placement to `PUBLISHED`.

**Offline placements:** posters and flyers get a printable A4 or A5 PDF with the offer, a QR code and a short code. Each has its own tracked placement.

## 2. Attribution where links aren't clickable

Instagram captions, TikTok and offline posters can't carry a working link. For these, every placement also gets:
- a **short human code**, for example `testmarket.link/STUDY7`, as a redirect route;
- a **promo/referral code** the buyer can type at checkout.

**Attribution priority:** tracked link → promo code → "Direct or unknown". Write this rule in the report's "How we count" note.

## 3. Marketplaces, checkout providers and ads

**Checkout providers.** Add a `CheckoutAdapter` alongside Stripe, with **Lemon Squeezy** as the second provider (it is a merchant of record, which helps founders with EU VAT). Orders always record `provider`.

**External marketplaces:** Gumroad, Etsy (digital), Shopify, App Store or Google Play pre-orders.
- In v1, these are placements of type `EXTERNAL_MARKETPLACE`.
- The founder imports the sales from a **CSV export**. Imported orders are labelled `IMPORTED` and only count where the placement can be matched.
- Show the attribution limits clearly.

**Paid ads:** Meta, TikTok, LinkedIn, Google.
- These are placements of type `PAID_AD`, with a tracked link and UTM tags.
- **Spend** is entered manually or imported from CSV, so cost per buyer stays real.
- Prepare an `AdsSpendAdapter` interface for future API imports, but **don't** build ads-API integrations now (they need separate approvals).

## 4. Content studio (per channel)

- **Copy variants.** Generate copy from the single offer source, using templates per channel that respect character limits, link rules, hashtag norms and tone (LinkedIn professional, TikTok short, Reddit plain and honest).
- **Optional AI rewrite.** If `ANTHROPIC_API_KEY` is set, offer AI rewrites. The founder must approve every final text.
- **Post images.** Render them on a server canvas from the offer data in the Test Market style: 1080×1080, 1080×1350 and 1080×1920. No stock images, no brand marks.
- **Ad disclosure.** Paid partner placements get an automatic disclosure line ("Ad" / "Sponsored").
- **Preview.** Show how each post will look before scheduling it.

## 5. Strategy Lab (6th tile): theory that connects to real data

Each tool is a tab with a "Why this works" chip and its source. Every tool can **create an experiment draft** from what the founder writes, so theory turns into a test.

1. **PESTEL:** 6 cards with notes and an impact slider from 1 to 5. Flag the top 2 factors on the Command Center.
2. **Porter's Five Forces:** 5 sliders shown as a radar chart. Rivalry and substitutes are pre-filled from the Competitors module (section 6).
3. **SWOT → TOWS:** a 2×2 SWOT grid, and a button that builds the TOWS matrix (SO, ST, WO, WT). Each TOWS strategy has a **"Test this"** button that opens an experiment draft with the audience, price or channel suggested.
4. **Rumelt, good vs bad strategy:** fields for Diagnosis, Guiding policy and Coherent actions. Run rule-based "bad strategy" checks:
   - the diagnosis is empty;
   - the policy is a goal or fluff ("be the best", "grow fast");
   - fewer than 2 actions;
   - the actions don't mention the target audience or a channel;
   - **no experiment tests the policy.**
5. **Mintzberg, deliberate vs emergent:** a timeline built **automatically** from experiments and decisions.
   - A planned launch counts as deliberate.
   - A change made after "Target missed" or a buyer-segment surprise counts as emergent.
   - Show a nudge praising emergent changes that follow the evidence.
6. **Rogers' diffusion of innovations:** a bell curve (innovators 2.5%, early adopters 13.5%, early majority 34%, late majority 34%, laggards 16%).
   - The founder tags each buyer segment by adopter type.
   - A **"chasm" warning** appears when all buyers come from innovators or early adopters only.

Add theory flip cards (2 sentences each) for all 6 tools.

## 6. Competitors module

- **Per product,** the founder adds competitors: name, URL, price, model (one-off, subscription, fee per sale), audience, main channel and an honest note on their strength.
- **Price positioning chart:** competitor prices against the founder's price.
- **Suggestions:** rule-based ideas such as "Your price is 2× the cheapest alternative; consider a follow-up experiment at a lower price, or a pilot with a stronger promise."
- **Feeds Strategy Lab:** the competitor data pre-fills Five Forces rivalry and substitutes.
- **Market Landscape page** (`/app/strategy/landscape`): shows **Test Market's own** competitive position, using the content of `COMPETITORS.md` (categories, what each does, gaps, our differentiators). It's for my class pitch.

## 7. Growth and quality-of-life features

- **Calendar view** of all placements per experiment (drag to reschedule while a placement is still `PENDING` or `SCHEDULED`).
- **Notifications** in-app and by email (optionally a Telegram DM to the founder) on these events: first visitor, first buyer, partner replied, post failed, post uncertain, campaign ended, report ready.
- **Share report:** a read-only link for a mentor, teacher or investor (no buyer names), plus PDF and CSV export.
- **Co-founder invite** with viewer or editor roles.
- **Experiment templates** for the student niche: study tools, tutoring pilots, notes packs, campus services.
- **Budget guard:** spend so far versus the cap, with a warning at 80%.
- **Partner side:**
  - partners list their channels, fees and slots;
  - they see aggregated results for their own placements;
  - they get a simple monthly statement of the placement fees owed (marked paid manually; no real payouts in v1).
- **Admin:** approve new channels, view the audit log, run a "clear demo data" switch.
- **Languages:** English by default, with text kept in message files so Lithuanian and Macedonian can be added later. EUR is the default currency.
- **Achievements:** extend the level-ups with "Tested 3 channels", "Ran a price test", "Repeated a result" (★5), and "Stopped an idea on evidence".
- **Pitch mode** (`/pitch`): a full-screen cinematic presentation, navigated with arrow keys, with 6 screens:
  1. the problem (E1);
  2. the evidence (35% of start-up failures cite "no market need", CB Insights; 67% of UK Gen Z want to start a business and 38% lack confidence to write a business plan, American Express 2025);
  3. how Test Market works;
  4. a live demo shortcut;
  5. competitors and our gap;
  6. the theory behind it.

## 8. Compliance and platform rules (build these in, not as an afterthought)

- **GDPR:**
  - the consent notice on buyer pages;
  - a privacy page;
  - a buyer data export and delete request;
  - the anonymous visitor ID is used only for counting;
  - minimal personal data.
- **EU digital content:** for instant downloads, checkout includes an **explicit consent checkbox** that the buyer requests immediate delivery and acknowledges losing the 14-day withdrawal right. Pilots show their own refund terms. Add a README note: "check with a legal adviser before going live."
- **Ad disclosure:** on every paid placement.
- **Platform rules:**
  - no fake engagement, no auto-posting into communities without the owner's authorization, no scraping;
  - respect rate limits and each platform's required posting UX (for example TikTok's consent and preview).
- **Live-mode guard:** real publishing and real charges only turn on when an admin sets `LIVE_MODE=true` **and** the seller account is configured. A big visible "LIVE" pill appears in the HUD.

## 9. Phases

| Phase | Scope |
|---|---|
| 1 | Adapter capabilities and the Tier A adapters (Discord, Slack, Bluesky, Mastodon), plus Telegram photos |
| 2 | Tier B OAuth adapters behind feature flags, the unified-API adapter, token encryption, Disconnect |
| 3 | Tier C launch kits, QR codes and offline PDFs, short codes, promo-code attribution |
| 4 | Lemon Squeezy checkout, marketplace CSV import, paid-ad placements with spend import |
| 5 | Content studio and post-image renderer |
| 6 | Strategy Lab (6 tools) and the Competitors module and Landscape page |
| 7 | Growth features, notifications, sharing and export, partner statements, admin, achievements, pitch mode |
| 8 | Compliance items, live-mode guard, full test pass |

## 10. Final testing and handoff

**Run every test.** All Part 2 scenarios must still pass. Add these:
1. One launch with Telegram + Discord + Bluesky (simulated if needed) + 1 partner newsletter + 1 Reddit launch kit + 1 poster. Each has its own state, and a retry never duplicates a post.
2. An Instagram placement without `PUBLIC_MEDIA_BASE_URL` is blocked with a clear message (no crash).
3. TikTok in unaudited mode shows "private only" and can't be booked as a public placement.
4. A promo-code purchase is attributed to the right placement. A purchase with no code and no tracked visit goes to "Direct or unknown".
5. Imported Gumroad CSV orders appear as `IMPORTED` and never mix with Stripe test orders.
6. A TOWS "Test this" action creates a correct experiment draft. Rumelt checks fire on a fluffy policy.
7. A shared report link never shows buyer names.
8. Accessibility pass: keyboard only, focus rings, contrast. Performance: about 60fps on home (F counter), and Lite mode works.

**Handoff (8 lines or fewer):**
- what works fully locally;
- what works only with my test accounts;
- what needs platform review or partners (with the exact steps, one line each);
- a **2-minute class demo path**, using pitch mode first and then the live demo.

Update `README.md` and `CLAUDE.md`.
