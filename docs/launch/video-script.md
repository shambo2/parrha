# Submission video script: Parrha (2:00 or less, horizontal)

Status: ready to record. The user records, edits and uploads. Nothing has been recorded or posted.

- Format: horizontal 16:9, 1920×1080, 30 fps, MP4. Solo: your own screen and your own voice-over.
- Length: the cut must be **2:00 or less**. The plan ends at 1:55, which leaves 5 s of margin.
- Name: Parrha (from `src/config/brand.ts`). Tagline: "Reach any brand through the creators who've already worked with it."
- Honesty: the network, its brands and its domains are invented. The voice-over says so once (0:10). Don't call the Stan card a Stan integration; it is a file upload, and it is not in this cut.
- Facts come from `docs/DEMO_RUNBOOK.md` and `docs/launch/devpost.md`. Don't add numbers that aren't there.

## Recording setup

### App (PowerShell, repo root)

```powershell
npm run demo:start -- -DemoMode on -Tunnel none
```

This seeds, builds and runs the production build on `http://localhost:3000`. No tunnel is needed: the phones are browser windows on the same laptop.

Before recording, warm the cache with `.\scripts\demo\warm.ps1` (it must end with **31 ok**). Then on `/admin` check that **AI output** reads cached, not "All demo". If the strip on the board says "AI (demo):", the cache missed: re-warm before you record, or don't say "the model" in the voice-over.

### Windows

1. **Tab 1, board:** `http://localhost:3000/`. Full screen (F11), zoom 100%, bookmarks bar hidden.
2. **Tab 2, admin:** `http://localhost:3000/admin`. Enter `ADMIN_SECRET`, then **Reset demo** (tap twice). Keep this tab out of the recording.
3. **Phone A (the friend in the middle):** an incognito window at `http://localhost:3000/join?slot=a`, DevTools device toolbar at 375×812, DevTools undocked. Tap **I'm in**, leave the name empty (it shows "Judge A").
4. **Phone B (the insider):** a second incognito window (or another Chrome profile) at `http://localhost:3000/join?slot=b`, same size. **I'm in**, name empty ("Judge B").
5. Offer text (below) copied to the clipboard.

Join the phones after the reset: reset clears the seats.

### Firing the beats from /admin (recording alone)

You play both judges by clicking the two phone windows. Everything else you fire from the `/admin` tab, under **Live fallbacks**, then cut the switch out in the edit:

| Beat | Button on /admin |
| --- | --- |
| Quiet route stalls and reroutes | **Stall a route now** (tap twice) |
| The 97-days-late answer | **Send the late answer now** |
| Brief, once both answers are in | **Build brief now** |
| Judge B's answer, if you skip phone B | **Send Judge B's answer** |

Without the buttons, the stall fires 100 s after **Find insiders**, the late answer at 110 s and the brief about 115 s. That also works; cut the wait.

### Desktop

- Do not disturb on. Quit Discord, Slack, Teams and mail. Pause OneDrive sync.
- Record the browser only, or hide the taskbar.
- No terminal, `.env.local`, admin secret or file explorer in any frame.
- Cursor medium size; turn on click highlights in OBS if you can.

### Takes

- Take 1: `/connect` and the start page (0:00 to 0:35).
- Take 2: the board from **Find insiders** to the offer check and `/managers` (0:35 to the end). Run it straight through; cut the waits in the edit.
- Phone windows: either side by side with the board in one capture, or picture-in-picture on the right third in the edit.
- Record the voice-over after, reading to the cut. It runs about 250 words at 2.2 words a second.

## Script

