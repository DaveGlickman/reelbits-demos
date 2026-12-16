# SHIELDMAIDEN: sound sources and licences

Every source is **CC0 1.0** (public-domain dedication): commercial use allowed, no attribution required, derivatives allowed.
Nothing synthesised, nothing paid, no account used, nothing from a commercial game, no non-commercial or no-derivatives licence.
Built 15 Dec 2026 by `tools/build_audio.py` (run from `shieldmaiden/game/audio`: `python3 -I tools/build_audio.py`), which reads only
`_raw/` and writes the 27 `.mp3` files, `sounds.json` and `tools/build_report.json` (measured loudness, true peak, length and loop-seam
checks of every output, measured again on the decoded .mp3). `_raw/` was deleted after the build to save disk; `tools/sources.json` lists
every source page and download URL used, so it can be fetched again to rebuild.

**How the licences were checked:** Freesound: each sound's own page was read and a download was kept only when the page links
`creativecommons.org/publicdomain/zero/1.0/` and no other licence (the site's HQ preview MP3 was downloaded; it needs no login).
OpenGameArt: the page lists **CC0 as its only licence**.

**Processing, all files:** cut to the part named below, layers mixed with the offsets and gains in the build script, every layer given
short edge fades (no cut clicks), 16 kHz low-pass and 15 Hz DC blocker, lead-in trimmed, cosine fade-out, loudness measured to
ITU-R BS.1770 (K-weighted, gated). Music: stereo, **-16 LUFS integrated**, 128 kbps. Effects: mono 96 kbps (ambiences stereo 96 kbps),
target -16 LUFS (integrated for sustained cues over 1.5 s, loudest 400 ms block for short ones; reel_spin, coin_tick, rune_hum -18) with
look-ahead limiting, and **true peak at or below -1.5 dBFS measured on the decoded .mp3** (hit-shaped effects reach that ceiling before
the loudness target, so their peaks sit consistently at -1.9 to -3.1 dBTP and `sounds.json` gains do the balancing). Loops get a 20 ms
seam ramp (removes the sample step at the wrap) and are encoded with the LAME gapless header (decoded length equals the source length
exactly in ffmpeg). Play loops through Web Audio (`AudioBufferSourceNode.loop = true`), not an `<audio loop>` element: browsers that
ignore the gapless header would add a few ms of silence at each wrap.

## Cues

| Cue | Type | Length | LUFS int / max 400 ms | Decoded true peak dBTP | What was done |
|---|---|---|---|---|---|
| amb_fire | loop | 14.0 s | -21.1 / -18.9 | -2.6 | 813328 flames loop + 532191 stove pops (5.5-23.5 s, -6 dB, high-pass 300 Hz); 14 s loop, 0.8 s crossfade; peak-limited (-21 LUFS), stereo 96 kbps |
| amb_wind | loop | 16.0 s | -16.0 / -14.0 | -6.0 | 638434 howling wind + 165526 mountain wind (30-50 s, -4 dB) layered; 16 s loop with 1 s equal-power crossfade; -16 LUFS, stereo 96 kbps |
| anticipation | one-shot | 1.979 s | -16.7 / -12.6 | -2.5 | 840719 riser (0.95-2.95 s) + 202004 singing-bowl swell + 184936 rumble fade-in, 2.0 s |
| axe_chop | one-shot | 0.741 s | -22.3 / -20.8 | -2.3 | 353708 swing whoosh (-6 dB) into 753925 axe hit + 421929 chop (pitched 0.9) + 177045 split (-8 dB), hits aligned at 0.2 s |
| banner_slam | one-shot | 0.949 s | -21.1 / -16.0 | -2.7 | 372877 iron-wood slam + 379924 desk slam (-4 dB) + 30822 tom (low-pass 500 Hz), hits aligned |
| click | one-shot | 0.217 s | -26.6 / -26.6 | -2.5 | 878238 wooden UI click, trimmed |
| coin_tick | loop | 1.0 s | -22.5 / -22.4 | -2.3 | ten clinks cut from 17502 (random pitch 0.94-1.12, random -4..0 dB) every 0.1 s on a circular 1.0 s timeline: seamless loop |
| fire_whoosh | one-shot | 2.187 s | -18.6 / -16.2 | -2.5 | 244926 fire whoosh + 260555 fire whoosh (-3 dB, +0.1 s) + 683179 fireball (-6 dB, +0.25 s) |
| grid_grow | one-shot | 2.19 s | -16.3 / -14.1 | -2.3 | 844329 stone slab grind (5.4-7.6 s, fade-in) + 184936 rumble (-6 dB) + 347149 stone drag knock at the end (-6 dB) |
| ground_strike | one-shot | 2.178 s | -20.2 / -17.9 | -2.9 | 353708 swing, then at 0.2 s: 431019 stone hit, 760567 pickaxe, 753925 axe hit (-6 dB), 268084 boom (low-pass 250 Hz), 554148 debris (-4 dB), 222521 earth crack tail (-8 dB) |
| music_base | loop | 49.389 s | -16.1 / -12.9 | -2.5 | "Vikings at Shore", whole authored loop (49.39 s, drums + low strings/drone); DC blocker, 20 ms seam ramp, -16 LUFS, stereo 128 kbps |
| music_bonus | loop | 29.35 s | -16.0 / -13.3 | -1.9 | "Ditty at the Viking Camp", whole authored loop (29.35 s, warmer and busier: ~5 note onsets/s vs ~2.5 in the base); DC blocker, 20 ms seam ramp, -16 LUFS, stereo 128 kbps |
| raven_caw | one-shot | 1.701 s | -16.5 / -14.0 | -2.3 | 758707 raven croaks 3.30-5.05 s (three calls), fade-out |
| reel_spin | loop | 2.044 s | -20.7 / -19.3 | -1.9 | 785157 spinning-wheel clatter (2-7 s) over 578491 stone rumble (low-pass 400 Hz, -6 dB); 2.044 s loop (two wheel turns), 0.3 s crossfade |
| reel_stop1-5 | one-shot | 0.372 s | -19.0 / -19.0 | -2.6 | 421928 wood chop (pitched 0.78-0.92) + 431019 stone knock (high-pass 200 Hz, -9 dB) + 30822 floor tom (low-pass 500 Hz, -6 dB), hits aligned; five pitch variants |
| rune_hum | loop | 4.0 s | -18.0 / -15.4 | -8.8 | 202004 singing-bowl sustain (8-16 s) + 880775 portal hum (low-pass 900 Hz, -14 dB); 4 s loop, 0.8 s crossfade |
| rune_light | one-shot | 2.007 s | -20.5 / -16.0 | -6.7 | 271370 bowl strike + 879797 shine chime (-4 dB) + 844398 sparkle flourish |
| shield_thump | one-shot | 1.143 s | -22.0 / -16.9 | -2.6 | 370203 shield bash (pitched 0.85) + 30822 tom (low-pass 700 Hz) + 268084 boom (low-pass 200 Hz, -6 dB) |
| total_win | one-shot | 4.78 s | -16.0 / -13.4 | -5.6 | two 459561 taiko hits (0, 0.45 s), then at 0.9 s: shield bash, metal ring, 704440 horn call (3.6 s), boom, men "HEY!", 479969 cheer |
| war_horn | one-shot | 2.821 s | -16.0 / -14.3 | -8.5 | 704440 viking horn in D (0.55-3.35 s, swell envelope) + 328541 deep horn under it (-10 dB) |
| win_big | one-shot | 3.156 s | -16.3 / -14.6 | -1.9 | 370203 shield bash, 268084 boom (low-pass 300 Hz), 342603 ring, 57204 men "HEY!" (+0.18 s), 704440 horn burst (+0.25 s), 479969 cheer (15.4-18.2 s, +0.35 s) |
| win_medium | one-shot | 1.008 s | -18.6 / -16.0 | -2.3 | 370203 shield bash + 30822 tom (low-pass) + 342603 ring + 471095 sword clash (-8 dB, +0.12 s) |
| win_small | one-shot | 0.885 s | -22.6 / -18.3 | -2.3 | 182112 first shield/sword ring (0.1-0.58 s) + 342603 metal ring (-8 dB) |

`sounds.json` also has `reel_stop` (= reel_stop1) so a single-name call works.

## Music: OpenGameArt

| Output | Source | Author | Licence |
|---|---|---|---|
| music_base | https://opengameart.org/content/viking-tales "Viking Tales" pack, file vikings_at_shore.wav | Eldritch Grim | CC0 (only licence listed on the page, read 2026-12-15) |
| music_bonus | https://opengameart.org/content/viking-tales "Viking Tales" pack, file ditty_at_the_camp.wav | Eldritch Grim | CC0 (only licence listed on the page, read 2026-12-15) |

## Effects and ambiences: Freesound

| Used in | Source | Author | Licence |
|---|---|---|---|
| amb_wind | https://freesound.org/people/felix.blume/sounds/165526/ "Wind singing in the mountain, some night cricket in background by felix.blume" | felix.blume | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| coin_tick | https://freesound.org/people/Jace/sounds/17502/ "Coin dropping.wav by Jace" | Jace | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| axe_chop | https://freesound.org/people/Veridiansunrise/sounds/177045/ "Log Split by Veridiansunrise" | Veridiansunrise | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| win_small | https://freesound.org/people/PixelsphereStudios/sounds/182112/ "Shield / sword hits.wav by PixelsphereStudios" | PixelsphereStudios | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| anticipation, grid_grow | https://freesound.org/people/qubodup/sounds/184936/ "Cinematic Rumble.flac by qubodup" | qubodup | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| anticipation, rune_hum | https://freesound.org/people/ryancacophony/sounds/202004/ "singing bowl sing.wav by ryancacophony" | ryancacophony | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| ground_strike | https://freesound.org/people/uagadugu/sounds/222521/ "Cracking Earthquake (cracking soil, cracking stone) by uagadugu" | uagadugu | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| fire_whoosh | https://freesound.org/people/hnhnh/sounds/244926/ "fire-whoosh.wav by hnhnh" | hnhnh | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| fire_whoosh | https://freesound.org/people/LookIMadeAThing/sounds/260555/ "Basic Fire Whoosh 2 by LookIMadeAThing" | LookIMadeAThing | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| ground_strike, shield_thump, total_win, win_big | https://freesound.org/people/LordHannes/sounds/268084/ "Bass Boom by LordHannes" | LordHannes | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| rune_light | https://freesound.org/people/inoshirodesign/sounds/271370/ "singing bowl strike sound by inoshirodesign" | inoshirodesign | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| banner_slam, shield_thump, win_medium, reel_stop1-5 | https://freesound.org/people/hello_flowers/sounds/30822/ "Tomtom6_TribalFloor.wav by hello_flowers" | hello_flowers | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| war_horn | https://freesound.org/people/Vendarro/sounds/328541/ "Deep Horn by Vendarro" | Vendarro | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| total_win, win_big, win_medium, win_small | https://freesound.org/people/oscaraudiogeek/sounds/342603/ "Low Metallic ring.wav by oscaraudiogeek" | oscaraudiogeek | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| grid_grow | https://freesound.org/people/Mediaman57/sounds/347149/ "Stone,Block,Drag,Wood,Grind.wav by Mediaman57" | Mediaman57 | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| axe_chop, ground_strike | https://freesound.org/people/SamsterBirdies/sounds/353708/ "Sword Swings by SamsterBirdies" | SamsterBirdies | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| shield_thump, total_win, win_big, win_medium | https://freesound.org/people/nekoninja/sounds/370203/ "shield guard by nekoninja" | nekoninja | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| banner_slam | https://freesound.org/people/Hakren/sounds/372877/ "Iron-Wood Slam by Hakren" | Hakren | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| banner_slam | https://freesound.org/people/Supercow8399/sounds/379924/ "Slamming on Wooden Desk.mp3 by Supercow8399" | Supercow8399 | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| reel_stop1-5 | https://freesound.org/people/micahlg/sounds/421928/ "Chopping wood 01 by micahlg" | micahlg | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| axe_chop | https://freesound.org/people/micahlg/sounds/421929/ "Chopping wood 02 by micahlg" | micahlg | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| ground_strike, reel_stop1-5 | https://freesound.org/people/CamoMano/sounds/431019/ "Stone hit by CamoMano" | CamoMano | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| total_win | https://freesound.org/people/Infinita08/sounds/459561/ "Taiko Drum Sequence for Looping (The Sacrifice) by Infinita08" | Infinita08 | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| win_medium | https://freesound.org/people/spycrah/sounds/471095/ "Sword clash 1.wav by spycrah" | spycrah | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| total_win, win_big | https://freesound.org/people/craigsmith/sounds/479969/ "R29-46-Men Yell and Cheer at Sporting Event.wav by craigsmith" | craigsmith | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| amb_fire | https://freesound.org/people/mcmikai/sounds/532191/ "Fire in the stove by mcmikai" | mcmikai | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| ground_strike | https://freesound.org/people/Nox_Sound/sounds/554148/ "Foley_Impact_Stones_Strong_Debris_Stereo_DS.wav by Nox_Sound" | Nox_Sound | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| total_win, win_big | https://freesound.org/people/Jace/sounds/57204/ "Men Shouting Hey.wav by Jace" | Jace | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| reel_spin | https://freesound.org/people/PostProdDog/sounds/578491/ "Heavy stone door opens 2 by PostProdDog" | PostProdDog | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| amb_wind | https://freesound.org/people/The_Isot_is_Back/sounds/638434/ "Cold Howling Wind/Breeze (Loopable) by The_Isot_is_Back" | The_Isot_is_Back | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| fire_whoosh | https://freesound.org/people/NearTheAtmoshphere/sounds/683179/ "Fireball by NearTheAtmoshphere" | NearTheAtmoshphere | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| total_win, war_horn, win_big | https://freesound.org/people/roemergruft/sounds/704440/ "Viking Horn in D.wav by roemergruft" | roemergruft | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| axe_chop, ground_strike | https://freesound.org/people/xkeril/sounds/753925/ "Axe chopping wood by xkeril" | xkeril | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| raven_caw | https://freesound.org/people/SoundsLikeYukon/sounds/758707/ "Raven at Marsh Lake by SoundsLikeYukon" | SoundsLikeYukon | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| ground_strike | https://freesound.org/people/NoisyRedFox/sounds/760567/ "Pickaxe3 by NoisyRedFox" | NoisyRedFox | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| reel_spin | https://freesound.org/people/Vrymaa/sounds/785157/ "Spinning wheel for wool by Vrymaa" | Vrymaa | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| amb_fire | https://freesound.org/people/NickTayloe/sounds/813328/ "Crackling Flames (loop) by NickTayloe" | NickTayloe | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| anticipation | https://freesound.org/people/SoundEffectsForAll/sounds/840719/ "Simple Riser by SoundEffectsForAll" | SoundEffectsForAll | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| grid_grow | https://freesound.org/people/NahuelMartinez/sounds/844329/ "Stone Slab Door Grinding - Heavy Rock Scrape (Mono) by NahuelMartinez" | NahuelMartinez | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| rune_light | https://freesound.org/people/SkySpeira/sounds/844398/ "Mysterious Sparkle Flourish by SkySpeira" | SkySpeira | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| click | https://freesound.org/people/Qvantor/sounds/878238/ "UI Click Wooden by Qvantor" | Qvantor | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| rune_light | https://freesound.org/people/Qvantor/sounds/879797/ "Shine Chime by Qvantor" | Qvantor | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
| rune_hum | https://freesound.org/people/Qvantor/sounds/880775/ "Magic Portal Hum by Qvantor" | Qvantor | CC0 1.0 (only licence linked on the sound's page, read 2026-12-15) |
