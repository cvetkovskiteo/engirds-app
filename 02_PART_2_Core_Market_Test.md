# PART 2 of 3: Core Market Test

Read `CLAUDE.md` first. Part 1 built the project, auth, design system, world, HUD and components.

**Your job now:** ship a working first version of the core product inside that shell. Act as the engineer responsible for it:
- Follow the repository's conventions and put business logic in `/server`, not in components.
- Use the existing components; don't restyle them.
- Start locally with test credentials.
- Keep live publishing and real charges under the account owner's control.

Same working rules as Part 1:
- I don't use the Terminal.
- Work in phases.
- After each phase: open the preview, get 0 errors, report in 2 lines, then continue.
- Commit each phase.
- Never ask for secrets in chat; use `.env.local` slots.

---

## The product

A first-time founder has built something over a weekend. They have a prototype, a small budget and no established audience. They want to:
- put one offer in front of several relevant communities,
- learn who pays,
- decide what to build next.

**What Test Market does.** The founder uploads their product once and runs a **time-limited sales experiment** through participating channels. They get a report comparing actual purchases, buyer segments and acquisition costs. It works before a broad release and after the founder makes changes.

**Scope.**
- The first release serves **digital products** and **paid early-access pilots**.
- Student products are the first example niche.
- Founders can still enter their own category and audience.

**The E1 principle runs through everything.** The success rule is written **before** launch and locked when the launch starts. Likes, reactions and clicks are shown as **"Applause (not evidence)"** and never enter the rule. Only distinct paying buyers do.

---

## 1. Capture the offer once (Offers tile)

**Products.**
- A founder can save **multiple products**.
- Each product has: name, plain-language pitch, intended audience, category, price, currency, and what the buyer receives.

**Two offer types:**
- **Digital download.** Upload a file; it is delivered after payment. Store it in local private storage (`/storage`, never public).
- **Paid pilot.** Capture what exists today, the promised deliverable, how the buyer gets access, and the delivery date. Show these terms **before checkout** and include them in the buyer's confirmation.

**Preview.** The founder can preview the buyer's offer page (calm skin) before launching.

**One source.** The same offer data feeds the channel copy, the offer page, checkout and fulfillment. Drafts stay editable.

**Snapshot.** When a launch starts, save a **dated, immutable copy** (`OfferVersion`) of the offer, the price and the experiment settings.
- Later product edits apply only to future experiments.
- Past orders always show their original terms.

**UI:** the Offers section uses the 5-step stepper (Basics → Audience → Price and delivery → Buyer preview → Save), a card grid of products, and a status pill for draft or live.

## 2. Turn a launch into an experiment (Launch tile)

**Hypothesis.** The founder completes the sentence **"I believe [audience] will pay [price] for [outcome]."**

**Settings to capture:**
- the primary question;
- start and end dates;
- the maximum placement budget;
- the minimum number of visitors;
- the minimum number of distinct paying buyers.

Use **one currency per experiment**.

Show an editable example: "At least five buyers after at least 100 visitors in seven days."

**Primary question.** The founder picks one: **demand for the offer**, **which audience buys**, or **which placement brings buyers at an affordable cost**.

**Price and offer.**
- One offer and one price per experiment.
- A different price or offer goes in a **follow-up experiment** (section 6).
- **Flag** any comparison where both the audience and the offer changed.

**Locking.** Once launched, the hypothesis and the rule are locked and shown with a lock icon. This is the "kill criteria set before building" idea from E1.

## 3. Distribute the offer (Channels tile, and the Launch flow)

