#pragma once

// Arquivo de uma vista em camadas (RSI1), gerado por modelagem/render/vista.py. O manifesto descreve camadas,
// pecas e movimentos; o atlas (cor) e o mapa de identificacao sao imagens a parte, ja decodificadas por quem
// chama. Numeros little-endian, textos precedidos do tamanho e completados ate multiplo de 4:
//   "RSI1", versao; largura, altura, fundo rgba, rad/s; atlas largura, altura, n camadas, n pecas, n movimentos;
//   camada: recorte x y w h; centro x y, meia largura, meia altura, opacidade, pivo x y; movimento, papel;
//   peca: tamanho, texto;  movimento: kSamples x kChannels numeros.
#include <cmath>
#include <cstring>
#include <memory>
#include <span>
#include <string>

#include "render2d/imagem.hpp"

namespace refsim::render2d {

inline constexpr std::uint32_t kViewVersion = 1;
inline constexpr std::uint32_t kMaxAtlasSide = 8192;
inline constexpr std::uint32_t kMaxLayers = 64;
/** O identificador de cada pixel tem um byte. */
inline constexpr std::uint32_t kMaxViewParts = 255;

/** Papel da camada (o que a interface pode apagar ou esconder): 0 base, 1 carcaca, 2 escoamento. */
inline std::uint32_t layerRole(const Shape& s) { return static_cast<std::uint32_t>(s.reserved); }

/** A vista com as camadas do papel nesta opacidade; o atlas e o mesmo, entao update() basta para redesenhar. */
inline Scene withLayerOpacity(const Scene& scene, std::uint32_t role, float opacity) {
    Scene shown = scene;
    for (Shape& s : shown.shapes) {
        if (s.kind == kShapeImage && layerRole(s) == role) s.color[3] = std::fmin(std::fmax(opacity, 0.0F), 1.0F);
    }
    return shown;
}

/** `rgba` com a cor ja multiplicada pelo alfa. `false` deixa `scene` vazia e explica em `error`. */
inline bool decodeView(std::span<const std::uint8_t> manifest, std::span<const std::uint8_t> rgba,
                       std::span<const std::uint8_t> ids, Scene& scene, std::string& error) {
    scene = Scene{};
    error.clear();
    std::size_t offset = 0;
    bool finite = true;
    auto fail = [&](const char* reason) {
        scene = Scene{};
        error = reason;
        return false;
    };
    auto read = [&](void* target, std::size_t size) {
        if (size > manifest.size() - offset) return false;
        std::memcpy(target, manifest.data() + offset, size);
        offset += size;
        return true;
    };
    auto word = [&](std::uint32_t& target) { return read(&target, sizeof(target)); };
    auto floats = [&](float* target, std::size_t count) {
        if (!read(target, count * sizeof(float))) return false;
        for (std::size_t i = 0; i < count; ++i) finite = finite && std::isfinite(target[i]);
        return true;
    };

    char magic[4] = {};
    std::uint32_t version = 0;
    if (!read(magic, 4) || std::memcmp(magic, "RSI1", 4) != 0 || !word(version) || version != kViewVersion) {
        return fail("vista_de_outro_formato");
    }
    float head[7] = {};
    std::uint32_t atlasWidth = 0, atlasHeight = 0, layers = 0, parts = 0, movements = 0;
    if (!floats(head, 7) || !word(atlasWidth) || !word(atlasHeight) || !word(layers) || !word(parts) || !word(movements)) {
        return fail("vista_truncada");
    }
    scene.width = head[0];
    scene.height = head[1];
    std::memcpy(scene.background, head + 2, sizeof(scene.background));
    const float speed = head[6];
    if (!finite || !(scene.width > 0.0F) || !(scene.height > 0.0F) || scene.width > 100.0F || scene.height > 100.0F) {
        return fail("vista_com_medidas_invalidas");
    }
    if (atlasWidth == 0 || atlasHeight == 0 || atlasWidth > kMaxAtlasSide || atlasHeight > kMaxAtlasSide ||
        layers > kMaxLayers || parts > kMaxViewParts || movements > kMaxMovements) {
        return fail("vista_grande_demais");
    }
    const std::size_t pixels = static_cast<std::size_t>(atlasWidth) * atlasHeight;
    if (rgba.size() != pixels * 4 || ids.size() != pixels) return fail("vista_com_imagem_de_outro_tamanho");

    Atlas sizes;  // so as medidas, para montar as formas antes de copiar os pixels
    sizes.width = atlasWidth;
    sizes.height = atlasHeight;
    for (std::uint32_t i = 0; i < layers; ++i) {
        Region r;
        float place[7] = {};
        std::uint32_t movement = 0, role = 0;
        if (!word(r.x) || !word(r.y) || !word(r.w) || !word(r.h) || !floats(place, 7) || !word(movement) || !word(role)) {
            return fail("vista_truncada");
        }
        if (r.w == 0 || r.h == 0 || r.x >= atlasWidth || r.w > atlasWidth - r.x || r.y >= atlasHeight ||
            r.h > atlasHeight - r.y || movement > movements || role > 255) {
            return fail("vista_com_camada_invalida");
        }
        Shape s = imageShape(sizes, r, place[0], place[1], place[2], place[3]);
        s.color[3] = place[4];
        s.pivotX = place[5];
        s.pivotY = place[6];
        s.movement = static_cast<float>(movement);
        s.tau0 = speed;
        s.reserved = static_cast<float>(role);
        scene.shapes.push_back(s);
    }
    scene.parts.resize(parts);
    for (std::string& part : scene.parts) {
        std::uint32_t length = 0;
        if (!word(length)) return fail("vista_truncada");
        const std::size_t padded = (static_cast<std::size_t>(length) + 3U) & ~std::size_t{3};
        if (length == 0 || length > kMaxLabelBytes || padded > manifest.size() - offset) return fail("vista_com_peca_invalida");
        part.assign(reinterpret_cast<const char*>(manifest.data() + offset), length);
        offset += padded;
    }
    scene.table.resize(static_cast<std::size_t>(movements) * kSamples * kChannels);
    if (!floats(scene.table.data(), scene.table.size())) return fail("vista_truncada");
    scene.levels.assign(movements, 1);  // representacao cinematica
    if (!finite) return fail("vista_com_medidas_invalidas");
    if (offset != manifest.size()) return fail("vista_com_sobra");

    auto atlas = std::make_shared<Atlas>(std::move(sizes));
    atlas->rgba.assign(rgba.begin(), rgba.end());
    atlas->ids.assign(ids.begin(), ids.end());
    scene.atlas = std::move(atlas);
    return true;
}

}  // namespace refsim::render2d
