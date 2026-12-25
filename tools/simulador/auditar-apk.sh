#!/usr/bin/env bash
# Auditoria das bibliotecas nativas dos APKs (CI do simulador Vulkan e uso local).
# Uso: ANDROID_HOME=... tools/simulador/auditar-apk.sh <app.apk> [...]
set -euo pipefail

NDK="${ANDROID_HOME:?defina ANDROID_HOME}/ndk/28.2.13676358/toolchains/llvm/prebuilt/linux-x86_64/bin"
ZIPALIGN="$ANDROID_HOME/build-tools/36.0.0/zipalign"
falhas=0
falhar() { echo "FALHA: $*"; falhas=$((falhas + 1)); }

for apk in "$@"; do
  echo "== $apk"
  tmp="$(mktemp -d)"
  unzip -q "$apk" 'lib/*' -d "$tmp"
  lista="$(unzip -Z1 "$apk")"

  # Todas as bibliotecas de 64 bits alinhadas a 16 KB.
  for so in "$tmp"/lib/arm64-v8a/*.so "$tmp"/lib/x86_64/*.so; do
    [ -f "$so" ] || continue
    menor=$("$NDK/llvm-readelf" -lW "$so" | awk '$1 == "LOAD" { print $NF }' | sort -u | head -1)
    [ -n "$menor" ] && [ $((menor)) -ge $((0x4000)) ] || falhar "${so#"$tmp"/} com LOAD alinhado a ${menor:-?}"
  done
  "$ZIPALIGN" -c -P 16 4 "$apk" || falhar "zipalign de 16 KB"

  # Motor Vulkan: só arm64-v8a, sem ligação direta com a libvulkan, com os shaders.
  motor="$tmp/lib/arm64-v8a/librefrigeracao_sim.so"
  if [ -f "$motor" ]; then
    if "$NDK/llvm-readelf" -dW "$motor" | grep NEEDED | grep -q 'libvulkan'; then
      falhar "o motor liga diretamente com a libvulkan"
    fi
    # A simulação de falhas da GPU existe só no APK de depuração.
    simula=$("$NDK/llvm-readelf" --dyn-syms -W "$motor" | grep -c 'SimulateDeviceLost' || true)
    case "$(basename "$apk")" in
      *-debug.apk) [ "$simula" -gt 0 ] || falhar "depuração sem a simulação de perda da GPU" ;;
      *) [ "$simula" -eq 0 ] || falhar "simulação de perda da GPU fora do APK de depuração" ;;
    esac
  else
    falhar "sem lib/arm64-v8a/librefrigeracao_sim.so"
  fi
  for abi in armeabi-v7a x86 x86_64; do
    [ ! -f "$tmp/lib/$abi/librefrigeracao_sim.so" ] || falhar "motor empacotado para $abi"
  done
  for spv in assets/shaders/tube.vert.spv assets/shaders/tube.frag.spv; do
    grep -qx "$spv" <<<"$lista" || falhar "sem $spv"
  done

  # As outras bibliotecas continuam em todas as ABIs, senão aparelhos 32-bit não instalam o app.
  for so in "$tmp"/lib/arm64-v8a/*.so; do
    nome="$(basename "$so")"
    case "$nome" in librefrigeracao_sim.so | libc++_shared.so) continue ;; esac
    [ -f "$tmp/lib/armeabi-v7a/$nome" ] || falhar "$nome sem versão armeabi-v7a"
  done

  rm -rf "$tmp"
done

if [ "$falhas" -ne 0 ]; then
  echo "$falhas falha(s)"
  exit 1
fi
echo "auditoria aprovada"
