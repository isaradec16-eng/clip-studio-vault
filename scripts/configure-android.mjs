import fs from 'node:fs';
import path from 'node:path';

/**
 * Configures AndroidManifest.xml and launcher icons after `npx cap add android`:
 * 1. Adds `clipvault://` custom URL scheme intent filter so links open directly in the Android app
 * 2. Adds HTTPS deep-link intent filter for `https://isaradec16-eng.github.io/clip-studio-vault/`
 * 3. Copies our generated PNG icons into mipmap folders
 */
const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

if (fs.existsSync(MANIFEST_PATH)) {
  let xml = fs.readFileSync(MANIFEST_PATH, 'utf8');

  if (!xml.includes('android:scheme="clipvault"')) {
    const deepLinkFilters = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="clipvault" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data
                    android:scheme="https"
                    android:host="isaradec16-eng.github.io"
                    android:pathPrefix="/clip-studio-vault" />
            </intent-filter>
        </activity>`;

    xml = xml.replace(/<\/activity>/, deepLinkFilters);
    fs.writeFileSync(MANIFEST_PATH, xml, 'utf8');
    console.log('✅ Updated AndroidManifest.xml with clipvault:// and GitHub Pages deep-link filters.');
  }
}

// Copy PNG icon into standard Android mipmap directories if present
const resDir = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const icon512 = path.join(ROOT, 'icons', 'icon-512.png');
const icon192 = path.join(ROOT, 'icons', 'icon-192.png');

if (fs.existsSync(resDir) && fs.existsSync(icon512)) {
  const targets = [
    ['mipmap-mdpi', icon192],
    ['mipmap-hdpi', icon192],
    ['mipmap-xhdpi', icon192],
    ['mipmap-xxhdpi', icon512],
    ['mipmap-xxxhdpi', icon512]
  ];
  for (const [dirName, srcIcon] of targets) {
    const dir = path.join(resDir, dirName);
    if (fs.existsSync(dir) && fs.existsSync(srcIcon)) {
      fs.copyFileSync(srcIcon, path.join(dir, 'ic_launcher.png'));
      fs.copyFileSync(srcIcon, path.join(dir, 'ic_launcher_round.png'));
      fs.copyFileSync(srcIcon, path.join(dir, 'ic_launcher_foreground.png'));
    }
  }
  console.log('✅ Copied Clip Studio Vault launcher icons into Android mipmap folders.');
}
