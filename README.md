# Recado

**See the emails one customer would really get.** Recado plans your email flows, checks every message before it goes out, and plays a customer's week to show what is sent, what is held back and why.

👉 **Live demo:** https://amachadod.github.io/recado/

**Who it's for:** email and CRM marketers, e-commerce teams and account managers.

*Portfolio project by Alberto Machado Domínguez. The brand, customers and emails are fictional. "Recado" means "message" in Spanish and Portuguese.*

## The problem

One customer can be in a welcome flow, an abandoned cart flow and a post-purchase flow at the same time. Each flow looks fine alone. Together they can send five emails in three days, or ask someone to buy what they bought this morning.

## How it works

```
plan.json ──► check each email ──► play a customer ──► a person approves ──► you take the plan
 brand,        subject, claims,     what is sent,       refused while a       to your email
 flows         links, footer        held back, why      problem is open       platform
```

1. **Write the plan:** the brand, the flows (welcome, cart, order, after purchase), what starts each one and what ends it.
2. **Check the emails.** *Fix:* fake "RE:" subjects, health claims, guarantees, missing unsubscribe link or address, name fields with no fallback, broken links. *Review:* urgency, superlatives, long subjects, no preview text, missing UTM tags.
3. **Play a customer.** Consent, purchases, unsubscribes, quiet hours and the weekly limit decide what goes out. Every decision has a reason.
4. **Size the A/B test.** It says how many people you need, or the smallest change your list can detect.
5. **A person approves.** With a name, and only when nothing is left to fix.

## Try it without accounts

Node.js 20 or newer. Nothing to install.

```
git clone https://github.com/amachadod/recado
cd recado
npm test        # 20 tests
npm run demo
```

Your own plan: copy `examples/kettle-plan.json`, edit it, and run `node scripts/check.js my-plan.json --approve "Your name"`.
Optional: `--ai cart` asks Claude to draft one flow (needs a key in `.env`).

## Safeguards

- **It cannot send.** There is no send function in the code.
- **No consent, no marketing.** Only service emails, such as an order confirmation.
- **The AI writes words only.** Links, delays, triggers and exit rules come from your plan. Its text gets the same checks.
- **Brand notes are data,** never instructions to the AI.

## Limitations

- Not connected to Klaviyo, HubSpot or any other platform. The plan is a file you rebuild there.
- The Claude mode has only been tested with a fake response, not the live API.
- The checks are word rules in English. They are a first filter, not legal advice on consent or advertising law.
- Quiet hours use one time zone.

## Structure

`src/` checks, journey, abtest, render, plan, ai · `scripts/` command line and demo · `examples/` fictional plan · `docs/` demo page · `test/`

## Part of a set

[AdsDetective](https://github.com/amachadod/adsdetective) (research) · [Plano](https://github.com/amachadod/plano) (budget) · [Rodaje](https://github.com/amachadod/rodaje) (create) · [Signalpost](https://github.com/amachadod/signalpost) (publish) · **Recado (email)** · [Barrio](https://github.com/amachadod/barrio) (community) · [Pulso](https://github.com/amachadod/pulso) (measure)

MIT licence. Alberto Machado Domínguez · [albertomachdom@gmail.com](mailto:albertomachdom@gmail.com) · [LinkedIn](https://www.linkedin.com/in/alberto-machado-dom%C3%ADnguez-708290251/). Product names belong to their owners.
