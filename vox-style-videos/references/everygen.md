# Everygen steps

Everygen is a connector with its own paid plan (everygen.ai). Its tool names below start with a prefix that differs per computer: search by the last part. If no Everygen tool exists, tell the user once how to connect it (Claude's settings, Connectors), and go on with the fallback.

Before the first step that costs credits: tell the user the price, wait for a yes. `estimate_generation_cost` quotes pictures and video only. A 45-second voiceover (662 characters) cost 1 credit in a test. At the end, say what was spent.

| Step | Everygen tool | You | Without Everygen |
|---|---|---|---|
| Topics | `niche_trends`, `browse_social`, `analyze_channel_style` | open a source for every idea | search the web |
| Script draft | `generate_script` (free), `rewrite_script` | give it checked facts, then rewrite and fact check | write it |
| Voice | `list_voices`, then `generate_voiceover`, all lines in one call | `voice.py ready` | the user records it: `voice.py takes`, `voice.py cut` |
| The user's own cloned voice | `clone_voice`, only from their own recording and only when they ask | the same | the same |
| Noisy recording | `edit_media`, denoise | cut the takes | cut the takes |
| Soft archive film or photo | `upscale_video`, `upscale_image` | check that faces and text did not change. If they did, use the original | use it as it is |
| Props: a TV set, a pin, a torn paper edge | `generate_image` on a plain green background, `find_image` for logos | cut it out, light it, place it | the TV set in the kit, or draw it in code |
| Cut-out of a person in a real photo | `remove_background` | place it, keep the photo unchanged | leave the photo square, like a print on the table |
| Music | `generate_audio` (instrumental), or `find_music` | place it under the story, `tune()` | a track the user owns |
| Sound effects | `find_music` with kind sfx | time them | `sound.py` makes them, nothing to license |
| Thumbnail | `list_workflows`, `get_workflow`, thumbnail | pick the picture and up to 4 words | a still from the video |

Everygen does **not** do these: the animation, maps, documents, archive film, edit, and the fact check. Never use its video generator for this look.

## Script drafts
Put the checked facts in the prompt and add "use these facts, add no others". The drafts still need work. In tests they:
- added filler ("um", "you know?", "it is just gone, like"),
- invented a dramatic line that no source supports ("the actual plan was even more extreme"),
- reworded a quote from a document.

So compare every line with the facts, remove what was added, put quotes back word for word, and read it aloud in your head. No sentence over 20 words.

## Voice
`list_voices` opens a picker for the user. Wait for their choice, never pick for them. Then send the whole script in one call, so the voice keeps its flow, without the `[1.4]` pause marks. Save the file from `audioUrl` in the project and run `voice.py ready` on it. Write numbers and names the way they should sound if the voice gets them wrong, but keep the normal spelling in `script.txt`.
If the call fails with "Choose one of our voices or your own saved voice", the saved voice is gone: let the user pick again, or record.

## Music
Ask for instrumental, no melody that fights the voice, a clear start, and a stop you can cut on. Songs in `find_music` can be commercial tracks: check before using one, because YouTube can claim the video. AI music has to be disclosed on YouTube.
