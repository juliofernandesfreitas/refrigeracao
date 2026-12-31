/** Ligação com o plugin de Bluetooth do APK (só existe a partir do APK 0.1.40). */
import { Capacitor } from '@capacitor/core';
import { BleClient } from '@capacitor-community/bluetooth-le';
import type { Ble } from './captura';
import { bleFalso } from './falso';
import { leiturasDeFora } from './origem';
import { modoTesteLigado } from './teste';

/** Há de onde vir leitura: o plugin de Bluetooth (só no APK novo; o navegador não tem) ou outro celular, pela internet. */
export const temBluetooth = () => leiturasDeFora() || modoTesteLigado() || (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('BluetoothLe'))
  // Só para ver as telas no navegador durante o desenvolvimento (npm run dev, endereço com ?bt).
  || (import.meta.env.DEV && location.search.includes('bt'));

const bleReal: Ble = {
  initialize: () => BleClient.initialize(),
  isEnabled: () => BleClient.isEnabled(),
  localizacaoLigada: () => BleClient.isLocationEnabled(),
  requestEnable: () => BleClient.requestEnable(),
  requestLEScan: (op, cb) => BleClient.requestLEScan(op, cb),
  stopLEScan: () => BleClient.stopLEScan(),
  connect: (id, aoDesconectar, op) => BleClient.connect(id, aoDesconectar, op),
  disconnect: (id) => BleClient.disconnect(id),
  getServices: (id) => BleClient.getServices(id),
  read: (id, s, c) => BleClient.read(id, s, c),
  write: (id, s, c, v) => BleClient.write(id, s, c, v),
  writeWithoutResponse: (id, s, c, v) => BleClient.writeWithoutResponse(id, s, c, v),
  startNotifications: (id, s, c, cb) => BleClient.startNotifications(id, s, c, cb),
};

const falso = bleFalso();
const falsoNoEndereco = import.meta.env.DEV && typeof location !== 'undefined' && location.search.includes('bt=falso');

/** Usa o manifold e o vacuômetro de mentira no modo de teste (Ajustes) ou, no desenvolvimento, com ?bt=falso. */
const atual = (): Ble => (falsoNoEndereco || modoTesteLigado() ? falso : bleReal);
export const ble: Ble = {
  initialize: () => atual().initialize(),
  isEnabled: () => atual().isEnabled(),
  localizacaoLigada: async () => (await atual().localizacaoLigada?.()) ?? true,
  requestEnable: () => atual().requestEnable(),
  requestLEScan: (op, cb) => atual().requestLEScan(op, cb),
  stopLEScan: () => atual().stopLEScan(),
  connect: (id, aoDesconectar, op) => atual().connect(id, aoDesconectar, op),
  disconnect: (id) => atual().disconnect(id),
  getServices: (id) => atual().getServices(id),
  read: (id, s, c) => atual().read(id, s, c),
  write: (id, s, c, v) => atual().write(id, s, c, v),
  writeWithoutResponse: (id, s, c, v) => atual().writeWithoutResponse(id, s, c, v),
  startNotifications: (id, s, c, cb) => atual().startNotifications(id, s, c, cb),
};

/** Abre no celular a tela da Localização ou a das permissões do app. */
export const abrirLocalizacao = () => BleClient.openLocationSettings().catch(() => { /* celular sem essa tela */ });
export const abrirPermissoes = () => BleClient.openAppSettings().catch(() => { /* celular sem essa tela */ });
