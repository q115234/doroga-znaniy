"""Сборка APK «Дороги знаний» без Android Studio и Gradle.

    python tools/build-apk.py

Первый запуск скачивает JDK 17 и Android build-tools/platform 34 в C:\\tools\\android-build (~310 МБ),
дальше сборка занимает секунды. Игра (папка app/) кладётся в APK целиком — телефону интернет не нужен.
Готовый файл: dist/doroga-znaniy.apk. Ключ подписи — android/doroga.keystore: не удалять,
иначе новую версию нельзя будет поставить поверх старой (придётся удалять игру вместе с прогрессом).
"""
import os, io, os, shutil, subprocess, sys, time, urllib.request, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS = Path(r'C:\tools\android-build')
JDK_URL = 'https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse'
REPO = 'https://dl.google.com/android/repository/'
BT_ZIP, PLATFORM_ZIP = 'build-tools_r34-windows.zip', 'platform-34-ext7_r03.zip'
KEYSTORE, KS_PASS, KS_ALIAS = ROOT / 'android' / 'doroga.keystore', os.environ.get('DOROGA_KS_PASS', 'android'), 'doroga'
OUT = ROOT / 'dist' / 'doroga-znaniy.apk'


def fetch_unzip(url, dest):
    print('  скачиваю', url)
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 build-apk'})
    with urllib.request.urlopen(req) as r:
        data = r.read()
    dest.mkdir(parents=True, exist_ok=True)
    zipfile.ZipFile(io.BytesIO(data)).extractall(dest)


def toolchain():
    jdk = next(TOOLS.glob('jdk*/bin/javac.exe'), None)
    if not jdk:
        fetch_unzip(JDK_URL, TOOLS)
        jdk = next(TOOLS.glob('jdk*/bin/javac.exe'))
    bt = next(TOOLS.glob('build-tools/*/aapt2.exe'), None)
    if not bt:
        fetch_unzip(REPO + BT_ZIP, TOOLS / 'build-tools')
        bt = next(TOOLS.glob('build-tools/*/aapt2.exe'))
    jar = next(TOOLS.glob('platforms/*/android.jar'), None)
    if not jar:
        fetch_unzip(REPO + PLATFORM_ZIP, TOOLS / 'platforms')
        jar = next(TOOLS.glob('platforms/*/android.jar'))
    return jdk.parent, bt.parent, jar


def run(cmd, env):
    r = subprocess.run([str(c) for c in cmd], env=env, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if r.returncode:
        sys.exit('ОШИБКА: ' + ' '.join(map(str, cmd[:2])) + '\n' + r.stdout + r.stderr)
    return r.stdout


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    jdk_bin, bt, android_jar = toolchain()
    env = dict(os.environ, JAVA_HOME=str(jdk_bin.parent), PATH=str(jdk_bin) + os.pathsep + os.environ['PATH'])
    b = ROOT / 'build' / 'apk'
    shutil.rmtree(b, ignore_errors=True)
    (b / 'classes').mkdir(parents=True)
    (b / 'dex').mkdir()
    version = int((time.time() - 1767225600) // 60)  # минуты с 01.01.2026 — каждая сборка новее прежней
    # номер версии виден в игре (экран «Кто играет?» и «Для родителей»); тот же файл уходит и в веб-версию
    (ROOT / 'app' / 'js' / 'version.js').write_text("/* Создаётся tools/build-apk.py при каждой сборке — руками не править. */\n"
                                                   "var APP_VERSION = '1.0.%d';\n" % version, encoding='utf-8')
    shutil.copytree(ROOT / 'app', b / 'assets' / 'www')
    run([bt / 'aapt2.exe', 'compile', '--dir', ROOT / 'android' / 'res', '-o', b / 'res.zip'], env)
    run([bt / 'aapt2.exe', 'link', '-o', b / 'base.apk', '-I', android_jar, '--manifest', ROOT / 'android' / 'AndroidManifest.xml',
         '-A', b / 'assets', '--min-sdk-version', '24', '--target-sdk-version', '34',
         '--version-code', version, '--version-name', '1.0.' + str(version), b / 'res.zip'], env)
    sources = list((ROOT / 'android' / 'src').rglob('*.java'))
    run([jdk_bin / 'javac.exe', '-encoding', 'UTF-8', '-source', '8', '-target', '8', '-nowarn', '-Xlint:-options',
         '-bootclasspath', android_jar, '-d', b / 'classes'] + sources, env)
    run([bt / 'd8.bat', '--release', '--min-api', '24', '--lib', android_jar, '--output', b / 'dex'] + list((b / 'classes').rglob('*.class')), env)

    shutil.copy(b / 'base.apk', b / 'unsigned.apk')
    with zipfile.ZipFile(b / 'unsigned.apk', 'a', zipfile.ZIP_DEFLATED) as z:
        z.write(b / 'dex' / 'classes.dex', 'classes.dex')
    run([bt / 'zipalign.exe', '-p', '-f', '4', b / 'unsigned.apk', b / 'aligned.apk'], env)

    if not KEYSTORE.exists():
        run([jdk_bin / 'keytool.exe', '-genkeypair', '-keystore', KEYSTORE, '-storepass', KS_PASS, '-keypass', KS_PASS,
             '-alias', KS_ALIAS, '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=Doroga Znaniy'], env)
    OUT.parent.mkdir(exist_ok=True)
    run([bt / 'apksigner.bat', 'sign', '--ks', KEYSTORE, '--ks-pass', 'pass:' + KS_PASS, '--ks-key-alias', KS_ALIAS,
         '--out', OUT, b / 'aligned.apk'], env)
    run([bt / 'apksigner.bat', 'verify', OUT], env)
    print('Готово: %s (%.1f МБ, версия %d)' % (OUT, OUT.stat().st_size / 1e6, version))


if __name__ == '__main__':
    main()
