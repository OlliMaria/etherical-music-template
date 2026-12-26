# Etherical Music template

Your own place for your music on the internet. Free to listen, no accounts, no ads, no server to maintain.

It is a static site with a player and an installable app (PWA). Listeners can save their own playlists on their phone and share them by link. The music files stay in your own storage.

Made by Olli (Max AG / Etherical Records) with an AI assistant. Live example: https://etherical.mus.br/app/

[Leia em português](#em-português)

## What you get
- A grid of albums and a player (play, next, previous, seek, lock screen controls)
- Installs on the phone like an app, opens fast
- Downloads the next two tracks while you listen, so music keeps going without signal (subway, planes)
- Pauses and stays paused when headphones are unplugged
- "My playlists" saved only in the listener's browser, plus share by link (works on WhatsApp)
- Everything is plain HTML, CSS and JavaScript. No build step, no dependencies.

## What you need
1. **Your audio as MP3**, with similar loudness across albums. Keep your original files (WAV) somewhere safe.
2. **Storage for the audio**, for example Cloudflare R2 (bucket with public read). Check current prices and free tier.
3. **Any static hosting** for this folder: GitHub Pages, Cloudflare Pages, or a regular host with a file manager.
4. **A domain** (optional with GitHub Pages, but nicer).
5. Optional: Bandcamp and PayPal if you want people to buy or support you.

## Setup in 8 steps
1. Put your albums in a folder: `music/<album-id>/01 Track name.mp3` and, if you have one, `cover.jpg` in each album folder.
2. Upload that folder to your bucket. Make it publicly readable.
3. Allow your site to read the audio. In the bucket settings, paste **one** CORS rule from `cors-r2.json` (use your own domain). Pasting two rules at once is rejected.
4. Build the catalogue: `pip install mutagen` then
   `python3 make_catalog.py music "https://YOUR-BUCKET-URL/mp3/" "Your Name" "Your Site Title"`
   Open `catalog.json` and fix titles, years and subtitles. Or write it by hand, the format is short.
5. Change the name in `index.html` and `manifest.webmanifest`, and replace the icons (`icon-192.png` and `icon-512.png`).
6. Upload everything in this folder to your hosting. `index.html` must sit in the folder the server publishes (for example `public_html`).
7. Open the address on your phone and choose "Add to home screen" or "Install".
8. Test in airplane mode: play, let it go to the next track.

## Catalogue format
```json
{ "title": "My Music", "artist": "Your Name", "base": "https://YOUR-BUCKET-URL/mp3/",
  "albums": [ { "id": "first-album", "title": "First Album", "sub": "", "year": 2026,
    "cover": "first-album/cover.jpg",
    "tracks": [ { "title": "Track One", "file": "first-album/01.mp3", "dur": 200 } ] } ] }
```
`id` must never change after you publish: playlists that people saved and shared point to `album id + track number`. Add new tracks at the end of an album, do not reorder.

## Things that go wrong
- **Nothing plays, console says CORS:** the rule is missing, has the wrong domain (with or without `www`), or two rules were pasted.
- **Site did not change:** the file went to the wrong folder, or the browser cached it. Also the service worker: close and reopen the app.
- **Page takes minutes to open:** do not save pages from your browser with antivirus on. Some antivirus programs inject an external script into the saved file, and visitors without it wait for that script. Search the file for the name of your antivirus and remove the `<script>` line.
- **Playlists vanished:** they live in the browser. If the listener clears site data or changes phone, they are gone. Share the link to yourself as a backup.

## Be honest with your listeners
If AI helped with code, art or text, say it. A short "How this is made" page is enough.

## License
MIT. Use it, change it, improve it. If you build yours, tell me.

---

## Em português

Um lugar seu para a sua música na internet. Ouvir é de graça, sem cadastro, sem anúncio e sem servidor para cuidar.

É um site estático com player e aplicativo instalável. Cada ouvinte guarda suas playlists no próprio celular e compartilha por link (funciona no WhatsApp).

**O que você precisa:** seus áudios em MP3, um armazenamento (por exemplo Cloudflare R2), uma hospedagem de arquivos estáticos (GitHub Pages, Cloudflare Pages ou a sua), e um domínio.

**Passo a passo:** siga os 8 passos acima. Os pontos de atenção são três: a regra de CORS (cole **uma** só), a pasta certa do servidor, e nunca salvar páginas pelo navegador com antivírus ligado.

**Importante:** não mude o `id` dos álbuns nem a ordem das faixas depois de publicar, senão as playlists salvas e compartilhadas deixam de achar as músicas.