| Time | On screen (page, what to click) | Voice-over |
| --- | --- | --- |
| 0:00–0:10 | **Hook.** Start page `http://localhost:3000/`, Bridge logo, still. | "A brand offers me a paid reel. What did they pay the last creator? Did the money arrive on time? Small creators negotiate blind." |
| 0:10–0:22 | **Data.** Click **Where does your network come from?** On `/connect`, in **LinkedIn connections**, click **Use sample file**. Hold on "You know 3 people at brands in the network", first row **Lumen Skincare**. | "Parrha starts from data a creator already has. This network is invented for the demo, and so is this LinkedIn file. Three people I know work at brands in it." |
| 0:22–0:30 | **Gmail.** On the Gmail and Calendar card, click **Show an example**. Hold 2 s on the result. | "Parrha checks your Gmail and Calendar for brands you've already talked to. It reads who you emailed and met, never the messages." |
| 0:30–0:38 | Click **Next: pick a brand**. Switch stays on **Brand**. Type `Lumen Skincare` (goal is already "paid reel deal"). Click **Find insiders**. | "Say the offer is from Lumen Skincare. I type the brand and go." |
| 0:38–0:55 | **Board.** Route map, left (You) to right (Lumen Skincare). Point at the three insiders, then the faint pending routes, then one evidence item. | "It found three creators with records tying them to Lumen: an invoice, an email thread, a paid post. Then it draws the warmest path to each, through people I know, three hops at most. That part is plain code, not AI." |
| 0:55–1:12 | **Phones.** Phone A: tap **Forward to Judge B**. The route glows on the board. Phone B: tap **$1,500-$2,000**, then **Send**. The route turns solid ember and the answer card shows "$1,500-$2,000". | "My friend in the middle gets one button: forward. The insider gets one question: what did Lumen pay? One tap, then send. No account, no typing." |
| 1:12–1:25 | **Reroute.** (/admin: **Stall a route now**, then **Send the late answer now**.) Noor's route shows "didn't answer in time" and **Rerouted**, a new path through Owen lights up, then Tessa's card: Glow Agency paid 97 days late. | "Not everyone answers. This route went quiet, so it moved to the next-best path by itself. Another creator answered: Lumen's agency paid her 97 days late." |
| 1:25–1:43 | **Cited brief.** (/admin: **Build brief now** if it isn't there.) "Your brief is ready". Point at the **Ask for** line ($1,500–$2,000 for a reel), then the Glow Agency line and its citation numbers. Hover one number to show its source. End on the AI strip: "Every line cited". | "Then the brief. Ask for fifteen hundred to two thousand for the reel, and watch the agency. The model writes, code checks every line. A line with no source gets dropped. The strip shows what the AI did and what code checked." |
| 1:43–1:52 | **Offer check.** Under the brief, click **Paste an offer**, paste, click **Check this offer**. Two claims show **Contradicted**: the reply address (look-alike domain) and the $149 starter-kit fee. | "Paste the offer itself. Two red flags: the reply address isn't Lumen's domain, and Lumen never charges creators a fee." |
| 1:52–1:55 | **End card**: Parrha logo, "Reach any brand through the creators who've already worked with it.", `github.com/shambo2/parrha`. | "Parrha. Reach any brand through the creators who've already worked with it." |

About 245 words. If the read runs long, cut "No account, no typing." (0:55) and "The strip shows what the AI did and what code checked." (1:25) first.

### Optional /managers beat (only if the cut has room)

Insert at 1:52 for 5 s, before the end card: open `http://localhost:3000/managers`. Show the top 3 managers, the path You → Tamsin Reid → Leah Ferreira, and the referral message with its send hint. Voice-over: "Same idea for managers: the top three for creators like me, and a warm path to a happy client." This pushes the end to 2:00 exactly, so trim the Gmail hold to 1 s.

## What to say and not say

- The answer card shows the band, "$1,500-$2,000". Don't say the insider said $1,800.
- The two **Contradicted** claims are the reply domain and the $149 fee. The $2,500 rate and net-15 are **Unverified**; don't call them false or red flags.
- Say "the model writes" only while the AI strip's steps read Cached. If one reads Demo, re-warm first.
- With cached output nothing is dropped, so no line is struck through. Point at "Every line cited". Don't imply a line was removed in this take.
- The brief wording changes on every re-warm. Read the real lines once before you record. The facts in the voice-over ($1,500–$2,000, Glow Agency, 97 days) are in every version.
- Call the 0:22 beat "Gmail" in the voice-over. Not "Google sign-in", not "headers". If the card or its **Show an example** button isn't on screen, drop the beat and give the time to the board.
- Don't call it a Stan extension or integration. Don't claim real users, real brands or real payment data.

## Offer text

Paste exactly this (`DEMO_OFFER_TEXT` in `src/lib/llm/demo-ids.ts`). The cache matches it only character for character:

```text
Hi! I'm Kara from Glow Agency, the official creator partner for Lumen Skincare. We'd love you for a paid reel: $2,500, paid net-15. To lock your spot, send a $149 refundable starter-kit fee today. Dana on the Lumen team approved you personally, but this offer expires in 24 hours. Reply to kara@lumen-skincare-partners.example
```

## 30-second fallback cut

If time is short, record only take 2 and use this. Ends at 0:30.

| Time | On screen | Voice-over |
| --- | --- | --- |
| 0:00–0:06 | Start page, type `Lumen Skincare`, **Find insiders**. | "What did this brand pay the last creator? Parrha asks the creators who know." |
| 0:06–0:13 | Board: three insiders, routes on the map. Phone B taps **$1,500-$2,000**, **Send** (or /admin **Send Judge B's answer**). | "It finds them from evidence and asks through a friend. One tap to answer. The network is invented for the demo." |
| 0:13–0:23 | Brief: the **Ask for** line, then "Every line cited" in the AI strip. | "The model writes the brief, code checks every line has a source. Ask fifteen hundred to two thousand." |
| 0:23–0:30 | Offer check: two **Contradicted** claims. End card. | "And it flags the fake fee and the look-alike domain. Parrha." |

## Shot list

| # | Shot | Source | Length |
| --- | --- | --- | --- |
| 1 | Start page, still | Tab 1 | 10 s |
| 2 | `/connect`: LinkedIn **Use sample file**, result | Tab 1 | 12 s |
| 3 | `/connect`: Gmail, **Show an example**, result | Tab 1 | 8 s |
| 4 | **Next: pick a brand**, type Lumen Skincare, **Find insiders** | Tab 1 | 8 s |
| 5 | Board: insiders, pending routes, evidence | Tab 1 | 17 s |
| 6 | Phone A **Forward**, route glows; phone B band + **Send**, route solid, answer card | Phone windows + Tab 1 | 17 s |
| 7 | Stall, **Rerouted**, new path, 97-days card | Tab 1 | 13 s |
| 8 | Brief, citation hover, "Every line cited" | Tab 1, zoom in edit | 18 s |
| 9 | **Paste an offer** → two **Contradicted** | Tab 1 | 9 s |
| 10 | End card | Editor | 3 s |

## Capture checklist

- [ ] 1920×1080, 30 fps, horizontal; browser zoom 100%, full screen, bookmarks bar hidden, no extensions visible.
- [ ] Production build (`npm run demo:start`), `DEMO_MODE` on, cache warmed (31 ok), strip reads Cached.
- [ ] `/admin` reset before the phones joined; default names "Judge A" and "Judge B", no real names typed.
- [ ] Phone windows at 375×812, DevTools hidden or cropped.
- [ ] No terminal, `.env.local`, admin secret, `/admin` tab or file paths in any frame.
- [ ] Voice-over says once that the network is invented.
- [ ] Nobody else's face, voice or name in the video. If anyone else appears, get consent first:
  - [ ] Consent: ____________ (name, date, how given)
- [ ] Exported file is 2:00 or less (check the file, not the timeline).
- [ ] Uploaded (YouTube unlisted, Instagram, LinkedIn or X); link pasted into `docs/launch/devpost.md` and the Devpost form.
