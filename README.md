<p align="center">
  <img src="ext/icons/128.png" width="96" alt="FairMark">
</p>

<h1 align="center">FairMark</h1>

<p align="center">Is that second hand price fair? For Edge, Chrome, Brave and Firefox.<br><b>Made for the Netherlands and Belgium.</b><br>One click tells you if it is a good deal, where it is cheaper and what to look out for.</p>

<p align="center">
  <a href="../../releases/latest"><b>Download</b></a> ·
  <a href="#install">Install</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#build-it-yourself">Build it yourself</a>
</p>

---

A table, a bike, a winter coat or a box of Lego: what is it really worth second hand? FairMark compares an ad with what others ask for the same thing, and says in plain words what it found. There is no account, and what you look at stays in your browser.

FairMark is meant for people in the Netherlands and Belgium. It searches Dutch and Belgian sites, works with Dutch and Belgian postcodes, and speaks Dutch and English.

<p align="center"><img src="docs/screenshots/check.png" width="372" alt="FairMark next to an ad for a chair: too expensive, and five cheaper ones"></p>

## What it does

**Judging an ad**
- Open an ad on Marktplaats, 2dehands, Tweakers or eBay and click the icon. A window next to the page says: good deal, normal or too expensive, and why.
- You see what it usually costs second hand, what it costs new, and what a fair offer would be.
- The condition comes from what the seller writes, with the sentence it was read from.
- Some things are not one product. One round oak table is not the other, so then you get the usual price range instead of a verdict.

**Finding it cheaper**
- The same thing on the other sites, with distance and shipping.
- FairMark reads the ads too. Loose parts, broken ones, empty boxes, copies and "wanted" ads do not count. They are still there under "Left out", with the reason.
- Did it pick the wrong product? Change it yourself and it searches again.

**Looking out for you**
- Warns when a price is really far too low, when a seller has only just started, asks you to pay first, or wants to talk outside the site.
- Gives you the right questions for the seller, ready to copy. For a table that is the size, for a sofa if it comes from a home without smokers.

**In a web shop**
- Works on a product in almost any shop. It tells you if it is cheaper new somewhere else, and what second hand saves.
- No clear product on the page? Then it says so, instead of guessing.

**Price watch**
- Put in a product, choose a price or "15% below normal", and how often to look. You get a message when there is one.
- Every product has its own switch, and you choose between which hours it may speak up.

**Light ad blocker**
- Removes banners on the sites FairMark supports, and nowhere else. The ads of sellers stay.
- On from the start. The shield next to Check turns it off and on, and in the settings you choose on which sites it works.
- Holds back cookies too. The cookie question goes away without accepting anything, and companies that follow you are stopped. What a site needs to keep you signed in still works. You can turn this off, and Tweakers still asks you itself.

**More second hand sites**
- 2dehands, Used Products (shops all over the Netherlands, with warranty) and Leapp (refurbished, with warranty) can be switched on in the settings.
- Vinted, Back Market and Refurbed do not allow programs to read them, so for those there is only a link.

## Screenshots

| | |
|---|---|
| ![A table: a price range instead of a verdict](docs/screenshots/table.png) | ![What to look out for with a seller](docs/screenshots/seller.png) |
| ![The price watch](docs/screenshots/watch.png) | |

The ads in the pictures are made up.

## Install

FairMark is not in a store, so your browser asks for one extra switch: Developer mode. It takes about a minute.

**Edge, Chrome or Brave**

1. Download `FairMark.zip` from the [latest release](../../releases/latest) and unpack it.
2. Put the folder `FairMark` somewhere it can stay, for example in Documents. Your browser reads it from there.
3. Go to `edge://extensions` or `chrome://extensions` and turn on Developer mode.
4. Click Load unpacked and choose the folder `FairMark`.

**Firefox (142 or newer)**

Download `FairMark-Firefox.zip`, go to `about:debugging`, This Firefox, and choose Load Temporary Add-on. Firefox removes FairMark again when you close the browser, because a permanent install needs a signature from Mozilla.

**Updating**

