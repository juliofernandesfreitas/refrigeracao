"""Instala o APK no emulador, toca até Consulta > Projetos > Abrir projetos e registra o que acontece."""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

APK, SAIDA = sys.argv[1], sys.argv[2]
PACOTE = 'app.refrigeracao.campo'
os.makedirs(SAIDA, exist_ok=True)
registro = open(os.path.join(SAIDA, 'passos.txt'), 'w')
n = 0

def diz(*a):
    print(*a, flush=True); print(*a, file=registro, flush=True)

def adb(*a, binario=False):
    r = subprocess.run(['adb', *a], capture_output=True, timeout=180)
    return r.stdout if binario else r.stdout.decode('utf-8', 'replace') + r.stderr.decode('utf-8', 'replace')

def nos():
    for _ in range(3):
        adb('shell', 'rm', '-f', '/sdcard/ui.xml')
        adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
        x = adb('exec-out', 'cat', '/sdcard/ui.xml')
        if x.startswith('<?xml'):
            res = []
            for no in ET.fromstring(x.encode()).iter('node'):
                t = (no.get('text') or no.get('content-desc') or '').strip()
                b = list(map(int, re.findall(r'\d+', no.get('bounds', ''))))
                if t and len(b) == 4 and b[2] > b[0] and b[3] > b[1]:
                    res.append((t, b, no.get('enabled') == 'true'))
            return res
        time.sleep(3)
    return []

def foto(nome):
    global n
    n += 1
    open(os.path.join(SAIDA, f'{n:02d}-{nome}.png'), 'wb').write(adb('exec-out', 'screencap', '-p', binario=True))
    topo = [l.strip() for l in adb('shell', 'dumpsys', 'activity', 'activities').splitlines()
            if 'topResumedActivity' in l or re.search(r'\* Hist +#', l)]
    diz(f'== {n:02d} {nome}'); [diz('  ', l) for l in topo[:8]]
    diz('   textos:', [t for t, _, _ in nos()][:60])

def tocar(rotulo, rolar=True):
    for tentativa in range(4):
        todos = nos()
        achados = [x for x in todos if x[0].lower() == rotulo.lower()] or [x for x in todos if x[0].lower().startswith(rotulo.lower())]
        if achados:
            t, b, ligado = achados[-1]
            diz(f'-> toca "{t}" {b} ligado={ligado}')
            adb('shell', 'input', 'tap', str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
            time.sleep(5)
            return True
        if not rolar: break
        adb('shell', 'input', 'swipe', '540', '1700', '540', '900', '300'); time.sleep(2)
    diz(f'-> NÃO achei "{rotulo}"')
    return False

def abrir_app():
    adb('shell', 'am', 'start', '-n', f'{PACOTE}/.MainActivity'); time.sleep(20)

def limpar_avisos():
    for _ in range(6):
        for r in ('While using the app', 'Allow', 'Permitir', 'Entendi', 'Agora não', 'Pular', 'Fechar', 'OK', 'Got it'):
            if any(t.lower() == r.lower() for t, _, _ in nos()):
                tocar(r, rolar=False); break
        else:
            return

def fechar_chrome_inicial():
    for _ in range(5):
        for r in ('Use without an account', 'Accept & continue', 'No thanks', 'No, thanks', 'Got it', 'Continue', 'Allow', 'Download anyway', 'Download'):
            if any(t.lower() == r.lower() for t, _, _ in nos()):
                tocar(r, rolar=False); break
        else:
            return

diz(adb('install', '-r', APK))
adb('logcat', '-c')
abrir_app(); limpar_avisos()
tocar('Consulta'); limpar_avisos(); tocar('Projetos'); limpar_avisos(); foto('projetos-apk-antigo')
tocar('Baixar o APK'); time.sleep(8); foto('tocou-baixar'); fechar_chrome_inicial(); time.sleep(20); foto('depois-do-chrome')
diz('Download:', adb('shell', 'ls', '-l', '/sdcard/Download'))
adb('shell', 'am', 'force-stop', 'com.android.chrome'); abrir_app(); limpar_avisos()
tocar('Mais'); limpar_avisos()
if not tocar('Atualizações e versões'):
    tocar('Ajustes'); limpar_avisos(); tocar('Atualizações')
limpar_avisos(); foto('atualizacoes-apk-antigo')

log = adb('logcat', '-d', '-v', 'time')
interesse = re.compile(r'AndroidRuntime|FATAL|Capacitor|refrigeracao|visualizador|ActivityTaskManager: START|Background activity|Abort|SIGSEGV', re.I)
linhas = [l for l in log.splitlines() if interesse.search(l)]
open(os.path.join(SAIDA, 'logcat.txt'), 'w').write('\n'.join(linhas[-1500:]))
diz('== erros'); [diz(l) for l in [l for l in log.splitlines() if re.search(r'AndroidRuntime|FATAL', l)][:80]]
