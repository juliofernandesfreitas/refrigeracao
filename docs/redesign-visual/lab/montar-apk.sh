#!/usr/bin/env bash
# Monta o APK do Refrigeração Lab. Não usa a CI, não publica nada e não toca no android/ do aplicativo oficial.
#   LAB_CHAVE_DIR=/pasta/fora/do/repositorio  docs/redesign-visual/lab/montar-apk.sh [versão] [código]
# Na primeira vez cria uma chave descartável nessa pasta. A senha é sorteada e nunca aparece na tela.
set -euo pipefail
LAB=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$LAB/../../.." && pwd)
DIR=${LAB_CHAVE_DIR:?informe LAB_CHAVE_DIR, uma pasta fora do repositório}; mkdir -p "$DIR"; DIR=$(cd "$DIR" && pwd)
case "$DIR/" in "$REPO"/*) echo "A pasta da chave não pode ficar dentro do repositório." >&2; exit 1;; esac
chmod 700 "$DIR"; umask 077
export LAB_CHAVE_ARQUIVO=$DIR/lab.keystore LAB_CHAVE_SENHA_ARQUIVO=$DIR/lab.senha LAB_SAIDA=$DIR/montagem LAB_ASSETS=$DIR/assets
export LAB_VERSAO_NOME=${1:-0.1} LAB_VERSAO_CODIGO=${2:-1} LAB_COMMIT=$(git -C "$REPO" rev-parse --short HEAD)
if [ ! -f "$LAB_CHAVE_ARQUIVO" ]; then
  head -c 32 /dev/urandom | base64 | tr -d '/+=\n' > "$LAB_CHAVE_SENHA_ARQUIVO"
  keytool -genkeypair -keystore "$LAB_CHAVE_ARQUIVO" -storetype PKCS12 -alias lab -keyalg RSA -keysize 3072 -validity 3650 -dname "CN=Refrigeracao Lab" -storepass:file "$LAB_CHAVE_SENHA_ARQUIVO" >/dev/null 2>&1
fi
node "$LAB/montar-web.mjs" "$LAB_ASSETS"
: "${ANDROID_HOME:?Android SDK não encontrado}"
gradle -p "$LAB/android" --no-daemon --console=plain --project-cache-dir "$DIR/cache" testReleaseUnitTest lintRelease assembleRelease
APK=$LAB_SAIDA/app/outputs/apk/release/app-release.apk; FT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
# Conferências que reprovam a montagem.
MAN=$("$FT/aapt2" dump badging "$APK"); XML=$("$FT/aapt2" dump xmltree --file AndroidManifest.xml "$APK")
grep -q "package: name='app.refrigeracao.lab'" <<<"$MAN" || { echo "Pacote errado" >&2; exit 1; }
PERM=$(grep -o "uses-permission: name='[^']*'" <<<"$MAN" | grep -vE "DYNAMIC_RECEIVER_NOT_EXPORTED|'android.permission.(INTERNET|ACCESS_NETWORK_STATE)'" || true); [ -z "$PERM" ] || { echo "Permissão inesperada: $PERM" >&2; exit 1; }
! grep -q "refrigeracao.campo\|visita.app.local" <<<"$XML" || { echo "Referência ao aplicativo oficial" >&2; exit 1; }
! grep -q "application-debuggable" <<<"$MAN" || { echo "APK em modo de depuração" >&2; exit 1; }
CERT=$("$FT/apksigner" verify --print-certs "$APK" 2>/dev/null | grep -m1 -o "SHA-256 digest: .*" | cut -d' ' -f3)
OFICIAL=$(keytool -list -v -keystore "$REPO/android/app/chave-app.keystore" -storepass "$(sed -n 's/^ *ANDROID_CHAVE_SENHA: *//p' "$REPO/.github/workflows/apk.yml" | head -1)" 2>/dev/null | sed -n 's/.*SHA256: //p' | head -1 | tr -d ':' | tr A-Z a-z)
[ -n "$CERT" ] && [ -n "$OFICIAL" ] || { echo "Não consegui comparar os certificados" >&2; exit 1; }
[ "$CERT" != "$OFICIAL" ] || { echo "A assinatura é a do aplicativo oficial" >&2; exit 1; }
cp "$APK" "$DIR/Refrigeracao-Lab-$LAB_VERSAO_NOME.apk"; chmod 644 "$DIR/Refrigeracao-Lab-$LAB_VERSAO_NOME.apk"
echo "Pronto: $DIR/Refrigeracao-Lab-$LAB_VERSAO_NOME.apk"; echo "Certificado do Lab (público), SHA-256: $CERT"
