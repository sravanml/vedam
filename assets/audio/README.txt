Audio clip naming convention
============================

Drop .mp3 files into this folder using the pattern:
  {part}{anuvaka}-v{verse}.mp3

Where:
  part     = "n" for Namakam, "c" for Chamakam
  anuvaka  = anuvaka number (1..11)
  verse    = verse number within that anuvaka

Examples:
  n1-v1.mp3   — Namakam, Anuvaka 1, Verse 1
  n1-v2.mp3   — Namakam, Anuvaka 1, Verse 2
  n1-v3.mp3   — Namakam, Anuvaka 1, Verse 3
  c2-v1.mp3   — Chamakam, Anuvaka 2, Verse 1

How it works on the page
------------------------
Each verse has a "Listen" audio player that is hidden by default.
When the page loads, the browser quietly tries to fetch the file.
  - If the file exists, the player appears.
  - If the file is missing (404), the player stays hidden.

So you can add audio clips incrementally — verses without a
corresponding file will simply not show an audio bar.

Format notes
------------
- mp3 is the most broadly supported format. 128 kbps is plenty
  for spoken/chanted audio and keeps file sizes small.
- If you have .m4a / .aac / .wav originals, convert with:
    ffmpeg -i input.wav -b:a 128k output.mp3
