#include "render2d/scene_renderer.hpp"

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstring>

#include "render2d/imagem.hpp"
#include "render2d/mecanismo.hpp"

#include "fonte_sdf_atlas.hpp"  // gerado pelo CMake a partir de native/assets/fonte_sdf.r8

namespace refsim::render2d {
namespace {

struct Push {
    float preRot[4];
    float view[4];
    float camera[4];
    float halo[4];
    float hunt[4];
    float extra[4];
    float press[4];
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

void SceneRenderer::animate(std::uint32_t slot, std::span<const Shape> shapes, float mechanismTime) {
    mechanismTime_ = mechanismTime;
    setDynamic(slot, shapes.data(), scene_.mechanism ? static_cast<std::uint32_t>(shapes.size()) : 0U,
               scene_.mechanism ? scene_.mechanism->before : 0U);
}

bool SceneRenderer::createResources() {
    if (!createTexture({VK_IMAGE_TYPE_2D, VK_IMAGE_VIEW_TYPE_2D, VK_FORMAT_R8_UNORM, fonte::kLargura, fonte::kAltura,
                        kFonteSdfAtlas, VK_SAMPLER_ADDRESS_MODE_CLAMP_TO_EDGE})) {
        return false;
    }
    if (!createPictures()) return false;
    if (!createTable(scene_.table.data(), scene_.table.size() * sizeof(float), kTableCapacity)) return false;
    if (!createInstances({scene_.shapes.data(), sizeof(Shape), static_cast<std::uint32_t>(scene_.shapes.size()),
                            {{0, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, geom)},
                             {1, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, kind)},
                             {2, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, color)},
                             {3, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, color2)},
                             {4, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, tau0)},
                             {5, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, p)},
                             {6, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, movement)},
                             {7, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Shape, material)}}})) {
        return false;
    }
    // So a cena com imagens pode trocar para uma com o compressor animado sem recriar o desenho.
    return !scene_.atlas || layered(scene_) || createDynamic(Mechanism::kMaxShapes);
}

/** O atlas e, ao lado, o mapa de identificacao (vista em camadas) ou os recortes do compressor (circuito em escala);
 *  depois, as tres do filtro secador e do visor e as duas da valvula de expansao e as duas dos vasos. Sem alguma, um pixel vazio: o shader sempre declara todas. */
bool SceneRenderer::createPictures() {
    static constexpr std::uint8_t kNothing[4] = {};
    Texture colors{VK_IMAGE_TYPE_2D,       VK_IMAGE_VIEW_TYPE_2D, VK_FORMAT_R8G8B8A8_UNORM, 1, 1, kNothing,
                   VK_SAMPLER_ADDRESS_MODE_CLAMP_TO_EDGE};
    Texture lineColors = colors, lineData = colors, lineField = colors, valveColors = colors, valveField = colors, vesselColors = colors, vesselField = colors,
            switches = colors;
    Texture ids = colors;
    ids.format = VK_FORMAT_R8_UNORM;
    ids.pixels = std::span<const std::uint8_t>(kNothing, 1);
    if (const Atlas* atlas = scene_.atlas.get()) {
        const std::uint32_t limit = context().properties().limits.maxImageDimension2D;
        if (!atlas->consistent() || atlas->width > limit || atlas->height > limit) return false;
        colors.width = atlas->width;
        colors.height = atlas->height;
        colors.pixels = atlas->rgba;
        colors.mips = !layered(scene_);  // os recortes da vista em camadas so tem 1 pixel de folga
        if (layered(scene_)) {
            ids.width = atlas->width;
            ids.height = atlas->height;
            ids.pixels = atlas->ids;
        } else if (!atlas->masks.empty()) {
            if (atlas->maskWidth > limit || atlas->maskHeight > limit) return false;
            ids = {VK_IMAGE_TYPE_2D,  VK_IMAGE_VIEW_TYPE_2D, VK_FORMAT_R8G8B8A8_UNORM, atlas->maskWidth, atlas->maskHeight,
                   atlas->masks, VK_SAMPLER_ADDRESS_MODE_CLAMP_TO_EDGE};
        }
        const auto fill = [](Texture& t, std::uint32_t w, std::uint32_t h, std::span<const std::uint8_t> pixels) {
            t.width = w;
            t.height = h;
            t.pixels = pixels;
        };
        if (const LiquidLinePictures* line = atlas->liquidLine ? &*atlas->liquidLine : nullptr) {
            const std::uint32_t fieldWidth = line->fieldSide(0), fieldHeight = line->fieldSide(1);
            if (std::max({line->width, line->height, line->dataWidth, line->dataHeight, fieldWidth, fieldHeight}) > limit) return false;
            fill(lineColors, line->width, line->height, line->rgba);
            fill(lineData, line->dataWidth, line->dataHeight, line->data);
            fill(lineField, fieldWidth, fieldHeight, std::span(line->field).subspan(8));
            lineColors.mips = lineData.mips = true;
            lineField.format = VK_FORMAT_R16G16B16A16_SFLOAT;
        }
        const auto cut = [&](const std::optional<ValvePictures>& p, Texture& pieces, Texture& field) {
            if (!p) return true;
            if (std::max({p->width, p->height, p->fieldWidth, p->fieldHeight}) > limit) return false;
            fill(pieces, p->width, p->height, p->rgba);
            fill(field, p->fieldWidth, p->fieldHeight, p->field);
            pieces.mips = true;
            return true;
        };
        if (!cut(atlas->valve, valveColors, valveField) || !cut(atlas->vessels, vesselColors, vesselField)) return false;
        if (const ColorPicture* p = atlas->pressureSwitches ? &*atlas->pressureSwitches : nullptr) {
            if (std::max(p->width, p->height) > limit) return false;
            fill(switches, p->width, p->height, p->rgba);
            switches.mips = true;
        }
    }
    return createPicture(0, colors) && createPicture(1, ids) && createPicture(2, lineColors) && createPicture(3, lineData) &&
           createPicture(4, lineField) && createPicture(5, valveColors) && createPicture(6, valveField) &&
           createPicture(7, vesselColors) && createPicture(8, vesselField) && createPicture(9, switches);
}

