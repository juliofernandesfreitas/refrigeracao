import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * O motor Vulkan exige NDK e CMake em versões exatas, que as imagens do GitHub não trazem (A-08).
 * Quem mudar a versão no build.gradle precisa mudar também nos workflows que montam o APK.
 */
const ler = (caminho: string) => readFileSync(caminho, 'utf8');
const gradle = ler('android/app/build.gradle');
const ndk = /ndkVersion = "([\d.]+)"/.exec(gradle)?.[1];
const cmake = /cmake \{[^}]*version = '([\d.]+)'/.exec(gradle)?.[1];

describe('NDK e CMake do motor nativo nos workflows', () => {
  it.each(['apk.yml', 'simulador.yml'])('%s instala as versões do build.gradle antes de compilar', (arquivo) => {
    expect(ndk).toBeTruthy();
    expect(cmake).toBeTruthy();
    const yml = ler(`.github/workflows/${arquivo}`);
    const instala = yml.indexOf(`--install "ndk;${ndk}" "cmake;${cmake}"`);
    expect(instala).toBeGreaterThan(-1);
    expect(instala).toBeLessThan(yml.indexOf('./gradlew'));
  });

  it('a validação usa a mesma imagem da publicação', () => {
    const imagem = (arquivo: string) => /runs-on: (\S+)/.exec(ler(`.github/workflows/${arquivo}`))?.[1];
    expect(imagem('apk.yml')).toBeTruthy();
    expect(imagem('simulador.yml')).toBe(imagem('apk.yml'));
  });

  it('apk.yml instala antes de publicar qualquer coisa', () => {
    const yml = ler('.github/workflows/apk.yml');
    const instala = yml.indexOf('--install "ndk;');
    expect(instala).toBeGreaterThan(-1);
    for (const publica of ['git push', 'gh release create']) expect(instala).toBeLessThan(yml.indexOf(publica));
  });
});
