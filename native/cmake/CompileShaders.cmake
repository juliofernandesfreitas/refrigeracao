# GLSL 4.60 -> SPIR-V no momento da montagem (sem libshaderc no APK).
function(refsim_compile_shaders target out_dir)
    if(ANDROID)
        set(_tools "${ANDROID_NDK}/shader-tools/${ANDROID_HOST_TAG}")
        find_program(REFSIM_GLSLC glslc HINTS "${_tools}" NO_DEFAULT_PATH NO_CMAKE_FIND_ROOT_PATH REQUIRED)
        find_program(REFSIM_SPIRV_OPT spirv-opt HINTS "${_tools}" NO_DEFAULT_PATH NO_CMAKE_FIND_ROOT_PATH REQUIRED)
    else()
        find_program(REFSIM_GLSLC glslc REQUIRED)
        find_program(REFSIM_SPIRV_OPT spirv-opt REQUIRED)
    endif()
    file(GLOB _includes CONFIGURE_DEPENDS "${CMAKE_CURRENT_SOURCE_DIR}/shaders/*.glsl")
    set(_outputs)
    # O driver Adreno 830 recusa um programa grande demais: 638 kB falhou no Galaxy S25 Ultra;
    # 529 kB (0.1.194) e o maior que se sabe que abriu. Bem abaixo disso.
    set(_limit 300000)
    foreach(source IN LISTS ARGN)
        get_filename_component(name "${source}" NAME)
        set(spv "${out_dir}/${name}.spv")
        # scene.frag vira um programa por familia de forma, emendados no mesmo arquivo na ordem das familias
        # (o motor separa: splitModules em renderer.cpp).
        set(_families 0)
        if(name STREQUAL "scene.frag")
            set(_families 0 1 2 3 4 5 6 7)
        endif()
        set(_parts)
        set(_compile)
        foreach(family IN LISTS _families)
            set(part "${spv}.${family}")
            list(APPEND _parts "${part}")
            list(APPEND _compile
                COMMAND "${REFSIM_GLSLC}" --target-env=vulkan1.1 -Werror "-DFAMILIA=${family}" "${source}" -o "${part}.raw"
                COMMAND "${REFSIM_SPIRV_OPT}" -O "${part}.raw" -o "${part}"
                COMMAND ${CMAKE_COMMAND} -E rm "${part}.raw")
        endforeach()
        string(REPLACE ";" "|" _joined "${_parts}")
        add_custom_command(
            OUTPUT "${spv}"
            COMMAND ${CMAKE_COMMAND} -E make_directory "${out_dir}"
            ${_compile}
            COMMAND ${CMAKE_COMMAND} "-DOUT=${spv}" "-DPARTS=${_joined}" "-DLIMIT=${_limit}"
                    -P "${CMAKE_CURRENT_SOURCE_DIR}/cmake/JoinShaders.cmake"
            DEPENDS "${source}" ${_includes} "${CMAKE_CURRENT_SOURCE_DIR}/cmake/JoinShaders.cmake"
            VERBATIM)
        list(APPEND _outputs "${spv}")
    endforeach()
    add_custom_target(${target} DEPENDS ${_outputs})
endfunction()
