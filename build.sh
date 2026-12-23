set -e
node_modules/.bin/esbuild main.tsx --bundle --minify --outfile=app.js
node_modules/.bin/tailwindcss -i style.css --content main.tsx -o app.css --minify
