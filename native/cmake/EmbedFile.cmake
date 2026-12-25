# Transforma um arquivo binario num vetor C++: cmake -DIN=... -DOUT=... -DNAME=... -P EmbedFile.cmake
file(READ "${IN}" _hex HEX)
string(REGEX REPLACE "([0-9a-f][0-9a-f])" "0x\\1," _bytes "${_hex}")
file(WRITE "${OUT}" "#pragma once\n// Gerado de ${IN}.\ninline constexpr unsigned char ${NAME}[] = {${_bytes}};\n")
