# Bibliotecas consolidadas (ADR-002), baixadas com versao e SHA-256 fixos.
include(FetchContent)

# SOURCE_SUBDIR inexistente: so baixa o codigo, sem rodar o CMakeLists da biblioteca.
FetchContent_Declare(volk
    URL https://github.com/zeux/volk/archive/refs/tags/vulkan-sdk-1.3.275.0.tar.gz
    URL_HASH SHA256=b68d24e139190e49e5eafd72894f6e85c80472b8745bddc6ef91d6bf339df813
    DOWNLOAD_EXTRACT_TIMESTAMP FALSE
    SOURCE_SUBDIR sem-cmake)
FetchContent_Declare(vma
    URL https://github.com/GPUOpen-LibrariesAndSDKs/VulkanMemoryAllocator/archive/refs/tags/v3.2.1.tar.gz
    URL_HASH SHA256=5e7749504cb802427ffb7bec38a0b6a15db46ae253f00560acb3e624d9fe695c
    DOWNLOAD_EXTRACT_TIMESTAMP FALSE
    SOURCE_SUBDIR sem-cmake)
FetchContent_MakeAvailable(volk vma)

enable_language(C)
add_library(refsim_volk STATIC "${volk_SOURCE_DIR}/volk.c")
target_include_directories(refsim_volk SYSTEM PUBLIC "${volk_SOURCE_DIR}")
set_target_properties(refsim_volk PROPERTIES POSITION_INDEPENDENT_CODE ON)
target_compile_options(refsim_volk PRIVATE -w)
target_compile_definitions(refsim_volk PUBLIC VK_NO_PROTOTYPES)
if(ANDROID)
    target_compile_definitions(refsim_volk PUBLIC VK_USE_PLATFORM_ANDROID_KHR)
elseif(REFSIM_VULKAN_INCLUDE_DIR)
    target_include_directories(refsim_volk SYSTEM PUBLIC "${REFSIM_VULKAN_INCLUDE_DIR}")
endif()
target_link_libraries(refsim_volk PUBLIC ${CMAKE_DL_LIBS})

add_library(refsim_vma INTERFACE)
target_include_directories(refsim_vma SYSTEM INTERFACE "${vma_SOURCE_DIR}/include")
# Ponteiros de funcao vem do volk, em tempo de execucao.
target_compile_definitions(refsim_vma INTERFACE VMA_STATIC_VULKAN_FUNCTIONS=0 VMA_DYNAMIC_VULKAN_FUNCTIONS=1)