VkClearColorValue SceneRenderer::clearColor() const {
    return {{scene_.background[0], scene_.background[1], scene_.background[2], 1.0F}};
}

std::uint32_t SceneRenderer::pushSize() const { return sizeof(Push); }

/** As familias de scene.frag, na mesma ordem. */
std::uint32_t SceneRenderer::programOf(const void* instance) const {
    enum : std::uint32_t { kBasic, kCompressor, kRefrigerant, kLiquidLine, kValve, kVessel, kSolenoid, kPressureSwitch };
    const Shape& shape = *static_cast<const Shape*>(instance);
    const int kind = static_cast<int>(shape.kind), marks = static_cast<int>(shape.flags);
    if (kind > 5) return kCompressor;
    if (kind == 2) return kBasic;
    if (kind != 5) return (marks & 32768) != 0 ? kRefrigerant : kBasic;
    if ((marks & 1024) != 0) return kBasic;
    if ((marks & 524288) != 0) return kLiquidLine;
    if ((marks & 2097152) != 0) return kValve;
    if ((marks & (8388608 | 16777216)) != 0) return kVessel;
    if ((marks & 33554432) != 0) return kSolenoid;
    return (marks & 67108864) != 0 ? kPressureSwitch : kBasic;
}

std::uint32_t SceneRenderer::pushConstants(const Frame& frame, void* out) const {
    const Push push{{frame.preRotation[0], frame.preRotation[1], frame.preRotation[2], frame.preRotation[3]},
                    {frame.logicalWidth, frame.logicalHeight, frame.scale, frame.timeSeconds},
                    {frame.center.x, frame.center.y, scene_.pulsePeriod, frame.zoom},
                    {scene_.halo[0], scene_.halo[1], scene_.halo[2], scene_.halo[3]},
                    {scene_.huntEnd, scene_.huntAmplitude, scene_.huntAmplitude != 0.0F ? scene_.huntPeriod : 1.0F, mechanismTime_},
                    {flow_.tubes, flow_.heat, flow_.markX, flow_.markY},
                    {pressure_.bar, std::round(pressure_.cutOut * 10.0F) * 100.0F + std::round(pressure_.differential * 10.0F),
                     std::round(pressure_.main * 1000.0F) * 1001.0F + std::round(pressure_.compact * 1000.0F), pressure_.fanLead}};
    std::memcpy(out, &push, sizeof(push));
    return sizeof(push);
}

}  // namespace refsim::render2d
