---
name: maison-content
description: Writing any customer-facing or admin text for the MSM QR digital menu (Maison) — product names and descriptions, short descriptions, category names, offer titles and terms, banner text, dietary and allergen labels, branch information, UI strings and microcopy, admin labels and help text, in English and Arabic (no machine translation published). Use whenever creating or rewriting menu content, seed data, i18n message files or interface copy.
---

# Maison content: menu copy in English and Arabic

## Workflow

1. **Source first.** Product names, prices, ingredients, allergens and offers come from MSM (spec §24). Never invent them. Mark anything unknown as `[CONFIRM]` and list it for MSM.
2. **Draft in English** following the rules below.
3. **Humanize** longer English text (descriptions, offer copy) with the `humanizer` skill.
4. **Arabic is written or reviewed by a person.** You may draft Arabic as a suggestion for MSM to review, but mark it `[AR-REVIEW]` and never publish machine-translated product names, offer terms or allergen text (spec §16).
5. **Check fit:** short description ≤ 2 lines on a 375px card (about 70–90 characters in English); product names ≤ 40 characters where possible.

## Voice

- Warm, refined and brief, like a good server describing the dish: confident, never pushy.
- Specific beats adjectives: "Double-shot espresso, steamed milk, light foam", not "an amazing coffee experience".
- Plain English (UAE audience, many nationalities). Short sentences. AED prices come from the system, never typed into copy.
- Banned: "mouth-watering", "to die for", "heavenly", "irresistible", "indulge yourself", stacked superlatives, ALL CAPS, emoji in product text.
- Follow MSM's brand guidelines once supplied; they override this section.

## Menu copy rules

- **Product name:** what MSM calls it, in title case; keep signature names as MSM spells them (and their Arabic form as MSM writes it, not a transliteration you invent).
- **Short description (card):** key ingredients or the one thing that makes it distinct. No price, no allergens here.
- **Full description (detail):** 1–3 sentences: what it is, main ingredients, how it's served, size if relevant.
- **Dietary labels:** a fixed list (e.g. Vegetarian, Vegan, Gluten-free, Contains nuts, Spicy) defined once with icons and EN/AR text. Never free-text dietary claims.
- **Allergens:** use the agreed allergen list (e.g. the 14 common allergens) exactly as MSM confirms them. Allergen text is a safety statement: only from MSM's data, never inferred from the name. Add MSM's standard note (e.g. "Please inform our team of any allergies") if they supply one.
- **Category names and descriptions:** short, scannable (spec §5 examples: Breakfast, Hot Coffee, Cold Coffee, Tea…).

## Offers and banners

- **Title:** the benefit in ≤ 6 words ("Buy one, get one: cold brews").
- **Short description:** when and where it applies.
- **Terms:** plain list: valid dates/times (Dubai time), branches, products, exclusions, "cannot be combined with other offers" if true. Every display-only offer shows its terms clearly (spec §8.3).
- Never imply a price change that the system doesn't apply; don't show "was/now" prices unless a configured pricing rule supports it.
- Banner text on images is part of the artwork; the `alt` text describes the banner's message.

## UI strings and microcopy

- All strings live in `messages/en.json` and `messages/ar.json` with matching keys; no hard-coded text in components.
- Customer menu: "Sold out", "Featured", "View details", "Terms", "Review us on Google", "Call", "Directions", "Prices in AED", "Menu unavailable — please ask our team".
- Admin: plain words for non-technical staff ("Available today" not "is_available"; "Uses default price" / "Custom price"; "Scheduled — starts 12 Jan, 9:00 am"). Destructive confirmations say exactly what happens ("Archive Cappuccino? It disappears from all 7 menus. Branch prices are kept.").
- Error messages: what happened + what to do, no codes except the reference ID.

## Arabic specifics

- Modern Standard Arabic suited to UAE customers, unless MSM's guidelines say otherwise.
- Write natively, not word-for-word; keep product names consistent across menu, offers and banners.
- Numerals and "AED"/"د.إ" style follow the decision in `maison-menu-engine` §10.
- Check every Arabic string renders right-to-left without broken punctuation or mixed-direction glitches (wrap Latin brand names in `<bdi>`).

## Search visibility (light touch)

The menu's main traffic is QR scans, not search. Still:
- Each branch menu page has a clear `<title>` ("Menu — Maison Samira Maatouk, <Branch>") and description; admin is `noindex`.
- Consider `Restaurant`/`CafeOrCoffeeShop` + `Menu` schema per branch once data is final (use the `seo-schema` skill). Decide with MSM whether branch menus should be indexed.
