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
    set(_outputs)
    foreach(source IN LISTS ARGN)
        get_filename_component(name "${source}" NAME)
        set(spv "${out_dir}/${name}.spv")
        add_custom_command(
            OUTPUT "${spv}"
            COMMAND ${CMAKE_COMMAND} -E make_directory "${out_dir}"
            COMMAND "${REFSIM_GLSLC}" --target-env=vulkan1.1 -Werror "${source}" -o "${spv}.raw"
            COMMAND "${REFSIM_SPIRV_OPT}" -O "${spv}.raw" -o "${spv}"
            COMMAND ${CMAKE_COMMAND} -E rm "${spv}.raw"
            DEPENDS "${source}"
            VERBATIM)
        list(APPEND _outputs "${spv}")
    endforeach()
    add_custom_target(${target} DEPENDS ${_outputs})
endfunction()
