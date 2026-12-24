cmake_minimum_required(VERSION 3.22.1)

project(refrigeracao_native VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# Nao permitir -ffast-math para preservar determinismo IEEE-754 nos futuros modulos cientificos (ADR-003).
add_compile_options(-Wall -Wextra -Wpedantic -fno-fast-math)

if(NOT ANDROID)
    # Em builds de teste no host Linux, usa <vulkan/vulkan.h> do sistema; se ausente, cria shim isolado
    # apenas com os diretorios Khronos (vulkan/ e vk_video/) do NDK para nao misturar headers Bionic com glibc.
    find_path(REFSIM_SYSTEM_VULKAN_INCLUDE_DIR NAMES vulkan/vulkan.h)
    if(REFSIM_SYSTEM_VULKAN_INCLUDE_DIR)
        set(REFSIM_VULKAN_INCLUDE_DIR "${REFSIM_SYSTEM_VULKAN_INCLUDE_DIR}")
    elseif(DEFINED ENV{ANDROID_HOME})
        file(GLOB _NDK_SYSROOTS "$ENV{ANDROID_HOME}/ndk/*/toolchains/llvm/prebuilt/linux-x86_64/sysroot/usr/include")
        foreach(_CAND IN LISTS _NDK_SYSROOTS)
            if(EXISTS "${_CAND}/vulkan/vulkan.h")
                set(_SHIM_DIR "${CMAKE_CURRENT_BINARY_DIR}/vk_headers")
                file(MAKE_DIRECTORY "${_SHIM_DIR}")
                file(CREATE_LINK "${_CAND}/vulkan" "${_SHIM_DIR}/vulkan" SYMBOLIC)
                if(EXISTS "${_CAND}/vk_video")
                    file(CREATE_LINK "${_CAND}/vk_video" "${_SHIM_DIR}/vk_video" SYMBOLIC)
                endif()
                set(REFSIM_VULKAN_INCLUDE_DIR "${_SHIM_DIR}")
                break()
            endif()
        endforeach()
    endif()
    if(NOT REFSIM_VULKAN_INCLUDE_DIR)
        message(FATAL_ERROR "Cabecalho <vulkan/vulkan.h> nao encontrado no host nem no Android NDK.")
    endif()
endif()

add_library(refrigeracao_vk_caps OBJECT
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_caps/vk_capabilities.cpp"
)

target_include_directories(refrigeracao_vk_caps PUBLIC
    "${CMAKE_CURRENT_SOURCE_DIR}/include"
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_caps"
)

if(NOT ANDROID AND REFSIM_VULKAN_INCLUDE_DIR)
    target_include_directories(refrigeracao_vk_caps SYSTEM PUBLIC "${REFSIM_VULKAN_INCLUDE_DIR}")
endif()

set_target_properties(refrigeracao_vk_caps PROPERTIES POSITION_INDEPENDENT_CODE ON)

if(ANDROID)
    set(REFSIM_JNI_ENTRY
        "${CMAKE_CURRENT_SOURCE_DIR}/../android/app/src/main/cpp/jni_entry.cpp"
    )

    add_library(refrigeracao_sim SHARED
        $<TARGET_OBJECTS:refrigeracao_vk_caps>
        "${REFSIM_JNI_ENTRY}"
    )

    target_include_directories(refrigeracao_sim PRIVATE
        "${CMAKE_CURRENT_SOURCE_DIR}/include"
        "${CMAKE_CURRENT_SOURCE_DIR}/vk_caps"
    )

    # REV-01 / ADR-010: NAO linkar -lvulkan nem simbolos ADPF diretamente para preservar minSdk 24.
    # O carregamento de libvulkan.so e libandroid.so (ADPF) ocorre dinamicamente via dlopen/dlsym.
    target_link_libraries(refrigeracao_sim PRIVATE
        android
        log
        dl
    )

    # REV-03 / ADR-006: Garante alinhamento ELF de 16 KB exigido pelo Android 15/16 e Google Play.
    target_link_options(refrigeracao_sim PRIVATE
        "-Wl,-z,max-page-size=16384"
        "-Wl,-z,common-page-size=16384"
    )
else()
    enable_testing()

    add_executable(vk_capabilities_test
        $<TARGET_OBJECTS:refrigeracao_vk_caps>
        "${CMAKE_CURRENT_SOURCE_DIR}/tests/vk_capabilities_test.cpp"
    )

    target_include_directories(vk_capabilities_test PRIVATE
        "${CMAKE_CURRENT_SOURCE_DIR}/include"
        "${CMAKE_CURRENT_SOURCE_DIR}/vk_caps"
    )
    if(REFSIM_VULKAN_INCLUDE_DIR)
        target_include_directories(vk_capabilities_test SYSTEM PRIVATE "${REFSIM_VULKAN_INCLUDE_DIR}")
    endif()

    target_link_libraries(vk_capabilities_test PRIVATE ${CMAKE_DL_LIBS})

    add_test(NAME vk_capabilities_test COMMAND vk_capabilities_test)

    add_executable(vk_engine_logic_test
        "${CMAKE_CURRENT_SOURCE_DIR}/tests/vk_engine_logic_test.cpp"
    )
    target_include_directories(vk_engine_logic_test PRIVATE "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine")
    if(REFSIM_VULKAN_INCLUDE_DIR)
        target_include_directories(vk_engine_logic_test SYSTEM PRIVATE "${REFSIM_VULKAN_INCLUDE_DIR}")
    endif()
    find_package(Threads REQUIRED)
    target_link_libraries(vk_engine_logic_test PRIVATE Threads::Threads)
    add_test(NAME vk_engine_logic_test COMMAND vk_engine_logic_test)
endif()
