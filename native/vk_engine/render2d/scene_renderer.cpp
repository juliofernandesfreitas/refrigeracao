#include "render2d/scene_renderer.hpp"

#include <cstddef>
#include <cstring>

#include "render2d/imagem.hpp"

#include "fonte_sdf_atlas.hpp"  // gerado pelo CMake a partir de native/assets/fonte_sdf.r8

namespace refsim::render2d {
namespace {

struct Push {
    float preRot[4];
    float view[4];
    float camera[4];
    float halo[4];
    float hunt[4];
};
static_assert(sizeof(Push) <= Renderer::kMaxPushBytes);
static_assert(sizeof(kFonteSdfAtlas) == static_cast<std::size_t>(fonte::kLargura) * fonte::kAltura);

/** Tamanho do maior conjunto de movimentos: o buffer nasce com ele e nunca precisa ser trocado. */
constexpr std::size_t kTableCapacity = std::size_t{kMaxMovements} * kSamples * kChannels * sizeof(float);

/** Depois das formas, o texto de cada rotulo: primeiro o halo inteiro, depois as letras. */
Scene withLetters(Scene scene) {
    std::vector<Shape> letters;
    for (const Label& label : scene.labels) {
        letters.clear();
        layoutLabel(label, letters);
        scene.shapes.insert(scene.shapes.end(), letters.begin(), letters.end());
    }
    return scene;
}

}  // namespace

SceneRenderer::SceneRenderer(const Scene& scene) : scene_(withLetters(scene)) {}

bool SceneRenderer::update(const Scene& scene) {
    if (scene.atlas != scene_.atlas) return false;  // a textura e de outro desenho: recriar o renderizador
    Scene next = withLetters(scene);
    if (!replaceInstances(next.shapes.data(), static_cast<std::uint32_t>(next.shapes.size()))) return false;
    if (!writeTable(next.table.data(), next.table.size() * sizeof(float))) return false;
    scene_ = std::move(next);  // fundo, halo, pulsos e hunting vao nas constantes de cada quadro
    return true;
}

bool SceneRenderer::createResources() {
    if (!createTexture({VK_IMAGE_TYPE_2D, VK_IMAGE_VIEW_TYPE_2D, VK_FORMAT_R8_UNORM, fonte::kLargura, fonte::kAltura,
                        kFonteSdfAtlas, VK_SAMPLER_ADDRESS_MODE_CLAMP_TO_EDGE})) {
        return false;
    }
    if (!createPictures()) return false;
    if (!createTable(scene_.table.data(), scene_.table.size() * sizeof(float), kTableCapacity)) return false;
    return createInstances({scene_.shapes.data(), sizeof(Shape), static_cast<std::uint32_t>(scene_.shapes.size()),
                            {{0, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, geom)},
                             {1, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, kind)},
                             {2, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, color)},
                             {3, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, color2)},
                             {4, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, tau0)},
                             {5, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, p)},
                             {6, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, movement)},
                             {7, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, material)}}});
}

/** O atlas e o mapa de identificacao; sem vista em camadas, um pixel vazio (o shader sempre declara os dois). */
bool SceneRenderer::createPictures() {
    static constexpr std::uint8_t kNothing[4] = {};
    Texture colors{VK_IMAGE_TYPE_2D,       VK_IMAGE_VIEW_TYPE_2D, VK_FORMAT_R8G8B8A8_UNORM, 1, 1, kNothing,
                   VK_SAMPLER_ADDRESS_MODE_CLAMP_TO_EDGE};
    Texture ids = colors;
    ids.format = VK_FORMAT_R8_UNORM;
    ids.pixels = std::span<const std::uint8_t>(kNothing, 1);
    if (const Atlas* atlas = scene_.atlas.get()) {
        const std::uint32_t limit = context().properties().limits.maxImageDimension2D;
        if (!atlas->consistent() || atlas->width > limit || atlas->height > limit) return false;
        colors.width = ids.width = atlas->width;
        colors.height = ids.height = atlas->height;
        colors.pixels = atlas->rgba;
        ids.pixels = atlas->ids;
    }
    return createPicture(0, colors) && createPicture(1, ids);
}

VkClearColorValue SceneRenderer::clearColor() const {
    return {{scene_.background[0], scene_.background[1], scene_.background[2], 1.0F}};
}

std::uint32_t SceneRenderer::pushSize() const { return sizeof(Push); }

std::uint32_t SceneRenderer::pushConstants(const Frame& frame, void* out) const {
    const Push push{{frame.preRotation[0], frame.preRotation[1], frame.preRotation[2], frame.preRotation[3]},
                    {frame.logicalWidth, frame.logicalHeight, frame.scale, frame.timeSeconds},
                    {frame.center.x, frame.center.y, scene_.pulsePeriod, 0.0F},
                    {scene_.halo[0], scene_.halo[1], scene_.halo[2], scene_.halo[3]},
                    {scene_.huntEnd, scene_.huntAmplitude, scene_.huntAmplitude != 0.0F ? scene_.huntPeriod : 1.0F, 0.0F}};
    std::memcpy(out, &push, sizeof(push));
    return sizeof(push);
}

}  // namespace refsim::render2d
