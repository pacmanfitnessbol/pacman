#!/bin/bash
# Publica en GitHub Pages. Uso: bash _dev/publicar.sh "mensaje"   (antes: build.sh y probar.sh deben salir bien)
set -e; R="$(cd "$(dirname "$0")/.." && pwd)"; cd "$R"
git add -A && git -c user.name="Pacman (Claude)" -c user.email="pacmanfitness@users.noreply.github.com" commit -qm "${1:-Mejoras de Pacman}" && git -c push.negotiate=true push -q origin main
echo "publicado v $(python3 -c "import json;print(json.load(open('version.json'))['v'])")"
