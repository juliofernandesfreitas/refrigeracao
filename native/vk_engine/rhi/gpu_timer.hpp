#pragma once

// Tempo de GPU de um quadro. So existe com o diagnostico ligado: desligado, nenhum VkQueryPool e criado.
#include <volk.h>

#include <array>
#include <cstddef>

#include "rhi/context.hpp"

namespace refsim::rhi {

class GpuTimer {
public:
    static constexpr std::size_t kSlots = 2;  // um por quadro em voo

    GpuTimer() = default;
    ~GpuTimer() { destroy(); }
    GpuTimer(const GpuTimer&) = delete;
    GpuTimer& operator=(const GpuTimer&) = delete;

    /** `false` quando a fila nao tem relogio: a medida e omitida, nunca zero. */
    bool init(Context& context);
    void destroy();

    /** Chamar fora do render pass, antes e depois dele. */
    void begin(VkCommandBuffer cmd, std::size_t slot);
    void end(VkCommandBuffer cmd, std::size_t slot);

    /** Le sem esperar. Chamar depois da cerca do quadro; `false` se nao ha medida deste slot. */
    bool read(std::size_t slot, float& milliseconds);

private:
    Context* context_ = nullptr;
    VkQueryPool pool_ = VK_NULL_HANDLE;
    std::array<bool, kSlots> pending_{};
};

}  // namespace refsim::rhi