**Channel directory.** Provide a small directory of participating channels. Each entry shows:
- the owner (a partner account or the founder's own connected account);
- the audience;
- the product types accepted;
- the available placement (slot type, exclusive or not, dates);
- the fee;
- the publishing method (automatic or partner).

**Booking.**
- A founder can select **several channels in one launch**.
- Before confirmation, show the selected placements, the **total committed cost** and the dates.
- **Prevent overlapping bookings** of the same exclusive slot. Enforce this with a database constraint or transaction, not only in the UI.
- **Reject** commitments above the founder's budget.

**Two working distribution paths:**

- **Automatic publishing**, with one real integration: **Telegram**. A channel where the operator has added the bot as an admin. The app:
  1. generates a short post from the approved offer;
  2. includes a unique placement link;
  3. publishes at the agreed time through the worker;
  4. records the provider's response and the external post ID.

  Use the **same publishing path** for every eligible connected channel the founder selects. Build it as a `PublisherAdapter` interface, which Part 3 extends to other networks. Include a **SimulatedPublisher** used when credentials are missing, clearly labelled.

- **Partner publishing**, for a newsletter or community with a human editor. The app creates a **placement request** with the copy, the tracked link, the fee and the requested date. In the partner portal, the partner can:
  - **accept**,
  - **decline**, or
  - **confirm publication** with a date and a reference (URL or issue number).

  A decline releases the slot and its budget commitment.

**Placement states.** Track status per placement: `PENDING`, `PREPARED`, `SCHEDULED`, `PUBLISHED`, `DECLINED`, `FAILED`, `CANCELED`, `UNCERTAIN`.
- A **prepared** post is different from a **confirmed** publication.
- A failed placement can be **retried on its own**.

**No duplicates.**
- Prevent duplicate posts from repeated launch clicks or worker retries, using an idempotency key per placement and publish attempt.
- If delivery is uncertain (timeout, unknown response), mark it `UNCERTAIN`. Show a "Reconcile" action (check the channel, then mark it published with a reference, or retry) **before** any retry.

**Campaign end.**
- Stop new scheduled posts and new checkouts for that campaign.
- **Preserve existing buyers' access.**

## 4. Track the purchase and deliver the product

**Tracked links.**
- Every placement gets its own **stable short link** (`/r/{code}`) that redirects to the same experiment offer page.
- Record visits, checkout starts, payments and refunds.

**Unique visitors.**
- Define a unique visitor with a **documented anonymous identifier**: a random first-party ID in a cookie, plus a session fallback.
- Write its limitations in-app (other devices, cleared cookies, people who decline the cookie).
- Show a simple consent notice on buyer pages. Use the anonymous ID only for counting, never for profiles.
- Deduplicate repeat visits within each reporting scope (per placement and per experiment).

**Flow.**
- In v1, all traffic goes to a **shared offer page and checkout**.
- Each order keeps **both** the originating placement and the checkout provider. This lets a founder see, for example, "came through the newsletter, paid through Stripe".

**Attribution.**
- The rule is the **last tracked placement within that experiment before checkout**.
- **Freeze** the placement when the checkout session is created.
- Orders with no attributable visit go in **"Direct or unknown"**.
- If someone forwards a tracked link, the report names the link used, and says plainly that the buyer's original discovery source is uncertain.

**Checkout.**
- Use **Stripe Checkout in test mode**, with a **SimulatedCheckout** when no keys are set.
- Link each order to the correct founder, offer version, price and campaign.
- **Calculate amounts on the server only.**
- Confirm payment **only from verified provider events** (webhook signature check).
- Handle delayed payment results.
- Process repeated notifications **exactly once**: store the event IDs with a unique constraint.
- Keep test and simulated transactions **separate** from real results, using a `mode` field on every record. Reports filter by mode.
- Live payments can only be switched on for a configured, authorized seller account.

**Fulfillment.**
- **Download buyers** get a private, **time-limited signed delivery link**.
- **Pilot buyers** see access instructions and the delivery commitment, and get them by email. Use a dev mail catcher or console mailer locally.
- The founder can view outstanding pilot orders and mark them fulfilled.
- Buyers can always retrieve their purchase confirmation via an order page link plus an email lookup.

**Post-purchase question.**
- Ask **one optional question** chosen by the founder, for example: "Are you buying this for your own studies, tutoring, or teaching?"
- Summarize the answers volunteered, **including how many skipped**.

**Privacy.**
- Named order details are visible **only to that seller**.
- Partners see **aggregated** results for their own placements only.

## 5. A report that supports a decision (Reports tile)

**Hypothesis.** At campaign close, show the **original hypothesis and success rule** next to the observed results.

**Totals plus a breakdown per placement:**
- unique visitors
- checkout starts
- confirmed orders
- distinct buyers
- refunds
- revenue after refunds
- actual placement spend
- visit-to-buyer conversion
- cost per buyer

**Numbers.**
- Show counts **with** percentages.
- Show **"unavailable"** when a denominator or the actual cost is missing.
- Distinguish a **genuinely free** placement from one with **unknown cost**.
- Explain how visitor counts at channel level can overlap.

**Buyer segments.**
- Break buyers down by the optional question.
- Keep **self-reported segments** separate from the channels' audience descriptions.

**Verdict** (pure function, unit-tested):
- If visits are below the minimum → **"Insufficient reach"**.
- Once the minimum is met → **"Target met"** or **"Target missed"**, based on distinct buyers with a **remaining paid balance**.
- Show gross sales and refunds separately, so a fully refunded order stays traceable.
- Treat results as evidence about **this offer, this audience and this period** only.

**Summary.** A rule-based summary, generated **only from stored evidence**, that states:
- what the evidence supports;
- one limitation that affects the decision;
- one specific follow-up experiment.

Example of the level of detail expected:

> "The campus newsletter brought 6 buyers from 80 visitors at €3 per buyer. The student deals page brought 2 from 120 at €10 per buyer. Your price was €9. Try a second campus newsletter at the same price to see whether the result repeats."

**Founder's decision.**
- The founder records their decision: **continue, change the offer, test another audience, or stop**.
- If they pick "continue" after "Target missed" or "Insufficient reach", show their own locked rule next to it and ask for a one-line reason. This doesn't block them; it makes them name the gap between enthusiasm and evidence.

**Game layer** (using the Part 1 components):
- **Verdict banner:** `showBanner("TARGET MET" | "TARGET MISSED" | "INSUFFICIENT REACH", subtitle)`.
- **City lights:** `setCityLights(min(100, distinctPaidBuyers / minBuyers × 100))`, with a minimum of 8% so the city is never fully dark.
- **Evidence stars (measure evidence, not success):**

  | Stars | Condition |
  |---|---|
  | ★1 | first tracked visitor |
  | ★2 | half the minimum visitors |
  | ★3 | minimum visitors reached |
  | ★4 | at least 1 confirmed paying buyer |
  | ★5 | the result repeated in a linked follow-up experiment |

- **Mini-map:** placements around the offer (size = visitors, green ring = buyers).
- **Level-ups:** reward good habits, not vanity: first experiment launched, first paying buyer, first follow-up experiment, first decision recorded, **and "stopped an idea on evidence"**.

**Applause (not evidence):** a grey stat tile for link clicks without a checkout start, and (in Part 3) platform reactions. It is never used in the verdict.

## 6. Support the next launch

- The founder can **duplicate** a completed experiment, change **one** variable, and record why.
- The two reports are **linked**.
- **Comparison view:** audience, channel mix, price, duration and sample sizes side by side, with a warning when more than one variable changed.
- Both histories and decisions are preserved. Nothing is overwritten.

## 7. Data model (Prisma, adapt if needed but keep these concepts)

`User(role)`, `Product`, `OfferVersion` (immutable snapshot), `Experiment` (hypothesis, rule, dates, budget, currency, mode, status, parentExperimentId, changedVariable, changeReason), `Channel` (owner, audience, accepted types, method), `Slot` (exclusive, start, end), `Placement` (experiment, channel, slot, fee, actualCost, costKnown, status, idempotencyKey, externalPostId, providerResponse, shortCode), `PublishAttempt`, `Visit` (visitorId, placementId, experimentId, at, mode), `CheckoutSession` (frozen placementId, provider, amount, status), `Order` (provider, placementId or null, offerVersionId, amount, currency, status, mode, refundedAmount), `ProviderEvent` (provider, eventId UNIQUE), `Fulfillment` (type, signedUrl expiry or pilot status), `SurveyAnswer` (or `skipped`), `Decision`, `Job` (queue).

## 8. Demo data (seed, mode = DEMO, labelled everywhere)

- **Founder "Mila", product "StudyStack"**: a finals study-planner, €9.
- Placements:
  - **campus newsletter**: partner path, €18;
  - **student deals page**: €20;
  - **Telegram study channel**: automatic, free;
  - **direct traffic**.
- **Experiment A** (closed): reproduces the example numbers in section 5.
- **Experiment B**: a follow-up at €12 with one changed variable, linked to A.
- One partner account with a pending request.

## 9. Verify these scenarios before finishing (Playwright plus Vitest)

1. A founder uploads one offer, selects two placements, confirms the total cost and launches once. One placement publishes automatically (simulated or Telegram) and the other waits for a partner. Reloading or retrying preserves both states.
2. A buyer follows a tracked link, pays, receives the correct product and (optionally) names their segment. Replaying a payment event produces **one** order and **one** fulfillment. A direct buyer appears under "Direct or unknown".
3. A campaign with 80 distinct visitors, 6 distinct paying buyers, €18 actual placement spend and a €9 price reports **7.5% conversion**, **€3 cost per buyer** and **€54 in sales before refunds**. A full refund updates the buyer count and the revenue correctly.
4. A goal of 5 buyers from at least 100 visitors returns:
   - "Insufficient reach" at 20 visitors and 0 sales;
   - "Target missed" at 100 visitors and 2 buyers;
   - "Target met" at 100 visitors and 5 buyers.
5. Access and expiry:
   - A founder can't access another founder's orders.
   - A partner can only manage their own placements.
   - An expired campaign can't accept a new checkout.
   - Previously paid buyers can still retrieve their purchase.
6. A founder can duplicate a completed campaign, change the price, rerun it, and compare both reports without overwriting the first.
7. Double-clicking Launch, or a worker retry, never creates a second post. An `UNCERTAIN` placement must be reconciled before it can be retried.
8. Likes and clicks never change the verdict.

## 10. Phases

| Phase | Scope |
|---|---|
| 1 | Schema, migrations, seed, services skeleton |
| 2 | Offers and OfferVersion snapshots, buyer preview |
| 3 | Experiments, budget, slot booking with no overlaps |
| 4 | PublisherAdapter, Simulated publisher and Telegram, worker, partner portal flow, states and reconciliation |
| 5 | Tracked links, visitor ID, checkout (Simulated and Stripe test), webhooks, fulfillment, survey |
| 6 | Reports, verdict, summary, decisions, game-layer wiring |
| 7 | Follow-up experiments and comparison |
| 8 | All scenarios in section 9 green, README, `CLAUDE.md` update |

## 11. Handoff

- **README:** exact startup steps (double-click), demo logins, how to fill the Stripe test keys and the Telegram bot token in `.env.local`, how to forward Stripe webhooks locally (you run it, or explain the one click needed), and which actions need a partner.
- **Final message (6 lines or fewer):**
  - what you verified locally;
  - which live operations still need credentials or an external partner;
  - a **90-second demo path** I can click through in class.
- Then tell me to start a new session for Part 3.
