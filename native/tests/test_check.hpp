#pragma once

// Verificacoes minimas para os testes nativos: continuam apos a falha e valem tambem em build Release.
#include <cmath>
#include <iostream>

namespace test {
inline int failures = 0;
inline int checks = 0;

inline void report(bool ok, const char* expr, const char* file, int line) {
    ++checks;
    if (!ok) {
        ++failures;
        std::cerr << file << ':' << line << ": FALHOU: " << expr << '\n';
    }
}

inline int summary(const char* name) {
    std::cout << name << ": " << (checks - failures) << '/' << checks << " verificacoes aprovadas\n";
    return failures == 0 ? 0 : 1;
}
}  // namespace test

#define CHECK(expr) ::test::report(static_cast<bool>(expr), #expr, __FILE__, __LINE__)
#define CHECK_NEAR(a, b, eps) \
    ::test::report(std::fabs(static_cast<double>(a) - static_cast<double>(b)) <= (eps), #a " ~= " #b, __FILE__, __LINE__)
