#pragma once

#include <cstdint>

namespace refsim {

/**
 * Versao do contrato binario/JSON entre o pacote web (TypeScript/OTA) e a biblioteca nativa C++20.
 * Qualquer divergencia entre o JS e o APK aciona fallback imediato para o Canvas 2D (ADR-005 / ADR-006).
 */
inline constexpr std::uint32_t kAbiVersion = 1U;

/** Identificador da etapa nativa compilada neste binario. */
inline constexpr const char* kNativeStage = "V0.1-parte3-recuperacao";

}  // namespace refsim
