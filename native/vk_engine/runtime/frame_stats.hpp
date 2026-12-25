#pragma once

// Janela dos ultimos intervalos entre quadros, sem alocacao.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>

namespace refsim::runtime {

class FrameStats {
public:
    static constexpr std::size_t kWindow = 240;

    void push(float frameMs) {
        samples_[next_] = frameMs;
        next_ = (next_ + 1) % kWindow;
        count_ = std::min(count_ + 1, kWindow);
    }
    void clear() { count_ = next_ = 0; }

    [[nodiscard]] float fps() const {
        if (count_ == 0) return 0.0F;
        float sum = 0.0F;
        for (std::size_t i = 0; i < count_; ++i) sum += samples_[i];
        return sum > 0.0F ? 1000.0F * static_cast<float>(count_) / sum : 0.0F;
    }

    /** 95 % dos quadros da janela levam no maximo este tempo (posto mais proximo). */
    [[nodiscard]] float p95Ms() const { return percentileMs(95.0F); }

private:
    /** `percentile` vai de 0 a 100. Privado: quem usa de fora pede o percentil pelo nome. */
    [[nodiscard]] float percentileMs(float percentile) const {
        if (count_ == 0) return 0.0F;
        std::array<float, kWindow> sorted = samples_;
        const auto rank = static_cast<std::size_t>(std::ceil(percentile / 100.0F * static_cast<float>(count_)));
        const std::size_t index = std::clamp<std::size_t>(rank, 1, count_) - 1;
        std::nth_element(sorted.begin(), sorted.begin() + index, sorted.begin() + count_);
        return sorted[index];
    }

    std::array<float, kWindow> samples_{};
    std::size_t next_ = 0;
    std::size_t count_ = 0;
};

}  // namespace refsim::runtime
