<p align="center"><img src="docs/icon.png" width="96" alt=""></p>
<h1 align="center">FairMark</h1>
<p align="center">Is that second hand price fair? One click and you know.</p>

<p align="center"><img src="docs/check.png" width="300" alt="FairMark judging an ad"> <img src="docs/watch.png" width="300" alt="The price watch"></p>

FairMark is an extension for Edge, Chrome, Brave and Firefox. Open an ad on Marktplaats, 2dehands, Tweakers or eBay, click the icon, and a window next to the page tells you:

- **Is the price right?** Good deal, normal or too expensive, and why.
- **Where is it cheaper?** The same model on the other sites, with distance and shipping.
- **What shape is it in?** Read from what the seller writes, with the sentence it comes from.
- **What should you watch out for?** Far too cheap, a brand new seller, pay first, contact outside the site.

It knows the difference between a DS214, a DS214+ and a DS214play, and leaves out loose parts, broken ones, empty boxes, copies and "wanted" ads. You can always change the product yourself.

## Price watch

Put in a product, choose a price or "at least 15% below normal", and how often to look. FairMark tells you when there is one. Every product has its own switch, and you choose between which hours it may speak up.

## Install

**Edge, Chrome, Brave:** download `FairMark.zip` from the releases and unpack it somewhere it can stay. Go to `edge://extensions` (or `chrome://extensions`), turn on Developer mode, click Load unpacked and choose the folder `FairMark`.

**Firefox (142 or newer):** `FairMark-Firefox.zip` is not signed by Mozilla. In the normal Firefox it only works until you close it, through `about:debugging`, Load Temporary Add-on.

## Updates

FairMark looks once a day if there is a new version. Point at its folder once, and after that updating takes one click. Every release is signed, and FairMark refuses anything that is not.

## Good to know

- It estimates. It compares asking prices, not what people really paid.
- Marktplaats and 2dehands are searched directly: one page per click, without your cookies. The price watch does the same, at most twice a day per product and for ten products at most.
- Tweakers, the Pricewatch and eBay: after your click, FairMark opens one ordinary page per site in a tab behind yours, reads it and closes it again. These sites would rather not have programs that search, so it never does this on its own, and the price watch does not look there. You can turn it off under Settings, All sites by itself: then you open them yourself.
- It does not get around checks, logins or blocks. If a site says no, it stops.
- FairMark does not belong to any of these sites.

## Privacy

No account, no server, no tracking. See [PRIVACY.md](PRIVACY.md).

## Build and test

Nothing to install, only Node.

```
node build/build.mjs --zip
node test/unit.mjs
node test/fuzz.mjs
node test/settings.mjs
node test/panel.mjs
```

The browser tests use the Edge or Chrome of your computer, on made up pages.

Postcodes and places: [GeoNames](https://www.geonames.org), CC BY 4.0. Code: GPL-3.0.

made by F4ir
