# FlipBankCard

An animated bank card for React Native that flips to reveal its security code, built for the add-card flow in a Stripe-backed payments app.

![The card mirroring a form as it is filled in, then flipping to reveal its security code](demo.gif)

**[Try it in your browser →](https://flip-bank-card.vercel.app)** — nothing to install.

## Running it

```bash
npm install
npm start
```

Press `i` for the iOS simulator, `a` for an Android emulator, or scan the QR code with [Expo Go](https://expo.dev/go) on a real device. No keys, no server, no Stripe account.

The [live demo](https://flip-bank-card.vercel.app) is the same code built for web through React Native Web, framed to phone size so it reads the way it was designed to. Two things are handled differently there. `adjustsFontSizeToFit` has no web implementation, so rather than shrinking itself the number is measured and scaled to fit — `AutoFitNumber` in `FlipBankCard.js`, which is also where the reasoning about *when* to re-measure lives. And `useNativeDriver` falls back to the JS driver, so the flip still animates, just not off the main thread.

Expo is only the demo harness. `FlipBankCard.js` imports nothing outside this repo — no Expo, no native modules — so it drops into a bare React Native project unchanged, which is where it came from. The demo screen uses `react-native-svg` for the backdrop. The card itself doesn't need it. See *Glass* below.

## What it does

Focusing the security code field flips the card to its back; blurring flips it forward. Tapping the card flips it either way. The parent screen drives this through a ref:

```jsx
const cardRef = useRef(null);

<FlipBankCard
  ref={cardRef}
  cardNumber="4242 4242 4242 4242"
  cardHolderName="Jane Doe"
  cardExpiry="04 / 28"
  cardCvc="123"
/>

cardRef.current.flipToBack();
```

Those two ways in can disagree, which is worth knowing if you wire this up yourself. The card being tappable means it can be turned over by hand at any moment — including while a field is focused, which would strand you typing into a value printed on the side you can't see. So in the demo every field asserts the face it needs on focus *and* on every keystroke, and the card returns to its front whenever the keyboard hides. Focus decides; a manual flip is only ever temporary.

Each value can also be handed over split into what has been entered and what hasn't:

```jsx
cardNumber={{ filled: '1234 56', remaining: '00 0000 0000' }}
```

The card renders `filled` at full strength and `remaining` dimmed underneath, so the unfilled positions stay visible instead of the number appearing to grow out of nothing — and a value nobody has touched yet is simply all `remaining`, which is what makes the placeholders dim without a separate placeholder concept. Empty slots are zeros while the Stripe screen's withheld digits are dots, because those are different states: one is blank, the other is hiding something. `splitNumber`, `splitExpiry` and `splitCvc` in `utils/mask.js` do the splitting; the component formats nothing itself. That matters more than it sounds, for the reason below.

## Three problems worth reading the code for

**The production screen can't show the number, and that shaped the whole component.** Stripe's `CardField` renders a native view that keeps the number inside the SDK and hands back only metadata — brand, last four, validity flags. So in the real app the card preview has no digits to mirror and renders a dot count derived from validation state instead. The demo here *does* hold the digits, so it mirrors your typing. One component serves both because it does no formatting of its own: `src/utils/mask.js` owns grouping, and `groupNumber` runs over real digits or over dots without caring which. Amex's 4-6-5 grouping is in there too — type a number starting `34` or `37` to watch it switch.

**Long names used to shove the expiry date around.** The cardholder name shares its row with a shorter value — the expiry on the front, the security code on the back — which leaves it roughly 60% of the card's width, so a long one wraps to a second line. When it did, the value beside it jumped vertically. Two things stop that now. The row reserves two lines of height permanently and centres both columns against each other, so the value holds still no matter how tall the name turns out to be. And the input is capped at 26 characters — the length of the name field on track 1 of a card's magnetic stripe (ISO/IEC 7813), which is why a bank truncates a long name when it embosses one rather than shrinking the type. `CardholderName` and `detailRow` in `FlipBankCard.js`.

**Reduce Motion turns off the rotation, not the feature.** A 3D flip is exactly the kind of motion that triggers vestibular symptoms. When the OS setting is on, the card snaps to the correct face with no rotation — same information, no movement. The face pointing away is also hidden from screen readers, so VoiceOver doesn't read the security code off the back of a card that's showing its front. That needs both `accessibilityElementsHidden` (iOS) and `importantForAccessibility` (Android); neither prop covers the other platform.

## Glass

The frosted look is a translucent fill, a hairline border and a shadow — all plain React Native, and enough on its own. What it can't do without a native view is blur what's *behind* it, so rather than take on that dependency the card renders its face through a `BackdropComponent` prop that defaults to `View`:

```jsx
<FlipBankCard
  BackdropComponent=
  backdropProps={{ intensity: 24, tint: 'dark' }}
/>
```

Two things this style gets wrong more often than not, both avoided here:

**Glass over nothing is just grey.** A frosted panel on a flat background has nothing to refract and collapses into a translucent rectangle. So the demo does two things: the page is a mid-grey rather than near-black, giving the card a backdrop it can sit lighter *or* darker than, and three soft white blooms sit behind it for it to pick up — white rather than coloured, so they light the card without tinting it. They are SVG radial gradients rather than stacked translucent circles — circles are dependency-free and were the first attempt, but each circle edge is a step in alpha, and at any opacity strong enough to show through the card those steps read as visible concentric rings.

**Everything frosted means nothing stands out.** The blooms are clustered behind the card and nowhere else, and the form fields are solid rather than glass. Light spread across the whole screen stops being a backdrop and becomes the subject, and a glow that drifts under an input drags that field's contrast down — which is the usual way this style turns unreadable. For the same reason the blur tint is `dark`, not `light`: a light tint pulls the face up towards whatever it covers until white text starts disappearing over the lit patches.

## Using the real Stripe integration

`src/examples/AddCardScreen.stripe.js` is the production version, kept as a reference rather than as part of the demo. It needs `@stripe/stripe-react-native`, a `.env` built from `.env.example`, and a server endpoint that attaches a payment method to a customer. The Stripe secret key belongs on that server and never in this app — the client only ever sends a payment method ID.

## Structure

```
App.js                                  renders the demo
src/
├── components/FlipBankCard.js          the component — no external deps
├── components/GlassOrb.js              demo backdrop, SVG radial gradient
├── screens/DemoScreen.js               runnable demo, no Stripe account needed
├── examples/AddCardScreen.stripe.js    real integration, reference only
├── utils/mask.js                       grouping, masking, name formatting
├── utils/a11y.js                       reduce-motion hook
└── theme/index.js                      colours, fonts, type scale
```

Swap the values in `src/theme/index.js` to re-skin the card; nothing else needs to change.

## Scope

This is a component and a demo harness, not a payments library. It does no card validation — the demo's inputs are deliberately naive, and in production Stripe's `CardField` owns validation entirely.

One deliberate accessibility trade-off: the card face opts out of Dynamic Type, the way Wallet's card art does. Its geometry is fixed — 180pt tall, with a name row hard-coded to two lines — so enlarged text clips against `lineHeight` and runs off the edge instead of wrapping. Every value on the card also appears in the form below it, which scales without limit. The number additionally shrinks to fit, because 19 grouped characters only just clear the width of a 4.7" phone.

## License

MIT
