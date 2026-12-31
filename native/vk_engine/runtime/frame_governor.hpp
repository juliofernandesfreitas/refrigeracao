#pragma once

// Escolhe o ritmo da animacao: taxa cheia no uso normal, menor em repouso ou com o aparelho quente.
// Logica pura, avaliada so quando ha quadro a desenhar: nao cria temporizador nem thread.
#include <algorithm>
#include <chrono>

namespace refsim::runtime {

enum class PaceReason : int { Full = 0, Idle = 1, Thermal = 2 };

struct Pace {
    double periodSeconds = 0.0;  // 0 = sem limite: acompanha a tela
    PaceReason reason = PaceReason::Full;
};

class FrameGovernor {
public:
    using Clock = std::chrono::steady_clock;
    static constexpr std::chrono::seconds kCoolDown{10};

    explicit FrameGovernor(std::chrono::milliseconds idleAfter) : idleAfter_(idleAfter) {}

    /** Houve interacao: volta a taxa cheia (salvo limite termico). */
    void touch(Clock::time_point now) { lastTouch_ = now; }

    /** Desligada durante uma medicao, para o repouso nao falsear o resultado. */
    void setIdleReduction(bool enabled) { idleReduction_ = enabled; }

    /** `status` de PowerManager: 0 nenhum, 1 leve, 2 moderado, 3 severo ou pior. Negativo e ignorado. */
    void setThermal(int status, Clock::time_point now) {
        if (status < 0) return;
        const int level = std::min(status, 3) - 1;  // leve (0) e nenhum (-1) nao reduzem
        settle(now);
        const int next = std::max(level, 0);
        if (next >= level_) {
            level_ = next;
            cooling_ = false;
        } else if (!cooling_ || next != target_) {  // outro alvo: os 10 s recomecam
            cooling_ = true;
            coolingSince_ = now;
        }
        target_ = next;
    }

    [[nodiscard]] Pace pace(Clock::time_point now) {
        settle(now);
        if (level_ >= 2) return {1.0 / 30.0, PaceReason::Thermal};
        if (level_ == 1) return {1.0 / 60.0, PaceReason::Thermal};
        if (idleReduction_ && now - lastTouch_ >= idleAfter_) return {1.0 / 60.0, PaceReason::Idle};
        return {};
    }

private:
    /** Reduz na hora; so devolve a taxa depois de um tempo mais frio. */
    void settle(Clock::time_point now) {
        if (!cooling_ || now - coolingSince_ < kCoolDown) return;
        level_ = target_;
        cooling_ = false;
    }

    std::chrono::milliseconds idleAfter_;
    Clock::time_point lastTouch_{};
    Clock::time_point coolingSince_{};
    int level_ = 0;   // 0 livre, 1 = 60 FPS, 2 = 30 FPS
    int target_ = 0;
    bool cooling_ = false;
    bool idleReduction_ = true;
};

}  // namespace refsim::runtime
