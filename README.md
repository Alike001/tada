# Tada: children's drawings that talk

**Try it: [tada-drawings.vercel.app](https://tada-drawings.vercel.app)**. Press "Start with sound", then slide a finger over the black side.

**Watch the demo (3 minutes): [youtu.be/ofhspaC7MIY](https://youtu.be/ofhspaC7MIY)**

A child tells the story of their drawing. A parent who can't see it slides a finger over the picture and hears each part in the child's own voice.

![Left: the drawing Tobi made. Right: what his mum sees, black, with the tall flower showing where her finger has been.](docs/touch.jpg)

Built for Slay Hacks 2026. [Features](#features) · [Run it on your computer](#run-it-on-your-computer) · [Test it](#test-it) · [How the AI is used](#how-the-ai-is-used) · [Limits](#limits)

## Why

We asked a vision model to describe one child's drawing for a blind person. It saw "two smiling stick figures, one in red and one in pink". The child in our sample says: "This is you, Mummy! And this little one is me."

AI can tell a mother there are two people. Only her child can tell her it's them. So in Tada the child is the storyteller, and AI only joins their words to places on the paper.

![Mummy and the child cut out of the drawing, beside the words "AI can tell her there are two people. Only her child can tell her it's them."](docs/why.jpg)

- 21% of blind and low-vision people who use AI picture descriptions said a mistake had harmed them, against 9% of sighted users ([American Foundation for the Blind, August 2026](https://afb.org/sites/default/files/2026-09/New%20Doors%20New%20Locks%20-%20AI%20Blindness%20Report%20-%20Accessible.pdf); all kinds of pictures, not only drawings).
- Blind and low-vision parents preferred the child's own story, and children wanted to correct the AI before their parent heard it ([Chheda-Kothary, Wobbrock and Froehlich, 2024](https://arxiv.org/abs/2407.18874); 14 people and five families).

## What it does

1. **Tell.** Photograph the drawing. The child presses one button and talks.
2. **Check.** AI suggests the place for each thing they said. The child says yes, or touches the right spot. Nothing is saved without that.
3. **Touch.** The parent slides a finger. A soft tone rises near each part, then the child's voice plays.

| AI suggests a place | The child corrects it |
|---|---|
| ![The app asks "Did I find the right place?" with a dotted box round the front door](docs/check.jpg) | ![The child has touched the sun, and a dotted circle marks the new place](docs/correct.jpg) |

## Features

**For the child**
- **Talk, don't type.** One recording for the whole drawing. AI splits it into parts.
- **The last word.** Every part has "Yes", "No, I'll show you", "Hear it again" and "Leave it out".
- **Works without AI.** If AI is busy or offline, the talk is split at its pauses and the child points to each part.

**For the parent**
- **Touch and hear.** The tone rises as a finger gets closer, and moves left and right in headphones. A spot nobody talked about says so.
- **Screen reader and keyboard.** Every part is a named button, on the picture and in a list.
- **Take me round** plays the whole drawing, one part after another.

**For everyone else**
- **Close your eyes** turns the screen black, so a sighted person can try finding every part by sound.
- **Try it with Tobi's drawing** runs the real steps with a sample picture and voice. No drawing or microphone needed.
- **Your drawings** keeps saved drawings on the device, to open again or delete.
- **Send it to family** makes one file with the picture, the voice and the player inside. Tada doesn't deliver it: on phones that allow it, the button opens the share list (WhatsApp, email and so on); elsewhere it saves the file to attach yourself. It opens in a web browser with no app, account or internet.

| Close your eyes: every part found | The family file, opened with no internet |
|---|---|
| ![A black screen with the whole drawing shown and the words "You found everything"](docs/found.jpg) | ![The drawing in a browser, with Mummy outlined and her words beside it](docs/family.jpg) |

## How the AI is used

| Job | Model (on Groq) | If it fails |
|---|---|---|
| Hear the words and when each was said | `whisper-large-v3-turbo` | the browser splits the talk at its pauses |
| Split the talk and find each part | `qwen/qwen3.8-27b` | `openai/gpt-oss-20b` splits, the child points |

`lib/parts.ts` holds the rules that keep the AI honest: a part's name may only use words the child said, and sound clips can't overlap.

**Tested on ten real children's drawings**, with 64 sentences we wrote and pass marks set first (`eval/RULE.md`): split 59 of 64, right place 48 of 54, refused 10 of 10 things that weren't drawn. It chose a wrong place six times, which is why the child checks every part.

## Run it on your computer

You need [Node](https://nodejs.org) 22.18 or newer, and a modern browser.

```
git clone https://github.com/Alike001/tada.git
cd tada
npm install
npm run dev
```

Open the address it prints, normally **http://localhost:5173**. This already works without a key: the child points to each part by hand.

**To turn the AI on**, get a free key from [Groq](https://console.groq.com), put it in a file called `.env`, and start `npm run dev` again:

```
GROQ_API_KEY=your-key
```

The key stays on the server and `.env` is ignored by git.

If it says "Cannot find native binding", a download was cut off. Delete `node_modules` and run `npm install` again.

**To put it online**, import the repo in Vercel and set `GROQ_API_KEY` there.

## Test it

**By hand, in about three minutes**

1. On the first page, press **Start with sound** and slide over the black side. The tone rises, then Tobi speaks.
2. Press **Close your eyes** and find all six parts by sound. **Open your eyes** brings the page back.
3. Go to **Add a drawing**, then **Try it with Tobi's drawing**, then **Use Tobi's voice**. With a key, AI suggests places after about ten seconds. Without one, you point.
4. Answer each part. Press **No, I'll show you** on one and touch a different place.
5. Name it and save it, then press **Tab** through the parts to hear them from the keyboard.
6. Under **Send it to family**, make the file, turn your internet off, and open the file in a browser.
7. Go to **Your drawings** and delete it.

To use your own drawing, choose **Take or choose a photo** and allow the microphone. Browsers only allow the microphone on `localhost` or `https`, so to test on a phone use the [live site](https://tada-drawings.vercel.app).

**Automatic checks**

```
npm test         # the rules that keep the AI honest
npm run build    # type check and build
```

The browser test goes through the whole product in Chrome at phone size. It needs `google-chrome` and `ffmpeg` installed, and `npm run dev` running in another window:

```
ffmpeg -i public/sample/voice.mp3 talk.wav
node test/browser.mjs talk.wav         # AI switched off, the child points
node test/browser.mjs talk.wav live    # with the real AI (needs a key)
```

If the app is on another address, put `SITE=http://localhost:PORT/` before `node`. Speech in the test is Tobi's sample voice.

Each visitor can use the AI 12 times an hour. On your computer, restarting `npm run dev` resets that.

## Where things are

- `src/touch.ts`: the touchable drawing. `src/make.ts`: tell and check. `src/send.ts`: the family file. `src/land.ts`: the landing page.
- `api/tell.ts`: the only server code. It stores nothing.
- `test/`: the automatic checks. `docs/`: the pictures on this page.
- `eval/`: the AI test, its rule, and every answer it gave.

## Privacy

Saved drawings stay on the device. The photo and recording are sent once to Groq for matching, and Tada keeps no copy. To share the free AI fairly, the server holds a visitor's network address in memory for up to an hour.

## Limits

- No blind parent and no real child has tested it yet. That is the next step.
- The AI test used typed talks in English, not children's speech.
- It is made for drawings. We tried family photos too: the AI found only 10 of 17 things before the free limit stopped the test, so we left them out (`eval/PHOTOS.md`).
- Some families in the research also liked raised paper they could feel. Tada doesn't replace that.
- The free AI plan allows about 100 pictures a day. After that, the child points by hand.
- The family file may show only a preview on some phones until it is opened in a browser.

## Credits

- Sample drawing: [Øyvind Holmstad](https://commons.wikimedia.org/wiki/File:Barnebilde_tegning_med_sol_og_blomster.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), straightened and brightened. That licence also covers the screenshots in `docs/` that show it; the code is [MIT](LICENSE).
- Tobi, his words and his voice are invented. The voice is Groq's Orpheus, raised in pitch.
- Fonts: Atkinson Hyperlegible Next (Braille Institute) and Gochi Hand, both under the Open Font License.
- Related work: [ArtInsight](https://github.com/makeabilitylab/ArtInsight) (University of Washington) describes children's art to blind parents and records the child. Tada shares none of its code.
