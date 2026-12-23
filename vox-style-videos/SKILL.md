---
name: vox-style-videos
description: Make Vox style explainer videos on this computer with Claude writing all the animation in code, in two formats. SHORT - a vertical 30-60 s paper-map Short with real country borders, moving paper pieces, a desk, captions and paper sounds. DOCUMENTARY - a widescreen documentary cut from real archive film, scanned documents with a yellow marker, big years, a TV set and a red paper table. Uses Everygen first for everything it can do (topics, script, voice, props, music, thumbnail) and does the research, fact check, animation, edit and sound here. Use whenever the user wants a Vox style video, a paper map animation, a map or border Short, a geography or history explainer, a documentary with archive footage, says "vox-style-videos", or gives a script or voice recording for one of these - even if they only name a topic.
---

# Vox style videos

`SKILL` = this folder. `PROJECT` = a new folder per video. On a Mac, `python` is `python3`.

| Format | Read before you build | Learn from |
|---|---|---|
| SHORT: one map, one thing that moves, 1080x1920, 24 fps | `references/short.md` | `examples/no-country/` |
| DOCUMENTARY: a new shot about every 2 seconds, 1920x1080, 30 fps | `references/documentary.md` | `examples/nuke-the-moon/` |

Both: `references/everygen.md` before the first Everygen call, `references/facts-and-rights.md` before the fact check and before using anybody's film, picture or document.

## Rules
- **Everygen first.** Every step in the table in `references/everygen.md` goes through the Everygen connector when it is connected. If it isn't, or a step fails, say so in one line and use the fallback in that table. Never swap in another paid service. Say what a step costs before the first one that costs credits, and wait for a yes.
- **Never invent history.** No generated or retouched documents, news film, photos, quotes, maps or people presented as real. Generated pictures are for props and textures only. A fact without a source you have opened does not go in the script.
- **The words are the clock.** Every move, cut and sound takes its time from `cues.json`, never from a typed number. A new voice then re-times the whole video by itself.
- **Look at the pictures.** After every change, draw stills and look at them. Numbers don't see an ugly shot. You can't hear, so never say that the sound is good: give the numbers and ask the user to listen.
- **Original work.** Copy the look, never another channel's script, shots, logo or name. Don't put the word Vox in the video.
- Ask before you download anything: name, source and size. Tell the user the first voice step downloads a speech model once (about 1.5 GB).

## Steps
1. **Topic.** None given: offer 5 with a source link each. A Short needs one odd fact you can point at on a map and one thing that moves. A documentary needs one odd fact with a real document or film behind it.
2. **Script.** Draft it with Everygen, then rewrite it with `references/everygen.md` (its drafts add filler and sometimes facts). Short: 75-130 words, the odd part first, the last line leads back to the first. Documentary: one scene at a time, 60-110 words each, a scene ends on a question that the next one answers. Short spoken sentences.
3. **Fact check.** Show each line next to its source. Mark lines without one, and cut or fix them. **The user approves the script.**
4. **Project.** `python SKILL/scripts/new.py short|documentary PROJECT "Title"`. It checks the computer and tells you what is missing. Everything after this runs inside PROJECT. Put the approved script in `script.txt`, one spoken line per line. Line numbers start at 0. `[1.4]` at the end of a line asks for a pause of 1.4 s after it.
5. **Voice.** No voice yet: `python voice.py estimate` guesses the times, so you can build. Everygen voice: save it, then `python voice.py ready FILE`. The user's own recording: `python voice.py takes FILE`, read the list, fix every line marked CHECK, then `python voice.py cut`.
6. **Pictures and film.** Short: `python map.py ...` makes the map. Documentary: find real film and documents, show a table (what, source, rights), then `python bake.py ...` cuts them.
7. **Scene.** Write `src/scene.js`. Plan one picture per line first. For the documentary, plan one shot per 2 seconds.
8. **Stills.** `node render.mjs 0.2 1.5 3 ...` with 15-25 seconds spread over the whole video, then `python sheet.py`. Look at the sheet, and at the busy ones in full size. Fix everything you see in one go, repeat. Three or four rounds are normal. Look for: something cut off, labels on top of each other or under the captions, an empty shot, a shot that doesn't show what the words say, a move that ends after its word.
9. **Show the user the sheet and wait for a yes** before the full render.
10. **Render.** `node render.mjs --video`. It prints its speed. Run it in the background when it takes more than two minutes.
11. **Sound.** Put a track in `music.mp3` (Everygen, or one the user owns) and list the sounds in `sounds.py`, one for every move you can see. `python sounds.py` prints how far the voice sits above the rest: 10-16 dB is right.
12. **Finish.** `python finish.py` joins picture and sound and measures the file. Fix every line that starts with `!!`. Then draw stills again at three places the user asked about, if any.
13. **Hand over.** The video, the sources, the credit lines for film and music, what to tell YouTube (`references/facts-and-rights.md`), what Everygen cost, and what you did not check.

## When something is off
- A pause or word is wrong: change `voice/takes.json` or `script.txt`, run the voice step again, then stills, render, sounds, finish. The scene re-times itself.
- `render.mjs` says a word doesn't exist: the script changed. Use a word from the printed list in `cues.json`.
- Rendering is slow: `--scale=.5 --n=8` for a quick look, `--jobs=2` on a small computer. The final render uses neither `--scale` nor `--n`.
