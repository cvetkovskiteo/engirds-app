# Competitor and Platform Brief for Test Market

*Checked on 7 December 2026. Prices and API rules change, so confirm each one on the official page before relying on it.*
*Labels: **[official]** = taken from the company's own page or docs. **[secondary]** = taken from a third-party review or guide. **[analysis]** = our own reasoning, not a sourced fact.*

## 1. What founders use today instead of Test Market

Nobody else does exactly what Test Market does. Founders mix tools from 6 categories:

| Category | Examples | What it's good at | What's missing for an E1 founder |
|---|---|---|---|
| **DIY smoke test** | A landing page (Carrd, Framer) + Stripe or Gumroad pre-order + a few ads or posts | Cheap, fast, real money | No experiment design, no rule set beforehand, no per-channel cost per buyer, no comparison between runs **[analysis]** |
| **Launch directories** | Product Hunt, BetaList, Indie Hackers | Early adopters and attention | Signups and upvotes, not purchases. The audience is mostly other makers. **[analysis]** |
| **Digital-product marketplaces** | Gumroad, Lemon Squeezy, Etsy | Selling, checkout, delivery | They sell, but don't run experiments or tell you *which channel and audience* paid, or what to test next **[analysis]** |
| **Crowdfunding** | Kickstarter, Indiegogo | Big pre-sale campaigns, all-or-nothing | Heavy and slow; built for one big launch, not small repeated tests **[analysis]** |
| **User-research panels** | Lyssna, Maze, UserTesting | Feedback, usability, prototype tests | Opinions, not payments; subscription prices are high for students **[analysis]** |
| **Social schedulers and unified posting APIs** | Postiz, Ayrshare, Blotato and similar | Posting to many networks | Distribution only, with no purchase attribution or decision rule **[analysis]** |
| **AI idea validators** | Tools that "score" an idea with AI | Instant feedback | Simulated opinions, not market behaviour; the opposite of E1's lesson **[analysis]** |

## 2. Key competitor facts (for the pitch)

| Competitor | Price / model | Source |
|---|---|---|
| **Gumroad** | No monthly fee. 10% + $0.50 per direct sale, plus card processing; 30% on sales through its Discover marketplace | [secondary] Lilach Bullock, Oct 2026; Dodo Payments guide |
| **Lemon Squeezy** | About 5% + $0.50 per sale; acts as merchant of record | [secondary] Latuos fee guide |
| **Kickstarter** | 5% platform fee on funded projects, plus Stripe processing of roughly 3–5% | [official] Kickstarter Help Center |
| **Indiegogo** | 5% platform fee; all-or-nothing (fixed) funding since Oct 2025 | [secondary] Builtbyfoundry, Nov 2026 |
| **BetaList** | Paid submissions (refunded if rejected); paid "Boost" placement from $99/week | [secondary] SaaSCity, Oct 2026 |
| **Product Hunt** | Free to post from a personal account; launches can be drafted and scheduled up to 30 days ahead | [official] Product Hunt Help Center |
| **Lyssna** | Free plan; Growth $199/month monthly (about $166/month billed annually) | [secondary] Capterra UK |

## 3. Test Market's gap and differentiators [analysis]

1. **The rule comes before the result.** Founders lock "X buyers from Y visitors in Z days" before launch. Nobody above does this.
2. **Payments, not applause.** Likes and clicks are shown, but never count as evidence.
3. **Cost per buyer per channel**, including partner newsletters and offline posters, in one report.
4. **Re-run and compare.** Change one variable, then compare the two runs, with a warning when more than one variable changed.
5. **Strategy theory connected to tests:** PESTEL, Five Forces, TOWS, Rumelt, Mintzberg and Rogers all produce experiment drafts.
6. **Built for Gen Z:** a game-like interface, a student niche first, and rewards for *stopping* on evidence.
7. **A two-sided channel directory:** community owners (student newsletters, Telegram channels) can earn placement fees.

