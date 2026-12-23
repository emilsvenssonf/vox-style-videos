# Films, scans and pictures of "The Plan to Nuke the Moon"
None of these are in the skill. Ask before you download them, put them in `footage/` in the project, then run the commands there.

| File | Where | Rights |
|---|---|---|
| `sputnik.mpeg`, 22 MB | [New Moon, Universal Newsreel, October 1957](https://archive.org/details/1957-10-07_New_Moon) | marked public domain on archive.org |
| `vanguard.mpeg`, 115 MB | [Satellite A Bust, Universal Newsreel, December 1957](https://archive.org/details/1957-12-09_Satellite_A_Bust) | marked public domain on archive.org |
| `ivy.mpeg`, 1.3 GB | [Operation Ivy, 1952, National Archives](https://archive.org/details/gov.archives.arc.46856) | marked public domain on archive.org |
| `report.pdf`, 6 MB | [A Study of Lunar Research Flights, Vol I, 1959](https://archive.org/details/DTIC_AD0425380) | no copyright notice on the pages checked and stamped UNCLASSIFIED, but nobody states that it is public domain. A contractor wrote it. Say "no copyright notice found" |
| `moon.jpg`, 2 MB | the Moon from Apollo 11, AS11-44-6667, on images.nasa.gov | NASA photo: credit "NASA", and no hint that NASA supports the video |

Take the MPEG2 file of each film (the biggest one). Mute the films: the music in newsreels can have its own rights.

```
python bake.py clip new_title  footage/sputnik.mpeg 0.3 3.6
python bake.py clip liftoff    footage/sputnik.mpeg 15.6 5
python bake.py clip rays       footage/sputnik.mpeg 27.6 4.5
python bake.py clip split      footage/sputnik.mpeg 31.8 4.6
python bake.py clip orbit      footage/sputnik.mpeg 37.8 7.2
python bake.py clip bust_title footage/vanguard.mpeg 0.3 3.6
python bake.py clip pad        footage/vanguard.mpeg 34.5 5
python bake.py clip blast      footage/vanguard.mpeg 39 21
python bake.py page p1 footage/report.pdf 1
python bake.py page p3 footage/report.pdf 3
python bake.py page p5 footage/report.pdf 5
python bake.py still moon footage/moon.jpg
```

Operation Ivy was cut from three pieces of the long film, so its exact START times in the whole film are not known. Find these pictures with the contact sheet command in `references/documentary.md` and put their second in place of START:

```
python bake.py clip men  footage/ivy.mpeg START 5     two men in caps at a ship's rail, the left one starts to point after 2 seconds
python bake.py clip sun  footage/ivy.mpeg START 14    the fireball growing over the sea, from its first second, on red film
python bake.py clip dusk footage/ivy.mpeg START 7     dark clouds with the bright top of the blast above them, about 19 seconds after the first wide shot of the glowing clouds
```
