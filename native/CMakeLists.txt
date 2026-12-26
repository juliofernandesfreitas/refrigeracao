cmake_minimum_required(VERSION 3.22.1)

project(refrigeracao_native VERSION 0.1.0 LANGUAGES C CXX)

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

# Motor 2D (V0.1 parte 2): o mesmo codigo roda no aparelho e nos testes do computador, sem jni.h nem android/*.
add_subdirectory(third_party)
include(cmake/CompileShaders.cmake)

set(REFSIM_SHADER_OUTPUT_DIR "${CMAKE_CURRENT_BINARY_DIR}/shaders" CACHE PATH "Destino dos .spv")
refsim_compile_shaders(refsim_shaders "${REFSIM_SHADER_OUTPUT_DIR}"
    "${CMAKE_CURRENT_SOURCE_DIR}/shaders/tube.vert"
    "${CMAKE_CURRENT_SOURCE_DIR}/shaders/tube.frag"
    "${CMAKE_CURRENT_SOURCE_DIR}/shaders/scene.vert"
    "${CMAKE_CURRENT_SOURCE_DIR}/shaders/scene.frag"
)

# Atlas do texto embutido no motor: fonte e metricas viajam juntas.
set(REFSIM_GENERATED_DIR "${CMAKE_CURRENT_BINARY_DIR}/generated")
add_custom_command(
    OUTPUT "${REFSIM_GENERATED_DIR}/fonte_sdf_atlas.hpp"
    COMMAND ${CMAKE_COMMAND} -E make_directory "${REFSIM_GENERATED_DIR}"
    COMMAND ${CMAKE_COMMAND} "-DIN=${CMAKE_CURRENT_SOURCE_DIR}/assets/fonte_sdf.r8"
            "-DOUT=${REFSIM_GENERATED_DIR}/fonte_sdf_atlas.hpp" -DNAME=kFonteSdfAtlas
            -P "${CMAKE_CURRENT_SOURCE_DIR}/cmake/EmbedFile.cmake"
    DEPENDS "${CMAKE_CURRENT_SOURCE_DIR}/assets/fonte_sdf.r8" "${CMAKE_CURRENT_SOURCE_DIR}/cmake/EmbedFile.cmake"
    VERBATIM)

# Falhas simuladas (perda da GPU): so em depuracao e nos testes; o release nem compila esse codigo.
if(ANDROID)
    option(REFSIM_FAULT_INJECTION "Compila a simulacao de falhas" OFF)
else()
    option(REFSIM_FAULT_INJECTION "Compila a simulacao de falhas" ON)
endif()

add_library(refsim_engine STATIC
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine/rhi/context.cpp"
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine/rhi/gpu_timer.cpp"
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine/rhi/vma_impl.cpp"
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine/render2d/renderer.cpp"
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine/render2d/tube_renderer.cpp"
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine/render2d/scene_renderer.cpp"
    "${REFSIM_GENERATED_DIR}/fonte_sdf_atlas.hpp"
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine/rhi/swapchain.cpp"
    "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine/runtime/engine.cpp"
)
# Avisos das bibliotecas de terceiros nao sao do projeto.
set_source_files_properties("${CMAKE_CURRENT_SOURCE_DIR}/vk_engine/rhi/vma_impl.cpp" PROPERTIES COMPILE_OPTIONS "-w")
target_include_directories(refsim_engine PUBLIC "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine")
target_include_directories(refsim_engine PRIVATE "${REFSIM_GENERATED_DIR}")
find_package(Threads REQUIRED)
target_link_libraries(refsim_engine PUBLIC refsim_volk refsim_vma Threads::Threads)
set_target_properties(refsim_engine PROPERTIES POSITION_INDEPENDENT_CODE ON)
add_dependencies(refsim_engine refsim_shaders)
# `VkXxxInfo info{VK_STRUCTURE_TYPE_...}` zera o resto de proposito; o aviso so faz ruido aqui.
target_compile_options(refsim_engine PUBLIC -Wno-missing-field-initializers)
if(REFSIM_FAULT_INJECTION)
    target_compile_definitions(refsim_engine PUBLIC REFSIM_FAULT_INJECTION)
endif()
if(ANDROID)
    target_link_libraries(refsim_engine PUBLIC log)
endif()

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
    # Os ponteiros globais do volk tem os nomes das funcoes Vulkan: nao podem ser exportados pela .so.
    target_link_options(refrigeracao_sim PRIVATE "-Wl,--exclude-libs,ALL")

    target_link_libraries(refrigeracao_sim PRIVATE
        refsim_engine
        android
        jnigraphics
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
    target_link_libraries(vk_engine_logic_test PRIVATE Threads::Threads)
    add_test(NAME vk_engine_logic_test COMMAND vk_engine_logic_test)

    add_executable(vk_cena_test "${CMAKE_CURRENT_SOURCE_DIR}/tests/vk_cena_test.cpp")
    target_include_directories(vk_cena_test PRIVATE "${CMAKE_CURRENT_SOURCE_DIR}/vk_engine")
    target_compile_definitions(vk_cena_test PRIVATE "REFSIM_TEST_DATA=\"${CMAKE_CURRENT_SOURCE_DIR}/tests/dados\"")
    add_test(NAME vk_cena_test COMMAND vk_cena_test)

    # Testes com GPU por software (lavapipe) e Validation Layers; exigem glslc e spirv-opt no computador.
    function(refsim_gpu_test name)
        add_executable(${name} "${CMAKE_CURRENT_SOURCE_DIR}/tests/${name}.cpp")
        target_link_libraries(${name} PRIVATE refsim_engine Threads::Threads)
        target_compile_definitions(${name} PRIVATE "REFSIM_SHADER_DIR=\"${REFSIM_SHADER_OUTPUT_DIR}\"")
        add_test(NAME ${name} COMMAND ${name})
    endfunction()
    refsim_gpu_test(vk_render_test)
    refsim_gpu_test(vk_scene_render_test)
    target_compile_definitions(vk_scene_render_test PRIVATE "REFSIM_TEST_DATA=\"${CMAKE_CURRENT_SOURCE_DIR}/tests/dados\"")
    add_test(NAME vk_scene_render_paisagem_test
             COMMAND vk_scene_render_test "${CMAKE_CURRENT_SOURCE_DIR}/tests/dados/cena_paisagem.bin" paisagem)
    refsim_gpu_test(vk_engine_surface_test)
    target_compile_definitions(vk_engine_surface_test PRIVATE "REFSIM_TEST_DATA=\"${CMAKE_CURRENT_SOURCE_DIR}/tests/dados\"")
    refsim_gpu_test(vk_engine_recovery_test)
    refsim_gpu_test(vk_imagem_render_test)
    refsim_gpu_test(vk_mecanismo_render_test)
endif()