- FairMark looks once a day if there is a new version. The first time you point at the folder FairMark is in, after that it takes one click. Your settings are kept.
- Every version is signed. FairMark checks that before it changes anything, so a download that does not come from the maker is refused.

## What it cannot do

- It estimates. It compares asking prices, not what people really paid.
- It cannot see if a picture is real or if a seller is honest. The warnings are tips, not an accusation.
- It does not get around checks, logins or blocks. If a site says no, it stops.
- FairMark does not belong to any of these sites.

## How it searches

FairMark only searches after your click, and takes it easy.

| Site | What happens |
|---|---|
| Marktplaats, 2dehands | One page with results, without your cookies. Then at most twelve of those ads, one per second, to read the whole text. You can turn that off |
| Used Products, Leapp | One page with results, without your cookies |
| Tweakers, Pricewatch, eBay | One ordinary page per site in a tab behind yours, which closes by itself. You can turn that off and open them yourself |

The price watch is the only thing that looks by itself: on Marktplaats and 2dehands, at most twice a day per product and for ten products at most. Tweakers and eBay would rather not have programs that search, so it never looks there.

## Privacy

FairMark collects nothing, has no server and no account. What you checked is in the settings, with a link to the page, and stays in your browser. You can turn that off, clear it, or pick what has to go. Your postcode is never sent to anyone: the distance is worked out on your own computer.

It only goes online for this:

| Where | Why |
|---|---|
| The sites above | To search for the product, when you click and for your price watch |
| GitHub | Once a day: is there a new version? You can turn this off. And the new version itself, when you click Update |

In web shops your browser asks once if FairMark may read pages there. It only does that when you click. More in [PRIVACY.md](PRIVACY.md).

## Build it yourself

You need [Node.js](https://nodejs.org) 22 or newer. There is nothing to install.

```
node build/build.mjs --zip
```

The extensions end up in `out/fairmark` and `out/fairmark-firefox`, and the two zips next to them. `FairMark.sig`, the signature, is only made with the key of the maker. If you publish your own version, make your own key and put its public half in `ext/lib/key.js`.

| Folder | What |
|---|---|
| `ext` | The extension itself |
| `build` | Turns `ext` into an extension for each browser |
| `test` | The tests, and the made up pages they run on |

The browser tests use the Edge of your computer. For Chrome, set `BROWSER_EXE` to its `chrome.exe`. No test opens a real site, and the tests stop when another extension is on.

| Test | Question |
|---|---|
| `test/unit.mjs` | Are prices, products, conditions and warnings right? |
| `test/things.mjs` | And for things that are not a device, such as furniture, clothes, bikes and toys? |
| `test/pairs.mjs` | Are two ads about the same thing, or only almost? |
| `test/forms.mjs` | Does it recognise a product however you write it? |
| `test/texts.mjs` | Does it understand what a seller says about the condition? |
| `test/fuzz.mjs` | Does nonsense or an enormous text ever make it fail or hang? |
| `test/panel.mjs` | Does everything in the window work, from an ad to the price watch? |
| `test/settings.mjs` | Does every switch in the settings work? |
| `test/shops.mjs` | Does it find the product in all kinds of web shops? |
| `test/deep.mjs` | Does it read the ads behind the results, calmly and correctly? |
| `test/ebay.mjs` | Does it read eBay, also the way it looks now? |
| `test/ads.mjs` | Do the banners go and do the sellers stay? |
| `test/cookies.mjs` | Does the cookie question go away, without accepting anything? |
| `test/gate.mjs` | The cookie choice of Tweakers: does it ask you, and go on by itself after that? |
| `test/firefox.mjs` | Does it all work in a real Firefox too? Set `FIREFOX_EXE` to your `firefox` |
| `test/stress.mjs 1-250` | Does it stay right 250 times in a row, with something else every time? |

`test/shots.mjs` makes the pictures on this page.

## Something not working?

Is a price or a product wrong? [Open an issue](../../issues) with the address of the page and what you saw.

## Thanks to

- [GeoNames](https://www.geonames.org) for the postcodes and places (CC BY 4.0)

## License

[GPL 3.0](LICENSE)