**Honest risks:**
- **Cold start.** The channel directory needs partners first.
- **Platform dependency.** Meta, TikTok and LinkedIn reviews are slow.
- **Small samples.** A few buyers is evidence, not proof. The report says so.

## 4. Platform posting rules that shape the build

| Platform | Can the app post automatically? | Main constraint | Source |
|---|---|---|---|
| **Telegram, Discord (webhook), Bluesky, Mastodon** | Yes | The channel owner must authorize the bot or webhook | [analysis] open APIs; check current docs |
| **Instagram** | Yes, professional accounts only | Daily API post cap (Meta's docs say 50 per 24h on most pages, one page says 100: read the `content_publishing_limit` endpoint); media must be at a publicly reachable URL | [official] Meta Instagram Platform docs |
| **Threads** | Yes | 250 API posts per 24h; posts with more than 5 links fail | [official] Meta Threads API docs |
| **Facebook Page** | Yes | Page permissions plus Meta App Review for outside users | [analysis] check Meta docs |
| **LinkedIn** | Personal: yes (`w_member_social`). Company page: only with the vetted Community Management API | Development tier first, then Standard; needs a page admin role | [official] Microsoft Learn, LinkedIn API docs |
| **TikTok** | Yes, via the Content Posting API | Unaudited apps can only post privately (SELF_ONLY), with up to 5 users posting per 24h; an audit is needed for public posts | [official] TikTok for Developers |
| **X** | Yes | Pay-per-use credits, no subscription tiers. Third-party guides report about $0.015 per post and about $0.20 per post containing a link. | [official] X API docs; [secondary] Socialync, Nov 2026 |
| **Reddit** | Treat as manual | Data API access needs explicit approval under the Responsible Builder Policy; commercial use needs written permission; many subreddits ban self-promotion | [secondary] summaries of Reddit's policy, Nov 2026 |
| **Product Hunt** | Manual launch kit | Personal account; draft, then schedule | [official] Product Hunt Help Center |

## 5. Evidence used in the app (from the E1 brief)

- CB Insights (111 start-up post-mortems): "no market need" was a cause in 35% of failures.
- American Express (2025, via LawDonut): 67% of UK Gen Z workers want to start a business; 38% are not confident they could write a business plan.

## Sources

- Kickstarter fees: https://help.kickstarter.com/hc/en-us/articles/115005028634-What-are-the-fees
- Gumroad fees: https://www.lilachbullock.com/gumroad-fees/ and https://dodopayments.com/blogs/gumroad-fees-explained
- Lemon Squeezy fee: https://latuos.com/gumroad-fees/
- Indiegogo vs Kickstarter: https://www.builtbyfoundry.io/blog/kickstarter-vs-indiegogo-2026-same-5-percent-1-funding-model-left
- BetaList pricing: https://saascity.io/directories/betalist
- Product Hunt scheduling: https://help.producthunt.com/posting/how-to-schedule-a-post
- Lyssna pricing: https://www.capterra.co.uk/software/178766/usabilityhub
- Instagram publishing: https://developers.facebook.com/docs/instagram-platform/content-publishing/
- Threads limits: https://developers.facebook.com/documentation/threads/overview and https://developers.facebook.com/documentation/threads/changelog
- LinkedIn Posts API: https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api and https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview
- TikTok Content Posting: https://developers.tiktok.com/docs/en/content-sharing-guidelines and https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
- X API pricing: https://docs.x.com/x-api/getting-started/pricing and https://www.socialync.io/blog/x-api-pricing-and-posting-2026
- Reddit policy: https://gologin.com/blog/reddit-automation/ and https://www.redditapis.com/blogs/reddit-data-api-2026
- Smoke-test practice: https://dev.to/david_friedman_c2808375c1/how-to-validate-a-web-app-idea-in-2026-the-100-euro-test-2j1g
