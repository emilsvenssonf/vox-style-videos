# Vox Style Videos

A free skill for Claude that makes Vox style explainer videos on your own computer. Claude writes all the animation in code. No AI video generator.

![Stills from both example videos](preview.jpg)

| Format | What you get | Example in this repo |
|---|---|---|
| Short | A vertical paper map: real borders, moving paper pieces, a desk, captions and paper sounds | ["This Land Has No Country"](vox-style-videos/examples/no-country), 45 s |
| Documentary | Widescreen: real archive film, scanned documents with a yellow marker, big years, a TV set, a red paper table | ["The Plan to Nuke the Moon"](vox-style-videos/examples/nuke-the-moon), first two scenes, 46 s |

Both examples come with their complete code: the scene, the word times and the sounds.

## Install

You need **Claude Code** on your own computer: the Code tab of the Claude desktop app, or `claude` in a terminal.
Then paste this into Claude:

```
Install this skill for me, and set up everything it needs: https://github.com/emilsvenssonf/vox-style-videos
```

Claude copies the skill, checks what is missing and asks before it downloads anything. It only has to do this once.

<details>
<summary>Install it by hand</summary>

**1. Get the programs:** [Google Chrome](https://www.google.com/chrome/) or Microsoft Edge, [Node.js 20 or newer](https://nodejs.org),
[ffmpeg](https://ffmpeg.org/download.html) and [Python 3.10 or newer](https://www.python.org/downloads/). On Windows you can use PowerShell:

```powershell
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Gyan.FFmpeg
winget install -e --id Python.Python.3.12
```

**2. Copy the skill.** Windows (PowerShell):

```powershell
$zip = "$env:TEMP\vox-style-videos.zip"
$out = "$env:TEMP\vox-style-videos"
Invoke-WebRequest -UseBasicParsing https://github.com/emilsvenssonf/vox-style-videos/archive/refs/heads/main.zip -OutFile $zip
Expand-Archive $zip $out -Force
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null
Copy-Item "$out\vox-style-videos-main\vox-style-videos" "$HOME\.claude\skills" -Recurse -Force
```

Mac (Terminal):

```bash
mkdir -p ~/.claude/skills
curl -fL https://github.com/emilsvenssonf/vox-style-videos/archive/refs/heads/main.tar.gz | tar -xz -C ~/.claude/skills --strip-components=1 vox-style-videos-main/vox-style-videos
```

**3. Get the Python parts and check the computer.** Windows:

```powershell
python -m pip install numpy scipy pillow faster-whisper pypdf
python "$HOME\.claude\skills\vox-style-videos\scripts\new.py" check
```

On a Mac, use `python3` and `~/.claude/skills/vox-style-videos/scripts/new.py`.

</details>

## Use it

Start a **new** Claude Code session in an empty folder. These are the five prompts from the video.

The skill uses the [Everygen](https://everygen.ai) connector for everything Everygen can do: topics, script, voice, props, music and the
thumbnail. Everygen is a paid service of its own. Without it, Claude writes the script, you record the voice, and you bring your own music.

**1. Topics**

```
Use the vox-style-videos skill. Give me 5 ideas for vertical map Shorts and 5 ideas for widescreen documentaries.
Shorts: one weird fact I can point at on a map, told with one thing that moves.
Documentaries: one weird fact with a real document behind it, and old film I'm allowed to use.
Give me a source link for every idea. Leave out any idea you can't find a source for.
```

**2. Scripts**

```
I pick Short number [X] and documentary number [Y]. Write both scripts with Everygen.
Short: about 120 words, the weird part first, and end where it started.
Documentary: one scene at a time. Scene 1 ends on a question, and scene 2 starts answering it.
```

**3. Fact check**

```
Before I record, open the source for every quote, number, date and border in both scripts.
Show me each line next to its source. Mark every line that has no source.
```

**4. The Short**

```
Here's my script and my voice recording. Make it a vertical map Short.
Keep the last good take of each line, and time everything to my words.
Show me still pictures before you render the video.
```

**5. The documentary**

```
Here's my script and my voice recording. Make it a widescreen documentary.
Find real film and documents first, and give me a table with the source and rights for each one.
Only generate props, never history. Show me still pictures before you render the video.
```

For an Everygen voice instead of your own, say "Let me pick an Everygen voice" in prompts 4 and 5.

## Good to know

- **Claude stops to show you the script and the stills.** Say what you want changed before the long render.
- **Mistakes in a recording are fine.** Say the line again. The skill keeps the last good take and cuts the pauses.
- **The first voice step downloads a speech model once** (about 1.5 GB). It listens on your computer, so your recording isn't uploaded.
- **Render time** on an RTX 5080: about 1 second per second of a Short, and about 25 seconds per minute of documentary. Slower computers take longer.
- **Borders are today's**, from Natural Earth. They show who controls a place, not who is right. Check old or disputed borders.
- **Check the rights** of every film and document yourself. The skill makes a table for you, but it isn't a lawyer.
- **Make your own stories.** Copy the look, never a channel's script, shots or logo.
- **Tested on Windows 11** with Chrome and an NVIDIA card. The Mac steps and Everygen's voiceover step are not tested yet. If something breaks,
  [open an issue](https://github.com/emilsvenssonf/vox-style-videos/issues).

**Remove it:** delete `.claude/skills/vox-style-videos` in your home folder.

## License

The skill is [MIT](LICENSE). The map data, the font and the TV picture have their own terms: see [NOTICE.md](NOTICE.md).

Not affiliated with Vox Media, Anthropic, Everygen or YouTube.
