/** Simulador frigorífico: domínio (modelos, mapeador, trajeto), presets e textos. Sem telas. */
export * from './model/compressor';
export * from './model/expansao';
export * from './model/cenario';
export * from './model/estadoCircuito';
export * from './mapper/DiagnosticToCircuitMapper';
export * from './physics/CircuitPathSampler';
// Etapa 2: presets, catálogo de componentes e textos (técnico e cliente)
export * from './model/equipmentPreset';
export * from './catalogo/ComponentInfoCatalog';
export * from './catalogo/DiagnosticTexts';
