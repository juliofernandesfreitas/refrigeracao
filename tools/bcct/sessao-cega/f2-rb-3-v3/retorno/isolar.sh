#!/bin/bash
# Executa um programa Node sem projeto, rede nem credenciais. Uso: isolar.sh PASTA_DE_ENTRADA PROGRAMA PASTA_DE_SAIDA
# Entrada em leitura; saída vazia; outro usuário, sem privilégios; raiz nova, só com o sistema; sem variáveis; com limites.
# Precisa de Linux e root (unshare, pivot_root, setpriv). É para a integradora, e não para o computador do Júlio.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo 'isolar.sh precisa de root' >&2; exit 90; }
ENTRADA=$(realpath "$1"); PROGRAMA=$(realpath "$2"); SAIDA=$(realpath "$3")
[ -z "$(ls -A "$SAIDA")" ] || { echo 'a pasta de saída precisa estar vazia' >&2; exit 91; }
if find "$ENTRADA" "$PROGRAMA" \( -type l -o \( -type f -links +1 \) \) | grep -q .; then echo 'atalho ou vínculo na entrada' >&2; exit 92; fi
NODE=$(dirname "$(dirname "$(realpath "$(command -v node)")")")
chown 65534:65534 "$SAIDA"
export ENTRADA PROGRAMA SAIDA NODE
exec env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin ENTRADA="$ENTRADA" PROGRAMA="$PROGRAMA" SAIDA="$SAIDA" NODE="$NODE" \
  timeout --signal=KILL 120 unshare --mount --pid --net --ipc --uts --fork --kill-child --propagation private bash -c '
  set -euo pipefail
  R=$(mktemp -d); mount -t tmpfs -o size=16m,mode=755 tmpfs "$R"
  ro() { mount --bind "$1" "$2"; mount -o remount,ro,bind,nosuid,nodev "$2"; }
  for d in usr bin sbin lib lib64; do [ -e /$d ] || continue; if [ -L /$d ]; then ln -s "$(readlink /$d)" "$R/$d"; else mkdir "$R/$d"; ro /$d "$R/$d"; fi; done
  mkdir -p "$R/node" "$R/proc" "$R/dev" "$R/t/dados" "$R/t/saida"
  ro "$NODE" "$R/node"
  mount -t proc -o nosuid,nodev,noexec proc "$R/proc"
  for n in null zero urandom; do touch "$R/dev/$n"; mount --bind /dev/$n "$R/dev/$n"; done
  ro "$ENTRADA/dados" "$R/t/dados"
  mount --bind "$SAIDA" "$R/t/saida"; mount -o remount,bind,nosuid,nodev,noexec "$R/t/saida"
  touch "$R/t/programa.mjs"; ro "$PROGRAMA" "$R/t/programa.mjs"
  # O criterio e lido de saida/, como o programa espera, mas fica em leitura.
  touch "$SAIDA/criterio.json"; ro "$ENTRADA/saida/criterio.json" "$R/t/saida/criterio.json"
  cd "$R"; mkdir velha; pivot_root . velha; cd /t; umount -l /velha; rmdir /velha
  mount -o remount,ro /
  ulimit -t 60; ulimit -f 65536; ulimit -n 64; ulimit -c 0; ulimit -u 256
  exec env -i setpriv --reuid=65534 --regid=65534 --clear-groups --no-new-privs --bounding-set=-all --inh-caps=-all \
    /node/bin/node --permission --allow-fs-read=/t --allow-fs-write=/t/saida/tabela-v2.json --max-old-space-size=512 --disallow-code-generation-from-strings programa.mjs
'
