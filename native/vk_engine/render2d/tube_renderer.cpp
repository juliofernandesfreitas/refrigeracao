#include "render2d/tube_renderer.hpp"

#include <array>
#include <cstddef>
#include <cstring>
#include <vector>

namespace refsim::render2d {
namespace {

struct Instance {
    float geom[4];
    float param[4];
    float kind;
};

struct Push {
    float preRot[4];
    float view[4];
    float camera[4];
};

constexpr std::uint32_t kLutSize = 256;

/** Temperatura sintetica ao longo do circuito (N0, so ilustrativa): quente na descarga, fria apos a expansao. */
std::array<std::uint8_t, kLutSize * 4> buildColorMap() {
    struct Stop {
        float s, r, g, b;
    };
    constexpr Stop kStops[] = {{0.00F, 235, 56, 40},   {0.18F, 245, 120, 30}, {0.40F, 250, 200, 50},
                               {0.48F, 230, 150, 70},  {0.53F, 40, 90, 230},  {0.72F, 40, 170, 245},
                               {0.86F, 110, 200, 230}, {0.93F, 180, 90, 160}, {1.00F, 235, 56, 40}};
    std::array<std::uint8_t, kLutSize * 4> pixels{};
    for (std::uint32_t i = 0; i < kLutSize; ++i) {
        const float s = (static_cast<float>(i) + 0.5F) / static_cast<float>(kLutSize);
        std::size_t k = 0;
        while (s > kStops[k + 1].s) ++k;
        const Stop& a = kStops[k];
        const Stop& b = kStops[k + 1];
        const float t = (s - a.s) / (b.s - a.s);
        pixels[i * 4 + 0] = static_cast<std::uint8_t>(a.r + (b.r - a.r) * t);
        pixels[i * 4 + 1] = static_cast<std::uint8_t>(a.g + (b.g - a.g) * t);
        pixels[i * 4 + 2] = static_cast<std::uint8_t>(a.b + (b.b - a.b) * t);
        pixels[i * 4 + 3] = 255;
    }
    return pixels;
}

}  // namespace

bool TubeRenderer::createResources() {
    const auto pixels = buildColorMap();
    if (!createTexture({VK_IMAGE_TYPE_1D, VK_IMAGE_VIEW_TYPE_1D, VK_FORMAT_R8G8B8A8_UNORM, kLutSize, 1, pixels,
                        VK_SAMPLER_ADDRESS_MODE_REPEAT})) {
        return false;
    }
    const auto path = buildTubePath();
    std::vector<Instance> data;
    data.reserve(path.size());
    for (const TubePrimitive& p : path) {
        const bool line = p.kind == PrimitiveKind::Line;
        data.push_back({{p.x0, p.y0, line ? p.x1 : p.radius, line ? p.y1 : 0.0F},
                        {p.startAngle, p.sweep, p.s0, p.s1},
                        line ? 0.0F : 1.0F});
    }
    return createInstances({data.data(), sizeof(Instance), static_cast<std::uint32_t>(data.size()),
                            {{0, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Instance, geom)},
                             {1, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Instance, param)},
                             {2, 0, VK_FORMAT_R32_SFLOAT, offsetof(Instance, kind)}}});
}

VkClearColorValue TubeRenderer::clearColor() const { return {{0.0F, 0.0F, 0.0F, 1.0F}}; }

std::uint32_t TubeRenderer::pushSize() const { return sizeof(Push); }

std::uint32_t TubeRenderer::pushConstants(const Frame& frame, void* out) const {
    const Push push{{frame.preRotation[0], frame.preRotation[1], frame.preRotation[2], frame.preRotation[3]},
                    {frame.logicalWidth, frame.logicalHeight, frame.scale, frame.timeSeconds},
                    {frame.center.x, frame.center.y, kTubeHalfWidth, 0.0F}};
    std::memcpy(out, &push, sizeof(push));
    return sizeof(push);
}

}  // namespace refsim::render2d
