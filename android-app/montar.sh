#!/usr/bin/env bash
set -euo pipefail
R="$PWD"
mkdir -p build-app/www
cp index.html ./*.js build-app/www/
for d in c i w; do if [ -d "$d" ]; then cp -r "$d" build-app/www/; fi; done
cp android-app/dw-app.js build-app/www/
python3 - <<'PY'
p='build-app/www/index.html'
s=open(p,encoding='utf-8').read()
tag='<script src="dw-app.js"></script>'
k=s.rfind('</body>')
s=s[:k]+tag+s[k:] if k>-1 else s+tag
open(p,'w',encoding='utf-8').write(s)
PY
cd build-app
npm init -y >/dev/null
npm install @capacitor/core@7.0.0 @capacitor/cli@7.0.0 @capacitor/android@7.0.0
echo '{"appId":"br.darkwall.app","appName":"DarkWall","webDir":"www"}' > capacitor.config.json
npx cap add android
M=android/app/src/main
J=$M/java/br/darkwall/app
cp "$R"/android-app/*.java "$J"/
mkdir -p $M/res/xml
cp "$R"/android-app/dw_wallpaper.xml $M/res/xml/
python3 - <<'PY'
p='android/app/src/main/AndroidManifest.xml'
s=open(p).read()
svc='''<service android:name=".DwService" android:exported="true" android:label="DarkWall"
            android:permission="android.permission.BIND_WALLPAPER">
            <intent-filter><action android:name="android.service.wallpaper.WallpaperService"/></intent-filter>
            <meta-data android:name="android.service.wallpaper" android:resource="@xml/dw_wallpaper"/>
        </service>
    </application>'''
assert '</application>' in s
open(p,'w').write(s.replace('</application>',svc))
PY
grep -q 'versionCode 1' android/app/build.gradle
sed -i "s/versionCode 1/versionCode ${GITHUB_RUN_NUMBER:-1}/" android/app/build.gradle
npx cap sync android
