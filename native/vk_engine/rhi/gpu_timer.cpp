#include "rhi/gpu_timer.hpp"

#include <cstdint>

namespace refsim::rhi {

bool GpuTimer::init(Context& context) {
    destroy();
    if (context.timestampBits() == 0 || context.properties().limits.timestampPeriod <= 0.0F) return false;
    VkQueryPoolCreateInfo info{VK_STRUCTURE_TYPE_QUERY_POOL_CREATE_INFO};
    info.queryType = VK_QUERY_TYPE_TIMESTAMP;
    info.queryCount = static_cast<std::uint32_t>(kSlots * 2);
    if (vkCreateQueryPool(context.device(), &info, nullptr, &pool_) != VK_SUCCESS) return false;
    context_ = &context;
    return true;
}

void GpuTimer::destroy() {
    if (pool_ != VK_NULL_HANDLE) vkDestroyQueryPool(context_->device(), pool_, nullptr);
    pool_ = VK_NULL_HANDLE;
    pending_ = {};
}

void GpuTimer::begin(VkCommandBuffer cmd, std::size_t slot) {
    const auto first = static_cast<std::uint32_t>(slot * 2);
    vkCmdResetQueryPool(cmd, pool_, first, 2);
    // BOTTOM_OF_PIPE: so marca quando a imagem da tela ja chegou e o quadro anterior acabou.
    // Com TOP_OF_PIPE, a espera pela tela entraria na conta como se fosse trabalho da GPU.
    vkCmdWriteTimestamp(cmd, VK_PIPELINE_STAGE_BOTTOM_OF_PIPE_BIT, pool_, first);
}

void GpuTimer::end(VkCommandBuffer cmd, std::size_t slot) {
    vkCmdWriteTimestamp(cmd, VK_PIPELINE_STAGE_BOTTOM_OF_PIPE_BIT, pool_, static_cast<std::uint32_t>(slot * 2 + 1));
    pending_[slot] = true;
}

bool GpuTimer::read(std::size_t slot, float& milliseconds) {
    if (!pending_[slot]) return false;
    pending_[slot] = false;
    std::array<std::uint64_t, 2> ticks{};
    if (context_->note(vkGetQueryPoolResults(context_->device(), pool_, static_cast<std::uint32_t>(slot * 2), 2,
                                             sizeof(ticks), ticks.data(), sizeof(std::uint64_t),
                                             VK_QUERY_RESULT_64_BIT)) != VK_SUCCESS) {
        return false;  // VK_NOT_READY: descarta a amostra em vez de esperar
    }
    const std::uint32_t bits = context_->timestampBits();
    const std::uint64_t mask = bits >= 64 ? UINT64_MAX : (std::uint64_t{1} << bits) - 1;
    const std::uint64_t elapsed = (ticks[1] - ticks[0]) & mask;  // vale tambem se o contador deu a volta
    if (elapsed > (mask >> 1)) return false;  // fim antes do inicio (relogio instavel): descarta
    milliseconds = static_cast<float>(static_cast<double>(elapsed) *
                                      static_cast<double>(context_->properties().limits.timestampPeriod) * 1e-6);
    return true;
}

}  // namespace refsim::rhi
