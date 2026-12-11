#!/usr/bin/env bash
set -euo pipefail
R="$PWD"
mkdir -p build-app/www
cp index.html ./*.js build-app/www/
for d in c i w; do if [ -d "$d" ]; then cp -r "$d" build-app/www/; fi; done
cp android-app/dw-app.js android-app/dw-conta.js build-app/www/
python3 - <<'PY'
p='build-app/www/index.html'
s=open(p,encoding='utf-8').read()
tag='<script src="dw-app.js"></script><script src="dw-conta.js"></script>'
k=s.rfind('</body>')
s=s[:k]+tag+s[k:] if k>-1 else s+tag
open(p,'w',encoding='utf-8').write(s)
PY
cd build-app
npm init -y >/dev/null
npm install @capacitor/core@7.0.0 @capacitor/cli@7.0.0 @capacitor/android@7.0.0 @capacitor/app@7.0.0 @capacitor/browser@7.0.0 @capgo/capacitor-updater@7.53.0
cat > capacitor.config.json <<EOF
{
  "appId": "br.darkwall.app",
  "appName": "DarkWall",
  "webDir": "www",
  "plugins": {
    "CapacitorUpdater": {
      "autoUpdate": false,
      "version": "${DW_VERSION_CODE:-1}.0.0"
    }
  }
}
EOF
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
s=s.replace('</application>',svc)
link='''<intent-filter>
                <action android:name="android.intent.action.VIEW"/>
                <category android:name="android.intent.category.DEFAULT"/>
                <category android:name="android.intent.category.BROWSABLE"/>
                <data android:scheme="darkwall" android:host="auth"/>
            </intent-filter>
        </activity>'''
assert '</activity>' in s
s=s.replace('</activity>',link,1)
open(p,'w').write(s)
PY
sed -i 's/minSdkVersion = [0-9]*/minSdkVersion = 24/' android/variables.gradle
cat >> android/app/build.gradle <<'G'
dependencies { implementation 'com.google.android.gms:play-services-mlkit-subject-segmentation:16.0.0-beta1' }
G
sed -i 's#</application>#<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="subject_segment"/>\n    </application>#' $M/AndroidManifest.xml
sed -i -E "s/versionCode[[:space:]]+[0-9]+/versionCode ${DW_VERSION_CODE:-${GITHUB_RUN_NUMBER:-1}}/" android/app/build.gradle
grep -n versionCode android/app/build.gradle
npx cap sync android
