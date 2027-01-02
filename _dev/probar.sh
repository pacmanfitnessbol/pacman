#!/bin/bash
# Prueba Pacman en modo PC (Electron) con datos de prueba. Uso: bash _dev/probar.sh   (instala lo necesario la primera vez)
R="$(cd "$(dirname "$0")/.." && pwd)"; P=/tmp/pacman-pd
mkdir -p /home/claude/canva /home/claude/labtest /tmp/pacman-manual ~/.config/Pacman && cp "$R"/_dev/labtest/* /home/claude/labtest/
echo '{"carpeta":"/tmp/pacman-manual"}' > ~/.config/Pacman/ajustes-pc.json
if [ ! -d $P/node_modules/electron ]; then mkdir -p $P && cp "$R"/_dev/pd/* $P/ && cd $P && npm i --no-audit --no-fund electron@38 playwright@1 >/dev/null 2>&1; fi
command -v xvfb-run >/dev/null || (apt-get update -qq && apt-get install -y -qq xvfb >/dev/null)
cp "$R"/_dev/pd/main.js "$R"/_dev/pd/preload.js $P/ && cp "$R"/_dev/tests/*.js $P/
cd $P && rm -rf app && cp -r /tmp/pacman-web app && echo '{"v":1}' > app/version.json
OK=1; for t in test-salud test-todo test-pro test-pro2 test-ip test-sal test-uf test-nav test-iac test-envtal test-evfoto test-dcalc test-perillas test-ajuste test-plan test-conexion test-detalles test-boletin test-final test-avance test-asesor test-servicios test-orto test-fotos test-hojas test-envios; do
  o=$(timeout 250 xvfb-run -a node $t.js 2>&1 | grep -E "ERRS|FALLO|paginas|general" | tr '\n' ' ')
  echo "$t: $o"; echo "$o" | grep -qE "FALLO|ERRS \[[^]]" && OK=0
done
[ $OK = 1 ] && echo "TODAS LAS PRUEBAS OK" || { echo "HAY PRUEBAS CON ERRORES"; exit 1; }
