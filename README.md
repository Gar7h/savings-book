# Saving Book

![Preview](preview.png)

## Run
    APP_PASSWORD='a-long-password' npm start
Open http://localhost:3000. The username can be anything.

## Files
- `public/index.html`: page layout
- `public/styles.css`: looks
- `public/js/app.js`: buttons, form, table
- `public/js/excel.js`: import and export
- `public/js/storage.js`: saving and loading
- `public/js/charts.js`: charts
- `public/js/format.js`: small helpers
- `server.js`: password and data storage

## Hosting
Use a host that runs Node, has HTTPS and keeps files on a persistent disk.
Set `APP_PASSWORD`, and set `DATA_FILE` to a path on that disk.
