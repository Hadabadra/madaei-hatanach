#!/usr/bin/env python3
"""עדכון מסד אישי מתוך אוצריא (#1108) — אותו פורמט כמו tool/personal_db_update.dart של אוצריא
(docs/personal_databases.md, ״עדכונים למסד״): מניפסט JSON עם הזיפ (zstd) של המסד, חתום ב-ed25519.

  python3 db-update.py keygen                         # מדפיס מפתח פרטי ומפתח ציבורי (base64)
  python3 db-update.py meta <db> <manifest-url> <public-key-b64>
        מוסיף ל-schema_meta את update_manifest_url ואת update_public_key (library_id ו-db_version כבר שם).
  DB_UPDATE_KEY=<private-b64> python3 db-update.py pack <db> <out-dir> <url-prefix> [notes]
        כותב <out-dir>/<library_id>-<db_version>.db.zst, manifest.json ו-manifest.json.sig.

אוצריא נועצת את המפתח ואת הכתובת בפעם הראשונה — אסור להחליף אותם לעולם.
"""
import base64, hashlib, json, os, sqlite3, subprocess, sys


def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def keygen():
    from nacl.signing import SigningKey
    k = SigningKey.generate()
    print('private', base64.b64encode(bytes(k)).decode())
    print('public ', base64.b64encode(bytes(k.verify_key)).decode())


def meta(db, url, pub):
    if not url.startswith('https://'):
        sys.exit('update_manifest_url must be https')
    if len(base64.b64decode(pub)) != 32:
        sys.exit('public key must be 32 bytes')
    c = sqlite3.connect(db)
    c.executemany('INSERT OR REPLACE INTO schema_meta VALUES (?,?)',
                  [('update_manifest_url', url), ('update_public_key', pub)])
    c.commit()
    c.close()


def pack(db, out, prefix, notes=None):
    from nacl.signing import SigningKey
    seed = base64.b64decode(os.environ['DB_UPDATE_KEY'].strip())
    if len(seed) != 32:
        sys.exit('DB_UPDATE_KEY must be 32 bytes (base64)')
    c = sqlite3.connect(db)
    m = dict(c.execute("SELECT key, value FROM schema_meta"))
    c.close()
    lib, ver = m['library_id'], int(m['db_version'])
    os.makedirs(out, exist_ok=True)
    name = f'{lib}-{ver}.db.zst'
    part = os.path.join(out, name)
    subprocess.run(['zstd', '-q', '-f', '-19', '-T0', '--long=27', db, '-o', part], check=True)
    manifest = {
        'format': 1,
        'library_id': lib,
        'db_version': ver,
        **({'release_notes': notes} if notes else {}),
        'full': {
            'compression': 'zstd',
            'size': os.path.getsize(db),
            'sha256': sha(db),
            'parts': [{'url': prefix.rstrip('/') + '/' + name, 'size': os.path.getsize(part), 'sha256': sha(part)}],
        },
    }
    body = (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    mp = os.path.join(out, 'manifest.json')
    with open(mp, 'wb') as f:
        f.write(body)
    sig = SigningKey(seed).sign(body).signature
    with open(mp + '.sig', 'w') as f:
        f.write(base64.b64encode(sig).decode())
    # בדיקה עצמית: החתימה מתאמתת מול המפתח הציבורי שבמסד.
    from nacl.signing import VerifyKey
    if m.get('update_public_key'):
        VerifyKey(base64.b64decode(m['update_public_key'])).verify(body, sig)
    print(f'{lib} v{ver}: {name} {os.path.getsize(part)} bytes, manifest signed')


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    {'keygen': lambda: keygen(), 'meta': lambda: meta(*a[1:4]), 'pack': lambda: pack(*a[1:5])}[a[0]]()
