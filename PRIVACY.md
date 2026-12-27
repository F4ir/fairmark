# Privacy

FairMark has no server and no account. Nobody gets to see what you look at, search for or save.

**Stays in your browser:** settings, postcode, saved ads, price watch, and the history of what you checked (the last 200 pages, with their address). The history is not in the backup, keeps nothing from a private window, and can be turned off or cleared in the settings.

**Your postcode** is never sent to anyone. The distance is worked out on your own computer with a list that comes along.

**What goes out:**

| To | What | When |
| --- | --- | --- |
| Marktplaats, 2dehands | The product you search for, without your cookies | When you click, and for the price watch if you use it |
| Marktplaats, 2dehands | The pages of at most twelve ads it found, without your cookies | After that click, can be turned off, and for the price watch at most ten |
| Used Products, Leapp | The product you search for, without your cookies | When you click, and only if you turned them on |
| Tweakers, eBay | The product you search for, in a normal tab with your own cookies, just as if you opened it | When you click |
| GitHub | A question for the newest version | Once a day, can be turned off |

Pictures next to the results come from the site of the ad, or from the service that site uses for its pictures.

**Permissions**

- The sites above: to read ads and results.
- `activeTab`: to read a product page in another shop, only when you click the icon there.
- All sites (`https://*/*`): only if you allow it, for the Check button in web shops. FairMark still only reads the page you click it for. You can take it back in the settings.
- `scripting`: to read the page. `storage`: to keep your settings. `sidePanel`: the window next to the page.
- `alarms`, `notifications`: the price watch and new versions.
- `declarativeNetRequest`: the light ad blocker, which you can turn off with the shield next to Check, or for one site in the settings. Your browser says "block content on any page", but FairMark gives it a fixed list of ad and tracking companies that only counts on the sites above. The browser does the blocking itself, so FairMark does not see what you open. A small script on those sites hides messages that ask you to turn an ad blocker off, and keeps nothing.
- `github.com` and `release-assets.githubusercontent.com`: to fetch an update when you ask for it.
