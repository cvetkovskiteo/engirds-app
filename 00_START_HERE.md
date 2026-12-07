# TEST MARKET: Prompt Pack for Claude Code

Test Market helps Gen Z founders check their strategy against the market before and while they build (course mission **E1, "Strategy by enthusiasm"**).

A founder uploads an offer once and runs a short, time-limited sales experiment across several channels. At the end they get a report: who actually paid, through which channel, and at what cost per buyer. The decision rule is set **before** launch, so enthusiasm can't overrule the evidence afterwards.

## The files, in order

| File | What Claude Code builds | Rough size |
|---|---|---|
| `01_PART_1_Foundation_and_Design.md` | The project, database, logins, and the full console-and-neon-city look (loading screen, home row, zoom transitions, HUD, components, sound) | Big |
| `02_PART_2_Core_Market_Test.md` | The working product: offers, experiments, placements, tracked links, checkout in test mode, delivery, reports, follow-up experiments | Biggest |
| `03_PART_3_Channels_Growth_Strategy.md` | Connections to social networks and marketplaces, the Strategy Lab (PESTEL, Five Forces, SWOT→TOWS, Rumelt, Mintzberg, Rogers), the competitor module, extra features, final testing | Big |
| `COMPETITORS.md` | Research brief: competitors, their prices and gaps, and the posting rules for each platform. Part 3 reads it. You can also use it in your presentation. | Reference |

**Run one part per Claude Code session, in order.** Each part writes and updates `CLAUDE.md`, so the next session already knows the rules.

## How to use it (no Terminal needed)

1. Make an empty folder on your Desktop called `test-market`.
2. Copy all 5 files from this pack into that folder.
3. In the Claude desktop app, open the **Code** tab and choose the `test-market` folder.
4. Type: **"Read 00_START_HERE.md, then build 01_PART_1_Foundation_and_Design.md."**
5. Click **Allow** when it asks to create files or run commands.
6. When Part 1 is done, start a new session in the same folder and type: **"Build 02_PART_2_Core_Market_Test.md."** Then do the same for Part 3.

Claude Code runs every command itself. If something has to be installed on your Mac (Node.js), it stops and gives you one link and 2 short steps.

To open the app later, double-click **`Start Test Market.command`**. Part 1 creates it in the folder.

## What works without any accounts

Everything runs locally in **demo mode**. There is a simulated publisher and a simulated checkout, clearly labelled. Demo results never mix with real results.

## What needs an account later (all optional)

| For | You need | Cost to start |
|---|---|---|
| Real test payments | A Stripe account and its **test** keys | Free in test mode |
| Real auto-posting | A Telegram bot token (from @BotFather) and a channel where that bot can post | Free |
| Instagram, Facebook, Threads | A Meta developer app + a professional Instagram account. Meta review is needed before you can use other people's accounts. | Free, but takes time |
| LinkedIn company pages | Approval for LinkedIn's Community Management API | Free, but vetted |
| TikTok | An audited TikTok developer app. Without the audit, posts are private only. | Free, but takes time |
| X | Prepaid API credits (pay-per-use) | Paid per post |

**Rule for Claude Code in every part:** you never paste passwords or keys into the chat. Claude Code creates a `.env.local` file with empty slots and tells you which slot to fill.
