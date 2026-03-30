import sqlite3
import os
import json
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), 'leadminer.db')

SCHEMA = '''
CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    name TEXT,
    category TEXT,
    address TEXT,
    phone TEXT,
    website TEXT,
    email TEXT,
    reviews INTEGER DEFAULT 0,
    rating REAL DEFAULT 0,
    score INTEGER DEFAULT 0,
    signals TEXT DEFAULT '[]',
    outreach TEXT DEFAULT '{}',
    status TEXT DEFAULT 'new',
    favorite INTEGER DEFAULT 0,
    user_notes TEXT DEFAULT '',
    tags TEXT DEFAULT '[]',
    niche TEXT,
    city TEXT,
    batch_id TEXT,
    created_at TEXT,
    updated_at TEXT
);

CREATE TABLE IF NOT EXISTS batches (
    id TEXT PRIMARY KEY,
    name TEXT,
    niche TEXT,
    city TEXT,
    total_parsed INTEGER DEFAULT 0,
    qualified INTEGER DEFAULT 0,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    icon TEXT,
    text TEXT,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
);
'''

DEFAULT_SETTINGS = {
    'noWebsite': '3',
    'fewReviews': '2',
    'noReviews': '3',
    'lowRating': '1.5',
    'veryLowRating': '2.5',
    'unclaimed': '2',
    'minScore': '1',
    'perPage': '25',
}

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.executescript(SCHEMA)
    # Insert default settings if not present
    for k, v in DEFAULT_SETTINGS.items():
        conn.execute('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', (k, v))
    conn.commit()
    conn.close()

# ======= LEADS =======

def get_all_leads():
    conn = get_db()
    rows = conn.execute('SELECT * FROM leads ORDER BY created_at DESC').fetchall()
    conn.close()
    return [_lead_to_dict(r) for r in rows]

def get_lead(lead_id):
    conn = get_db()
    row = conn.execute('SELECT * FROM leads WHERE id = ?', (lead_id,)).fetchone()
    conn.close()
    return _lead_to_dict(row) if row else None

def save_lead(lead):
    conn = get_db()
    now = datetime.utcnow().isoformat()
    conn.execute('''
        INSERT OR REPLACE INTO leads
        (id, name, category, address, phone, website, email, reviews, rating, score,
         signals, outreach, status, favorite, user_notes, tags, niche, city, batch_id, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ''', (
        lead['id'], lead.get('name',''), lead.get('category',''),
        lead.get('address',''), lead.get('phone',''), lead.get('website',''),
        lead.get('email',''), lead.get('reviews',0), lead.get('rating',0),
        lead.get('score',0), json.dumps(lead.get('signals',[])),
        json.dumps(lead.get('outreach',{})), lead.get('status','new'),
        1 if lead.get('favorite') else 0,
        lead.get('userNotes','') or lead.get('user_notes',''),
        json.dumps(lead.get('tags',[])),
        lead.get('niche',''), lead.get('city',''),
        lead.get('batch_id',''),
        lead.get('createdAt', now), now
    ))
    conn.commit()
    conn.close()

def save_leads_bulk(leads):
    for lead in leads:
        save_lead(lead)

def update_lead(lead_id, data):
    conn = get_db()
    now = datetime.utcnow().isoformat()
    allowed = ['status', 'favorite', 'user_notes', 'tags']
    sets = []
    vals = []
    for k, v in data.items():
        if k in allowed:
            sets.append(f'{k} = ?')
            if isinstance(v, (list, dict)):
                vals.append(json.dumps(v))
            elif k == 'favorite':
                vals.append(1 if v else 0)
            else:
                vals.append(v)
    if not sets:
        conn.close()
        return
    sets.append('updated_at = ?')
    vals.append(now)
    vals.append(lead_id)
    conn.execute(f'UPDATE leads SET {", ".join(sets)} WHERE id = ?', vals)
    conn.commit()
    conn.close()

def delete_lead(lead_id):
    conn = get_db()
    conn.execute('DELETE FROM leads WHERE id = ?', (lead_id,))
    conn.commit()
    conn.close()

def delete_leads_bulk(ids):
    conn = get_db()
    conn.executemany('DELETE FROM leads WHERE id = ?', [(i,) for i in ids])
    conn.commit()
    conn.close()

# ======= BATCHES =======

def get_all_batches():
    conn = get_db()
    rows = conn.execute('SELECT * FROM batches ORDER BY created_at DESC').fetchall()
    conn.close()
    return [dict(r) for r in rows]

def save_batch(batch):
    conn = get_db()
    now = datetime.utcnow().isoformat()
    conn.execute('''
        INSERT OR REPLACE INTO batches (id, name, niche, city, total_parsed, qualified, created_at)
        VALUES (?,?,?,?,?,?,?)
    ''', (batch['id'], batch.get('name',''), batch.get('niche',''), batch.get('city',''),
          batch.get('totalParsed',0), batch.get('qualified',0), batch.get('time', now)))
    conn.commit()
    conn.close()

# ======= ACTIVITY =======

def get_activity(limit=100):
    conn = get_db()
    rows = conn.execute('SELECT * FROM activity ORDER BY created_at DESC LIMIT ?', (limit,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def add_activity(icon, text):
    conn = get_db()
    conn.execute('INSERT INTO activity (icon, text, created_at) VALUES (?,?,?)',
                 (icon, text, datetime.utcnow().isoformat()))
    conn.commit()
    conn.close()

# ======= SETTINGS =======

def get_settings():
    conn = get_db()
    rows = conn.execute('SELECT key, value FROM settings').fetchall()
    conn.close()
    s = {}
    for r in rows:
        try:
            s[r['key']] = float(r['value']) if '.' in r['value'] else int(r['value'])
        except (ValueError, TypeError):
            s[r['key']] = r['value']
    return s

def save_settings(data):
    conn = get_db()
    for k, v in data.items():
        conn.execute('INSERT OR REPLACE INTO settings (key, value) VALUES (?,?)', (k, str(v)))
    conn.commit()
    conn.close()

# ======= HELPERS =======

def _lead_to_dict(row):
    if not row:
        return None
    d = dict(row)
    d['signals'] = json.loads(d.get('signals') or '[]')
    d['outreach'] = json.loads(d.get('outreach') or '{}')
    d['tags'] = json.loads(d.get('tags') or '[]')
    d['favorite'] = bool(d.get('favorite', 0))
    # camelCase aliases for frontend
    d['userNotes'] = d.pop('user_notes', '')
    d['createdAt'] = d.pop('created_at', '')
    d['updatedAt'] = d.pop('updated_at', '')
    d['batchId'] = d.pop('batch_id', '')
    return d
