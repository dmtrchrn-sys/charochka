set -e
node_modules/.bin/esbuild main.tsx --bundle --minify --outfile=app.js
node_modules/.bin/tailwindcss -i style.css --content '*.tsx' -o app.css --minify
