/** Ligação com o plugin de Bluetooth do APK (só existe a partir do APK 0.1.40). */
import { Capacitor } from '@capacitor/core';
import { BleClient } from '@capacitor-community/bluetooth-le';
import type { Ble } from './captura';
import { bleFalso } from './falso';

/** O plugin de Bluetooth só existe no APK novo; APKs antigos e o navegador não têm. */
export const temBluetooth = () => (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('BluetoothLe'))
  // Só para ver as telas no navegador durante o desenvolvimento (npm run dev, endereço com ?bt).
  || (import.meta.env.DEV && location.search.includes('bt'));

const bleReal: Ble = {
  initialize: () => BleClient.initialize(),
  isEnabled: () => BleClient.isEnabled(),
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

/** No desenvolvimento, ?bt=falso usa um manifold de mentira que manda leituras. */
export const ble: Ble = import.meta.env.DEV && typeof location !== 'undefined' && location.search.includes('bt=falso') ? bleFalso() : bleReal;
