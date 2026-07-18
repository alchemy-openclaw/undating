# MiniCrush

## Core Concept

A low-commitment speed dating experience you can run anywhere — a bar, an airport, a coffee shop, a park. The minimal version takes just a few minutes: show up, rotate through a handful of short conversations, indicate who you'd want to talk to again, and leave. No pressure, no homework, no dating-app swiping fatigue.

## Why This Might Work

- **Dating apps are losing steam.** Swipe fatigue, ghosting, and algorithmic frustration are pushing people back toward in-person chemistry.
- **The bar is low.** Existing speed dating events are infrequent, formal, and require registration weeks ahead. Nobody has built the "drop in for 10 minutes" version.
- **Anyplace with foot traffic works.** Bars, airports, conferences, festivals, campus quads — the venue doesn't need to be a "dating venue."
- **The name captures the vibe.** "MiniCrush" is playful, low-stakes, and doesn't scream dating app. (Working name — previously considered "SpeedDate" and "TinyDate.")

## Mechanism (To Work Through)

- **Format:** N-minute conversations, rotate through M matches in a session. Open question: 3 min x 5 rounds? 5 min x 3? Configurable?
- **Matching:** Do participants pre-filter (age range, interests) or is it random roulette? Hybrid?
- **Mutual interest:** Both parties flag "yes" → contact info shared. One-sided → no contact. Standard speed-dating mechanic, but can we improve on it?
- **Coordination:** How do people find/join a session in progress? App with geofenced "rooms"? QR code at venue? Host-run?
- **Venue role:** Does the venue host/partner, or is it piggybacking on existing public space? Revenue share with bars makes sense; airports harder.
- **Identity/trust:** Photo verification? Age verification? Blocking/reporting? This is the hard part for any dating-adjacent product.

## Variant: Undating

Same stack, different pitch. Instead of "meet a date," it's "meet new people" — talk business, talk common interests, talk whatever. A bar posts "Undating tonight — meet a bunch of new people," and it runs on its own: participants rotate through short conversations, the app makes suggestions (shared interests, complementary goals, "you both work in X"), and there's no romantic framing at all.

### Why Bother

- **Lower barrier.** "Come meet people" is an easier ask than "come speed date." The pool of interested participants is much bigger.
- **Venue-driven, not user-driven.** The venue promotes it as a night's activity — "we're doing Undating tonight" — which means the venue does the marketing and the app just facilitates. Lower customer acquisition cost.
- **Self-running.** The format can run without a host: QR code to join, phone-based rotation, interest-based suggestions, opt-in contact sharing after. No bell, no clipboard, no emcee.
- **Suggestion engine.** MiniCrush keeps matching simple (mutual yes/no). Undating can lean into a lightweight suggestion layer — "you both said you're into indie film," "you're both in marketing" — to give conversations a jumping-off point. This is where the app earns its keep vs. a clipboard.
- **Safer framing.** No dating pressure = less creepiness risk. Easier to run in mixed company, easier for venues to host, easier to brand as community-building.

### How They Relate

Same platform, two modes. The rotation mechanism, session management, and contact-sharing logic are identical. The differences are:

| | MiniCrush | Undating |
|---|---|---|
| **Framing** | Romantic | Platonic / open |
| **Matching** | Mutual yes/no | Interest-based suggestions |
| **Who promotes** | User seeks out a session | Venue hosts a night |
| **Suggestion engine** | Minimal (maybe shared interests shown) | Core feature |
| **Host needed** | Optional | Designed to run hostless |

### The Strategic Question

Undating may be the easier first product to ship — lower stakes, venue-funded, self-running — and it builds the exact infrastructure MiniCrush needs. Launch Undating, prove the rotation/suggestion stack in the wild, then flip on MiniCrush as a mode. The question is whether Undating alone has enough pull without the romantic allure, or whether it needs MiniCrush as the "real" product to justify building the platform.

## Open Questions

1. **Demand validation:** Would people actually do this? Need to test with a minimal real-world run before building anything. (Applies to both modes — Undating may be easier to test first.)
2. **Safety & trust:** Speed dating works because there's a host and a room full of witnesses. How does that translate to "anywhere"? Less acute for Undating but not solved.
3. **Business model:** Per-session fee? Venue partnership cut? Freemium app with premium matching? Undating may lean venue-funded; MiniCrush may lean user-funded.
4. **Which product first?** Undating is easier to ship and test but lacks the dating pull. MiniCrush has the pull but higher trust/safety stakes. Can Undating be the wedge?
5. **Suggestion engine depth:** How much does the app prompt participants — just shared interests, or active "here's a conversation starter"? Does it ask a few onboarding questions, or pull from profile/linkedin interests?
6. **Tech vs. no-tech MVP:** Could the first version be a clipboard and a bell, with the app layer added later once the format is proven? For Undating specifically: a few printed interest tags + a rotation schedule might be enough to test the concept.
7. **Name:** MiniCrush vs. alternatives. "Undating" as the platonic brand name? Both need to test well with the target audience.

## Status

Concept stage. Nothing built. Two modes on one stack: MiniCrush (romantic) and Undating (platonic/open). First priority: design and run a real-world MVP test (likely at Alchemy Creative Lounge) to validate that the format and the "drop-in anywhere" premise actually attract participants. Undating may be the better first test — lower stakes, venue-promoted, self-running.
