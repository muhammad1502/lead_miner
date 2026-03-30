from flask import Flask, request, jsonify
from flask_cors import CORS
from playwright.sync_api import sync_playwright
import time
import uuid
import urllib.parse
import threading
import json
import math

from database import (
    init_db, get_all_leads, get_lead, save_lead, save_leads_bulk,
    update_lead, delete_lead, delete_leads_bulk,
    get_all_batches, save_batch,
    get_activity, add_activity,
    get_settings, save_settings
)

app = Flask(__name__)
CORS(app)

JOBS = {}

# ─── DB INIT ────────────────────────────────────────────────────────────────

init_db()

# ─── LEADS ──────────────────────────────────────────────────────────────────

@app.route('/api/leads', methods=['GET'])
def leads_list():
    leads = get_all_leads()
    return jsonify(leads)

@app.route('/api/leads', methods=['POST'])
def leads_create():
    data = request.json
    if not data:
        return jsonify({'error': 'No data'}), 400
    if isinstance(data, list):
        save_leads_bulk(data)
        return jsonify({'saved': len(data)})
    else:
        save_lead(data)
        return jsonify(data)

@app.route('/api/leads/<lead_id>', methods=['GET'])
def lead_get(lead_id):
    lead = get_lead(lead_id)
    if not lead:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(lead)

@app.route('/api/leads/<lead_id>', methods=['PUT'])
def lead_update(lead_id):
    data = request.json
    update_lead(lead_id, data)
    return jsonify(get_lead(lead_id))

@app.route('/api/leads/<lead_id>', methods=['DELETE'])
def lead_delete(lead_id):
    delete_lead(lead_id)
    return jsonify({'deleted': lead_id})

@app.route('/api/leads/bulk-delete', methods=['POST'])
def leads_bulk_delete():
    ids = request.json.get('ids', [])
    delete_leads_bulk(ids)
    return jsonify({'deleted': len(ids)})

# ─── BATCHES ─────────────────────────────────────────────────────────────────

@app.route('/api/batches', methods=['GET'])
def batches_list():
    return jsonify(get_all_batches())

@app.route('/api/batches', methods=['POST'])
def batches_create():
    save_batch(request.json)
    return jsonify({'ok': True})

# ─── ACTIVITY ────────────────────────────────────────────────────────────────

@app.route('/api/activity', methods=['GET'])
def activity_list():
    limit = int(request.args.get('limit', 100))
    return jsonify(get_activity(limit))

@app.route('/api/activity', methods=['POST'])
def activity_add():
    data = request.json
    add_activity(data.get('icon', '📌'), data.get('text', ''))
    return jsonify({'ok': True})

# ─── SETTINGS ────────────────────────────────────────────────────────────────

@app.route('/api/settings', methods=['GET'])
def settings_get():
    return jsonify(get_settings())

@app.route('/api/settings', methods=['PUT'])
def settings_put():
    save_settings(request.json)
    return jsonify(get_settings())

# ─── SCRAPE ──────────────────────────────────────────────────────────────────

@app.route('/api/scrape/start', methods=['POST'])
def start_scrape():
    data = request.json
    niche = data.get('niche')
    city = data.get('city')
    if not niche or not city:
        return jsonify({'error': 'Missing niche or city'}), 400

    job_id = str(uuid.uuid4())
    JOBS[job_id] = {
        'status': 'starting',
        'progress': 0,
        'message': f'Starting deep mine for {niche} in {city}',
        'leads': [],
        'error': None
    }

    t = threading.Thread(target=scrape_job, args=(job_id, niche, city))
    t.daemon = True
    t.start()

    return jsonify({'job_id': job_id})

@app.route('/api/scrape/status', methods=['GET'])
def scrape_status():
    job_id = request.args.get('job_id')
    if job_id not in JOBS:
        return jsonify({'error': 'Job not found'}), 404
    return jsonify(JOBS[job_id])

# ─── SCRAPER LOGIC ───────────────────────────────────────────────────────────

def update_job(job_id, status=None, msg=None, progress=None, leads=None, error=None):
    if job_id in JOBS:
        if status:           JOBS[job_id]['status']   = status
        if msg:              JOBS[job_id]['message']  = msg
        if progress is not None: JOBS[job_id]['progress'] = progress
        if leads is not None:    JOBS[job_id]['leads']    = leads
        if error:            JOBS[job_id]['error']    = error

def detect_signals(b, settings):
    s = []
    if not b.get('website'):          s.append('No website')
    reviews = b.get('reviews', 0) or 0
    if reviews < 5:                   s.append(f'Almost no reviews ({reviews})')
    elif reviews < 15:                s.append(f'Very few reviews ({reviews})')
    rating = b.get('rating', 0) or 0
    if 0 < rating < 3.5:              s.append(f'Very low rating ({rating}★)')
    elif 0 < rating < 4.2:            s.append(f'Below-average rating ({rating}★)')
    if not b.get('address') and not b.get('phone'):
        s.append('Missing contact info')
    if not b.get('category'):         s.append('No business category')
    web = (b.get('website') or '').lower()
    if web:
        if any(p in web for p in ['wix.', 'weebly.', 'wordpress.com', 'square.site', 'godaddy.', 'blogspot']):
            s.append('DIY/template website')
        if any(p in web for p in ['facebook.com', 'yelp.com']):
            s.append('Using social media as website')
    return s

def score_lead(signals, b, settings):
    s = 0
    if not b.get('website'):         s += float(settings.get('noWebsite', 3))
    reviews = b.get('reviews', 0) or 0
    if reviews < 5:                  s += float(settings.get('noReviews', 3))
    elif reviews < 15:               s += float(settings.get('fewReviews', 2))
    elif reviews < 30:               s += 0.5
    rating = b.get('rating', 0) or 0
    if 0 < rating < 3.5:             s += float(settings.get('veryLowRating', 2.5))
    elif 0 < rating < 4.2:           s += float(settings.get('lowRating', 1.5))
    if not b.get('address') or not b.get('phone'): s += 1
    if not b.get('category'):        s += 0.5
    if any('DIY' in x or 'social media' in x for x in signals): s += 1
    return min(round(s), 10)

def gen_outreach(b, signals, niche, city):
    name = b.get('name') or 'your business'
    issue = signals[0].lower() if signals else 'digital optimization'

    if 'No website' in signals:
        prob = f"I noticed {name} doesn't have a website listed on Google, which means potential customers searching for {niche} in {city} can't learn about your services before calling."
    elif any('reviews' in s.lower() for s in signals):
        reviews = b.get('reviews', 0)
        prob = f"I came across {name} on Google Maps and noticed you only have {reviews} review{'s' if reviews != 1 else ''}. Most people choose the business with more reviews, so you might be losing customers to competitors."
    elif any('rating' in s.lower() for s in signals):
        prob = f"I found {name} online and noticed your rating is {b.get('rating', 0)}★. A few strategies could quickly bring that up and help you win more {niche} customers in {city}."
    elif signals:
        prob = f"I was researching {niche} in {city} and noticed {name} could benefit from a stronger online presence — specifically regarding {', '.join(signals).lower()}."
    else:
        prob = f"I was researching {niche} in {city} and was impressed by {name}. Even with a solid profile, most {niche} businesses in {city} are missing out on advanced automation that turns calls into repeat clients."

    return {
        'problemStatement': prob,
        'coldCall': f"Hi, is this the owner of {name}? My name is [YOUR NAME], and I help {niche} in {city} grow through modern online strategies.\n\n{prob}\n\nI have a few quick ideas that could help — would you have 5 minutes to chat?",
        'emailSubject': f"Partnership idea for {name} ({niche} in {city})",
        'coldEmail': f"Subject: Partnership idea for {name} ({niche} in {city})\n\nHi,\n\nI was looking at {niche} in {city} today and came across {name}.\n\n{prob}\n\nI specialize in helping local businesses like yours dominate their market through high-conversion landing pages, automated lead follow-ups, and reputation management.\n\nWould you be open to a quick 10-minute call this week? No pressure, just wanted to share a few ideas.\n\nBest,\n[YOUR NAME]\n[YOUR PHONE]\n[YOUR WEBSITE]",
        'instagramDM': (
            f"Hey! 👋 I came across {name} and liked what you guys are doing. "
            + (f"I noticed a couple of quick wins that could help get more customers from Google, specifically with {issue}." if signals
               else f"I'd love to share one specific strategy most {niche} businesses in {city} are missing right now.")
            + " Mind if I share a few ideas?"
        )
    }

def scrape_job(job_id, niche, city):
    update_job(job_id, 'running', 'Launching invisible browser...', 5)
    settings = get_settings()
    raw_leads = []
    
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(
                user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            )
            
            query = urllib.parse.quote(f'{niche} in {city}')
            url = f'https://www.google.com/maps/search/{query}'

            update_job(job_id, 'running', 'Searching Google Maps...', 15)
            page.goto(url, timeout=30000)
            
            try:
                page.wait_for_selector('div[role="feed"]', timeout=15000)
            except:
                # If no feed, maybe it found exactly one result or none
                pass
            
            # 1. Collect business links from the feed
            update_job(job_id, 'running', 'Collecting business links...', 25)
            links = set()
            for _ in range(3):
                new_links = page.evaluate(r'''() => {
                    let results = [];
                    document.querySelectorAll('a').forEach(a => {
                        if (a.href.includes('/maps/place/')) {
                            let name = a.getAttribute('aria-label') || '';
                            if (name) results.push({url: a.href, name: name});
                        }
                    });
                    return results;
                }''')
                for nl in new_links:
                    links.add((nl['url'], nl['name']))
                
                if len(links) >= 15: break
                page.evaluate('''( ) => { const f = document.querySelector('div[role="feed"]'); if(f) f.scrollBy(0, 5000); }''')
                page.wait_for_timeout(1000)

            biz_urls = list(links)[:20] # Limit to 20 for now
            update_job(job_id, 'running', f'Found {len(biz_urls)} businesses. Starting deep extraction...', 35)

            # 2. Visit each business page for accurate data
            for i, (u, b_name) in enumerate(biz_urls):
                pct = int(35 + (i / max(len(biz_urls), 1)) * 35)
                update_job(job_id, 'running', f'Extracting ({i+1}/{len(biz_urls)}): {b_name}...', pct)
                
                try:
                    p2 = browser.new_page(
                        user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                    )
                    p2.goto(u, timeout=20000)
                    # Wait for name header
                    p2.wait_for_selector('h1', timeout=10000)
                    p2.wait_for_timeout(1500) # Wait for ratings/reviews to render

                    data = p2.evaluate(r'''(name) => {
                        let rating = 0.0, reviews = 0, phone = '', website = '', category = '', address = '';
                        
                        // Contact Info & Metadata
                        document.querySelectorAll('button').forEach(btn => {
                            let aria = btn.getAttribute('aria-label') || '';
                            if (aria.startsWith('Phone:')) phone = aria.replace('Phone:','').trim();
                            if (aria.startsWith('Address:')) address = aria.replace('Address:','').trim();
                        });
                        document.querySelectorAll('a').forEach(a => {
                            let aria = a.getAttribute('aria-label') || '';
                            if (aria.startsWith('Website:')) website = aria.replace('Website:','').trim();
                        });
                        let catBtn = document.querySelector('button[jsaction*="category"]');
                        if (catBtn) category = catBtn.innerText.trim();

                        // Reviews & Ratings via Text Analysis
                        let texts = [];
                        document.querySelectorAll('[aria-label]').forEach(el => texts.push(el.getAttribute('aria-label')));
                        document.querySelectorAll('*').forEach(el => {
                            if (el.children.length === 0 && el.innerText) texts.push(el.innerText);
                        });

                        for (let s of texts) {
                            if (!s) continue;
                            s = s.trim();
                            if (s.toLowerCase().includes('stars') && s.toLowerCase().includes('review')) {
                                let m = s.match(/([\d\.]+)\s*stars?.*?\s([\d,]+)\s*review/i);
                                if (m) { rating = parseFloat(m[1]); reviews = parseInt(m[2].replace(/,/g,'')); }
                            } else if (s.toLowerCase().endsWith('reviews')) {
                                let m = s.match(/([\d,]+)\s*reviews?/i);
                                if (m && reviews === 0) reviews = parseInt(m[1].replace(/,/g,''));
                            } else if (s.toLowerCase().endsWith('stars') && rating === 0.0) {
                                let m = s.match(/([\d\.]+)\s*stars?/i);
                                if (m) rating = parseFloat(m[1]);
                            }
                        }
                        return {name, rating, reviews, phone, website, category, address};
                    }''', b_name)
                    
                    p2.close()
                    raw_leads.append(data)
                except Exception as ex:
                    print(f"Failed to extract {b_name}: {ex}")

            update_job(job_id, 'running', f'Extracted {len(raw_leads)} leads. Hunting for emails...', 70)
            
            # 3. Email Hunting (Sequential visiting)
            for i, data in enumerate(raw_leads):
                pct = int(70 + (i / max(len(raw_leads), 1)) * 25)
                update_job(job_id, 'running', f'Email hunter ({i+1}/{len(raw_leads)}): {data["name"]}...', pct)
                email = ''
                if data.get('website'):
                    web = data['website']
                    if not web.startswith('http'): web = 'http://' + web
                    try:
                        p3 = browser.new_page()
                        p3.goto(web, timeout=8000)
                        email = p3.evaluate(r'''() => {
                            let m = document.querySelector('a[href^="mailto:"]');
                            if(m) return m.href.replace('mailto:','').split('?')[0];
                            let match = document.body.innerText.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
                            return match ? match[1] : '';
                        }''')
                        p3.close()
                    except: pass
                data['email'] = email
                
            browser.close()

        # Process leads with scoring
        batch_id = str(uuid.uuid4())
        processed_leads = []
        min_score = int(settings.get('minScore', 1))

        for b in raw_leads:
            lead_id = str(uuid.uuid4()).replace('-', '')[:18]
            sig = detect_signals(b, settings)
            sc = score_lead(sig, b, settings)
            out = gen_outreach(b, sig, niche, city)
            lead = {
                'id': lead_id,
                **b,
                'signals': sig,
                'score': sc,
                'outreach': out,
                'status': 'new',
                'favorite': False,
                'userNotes': '',
                'tags': [],
                'niche': niche,
                'city': city,
                'batch_id': batch_id,
            }
            processed_leads.append(lead)

        # Persist to DB
        save_leads_bulk(processed_leads)
        qualified_count = sum(1 for l in processed_leads if l['score'] >= min_score)
        save_batch({
            'id': batch_id,
            'name': f'{niche} in {city}',
            'niche': niche,
            'city': city,
            'totalParsed': len(processed_leads),
            'qualified': qualified_count,
        })
        add_activity('⛏️', f'Mined <strong>{niche} in {city}</strong>: {len(processed_leads)} found, {qualified_count} qualified')

        update_job(job_id, 'complete', f'Done! Saved {len(processed_leads)} leads to database.', 100,
                   leads=[{'id': l['id'], 'name': l['name']} for l in processed_leads])

    except Exception as e:
        print(f'Fatal Scrape Error: {e}')
        update_job(job_id, 'error', 'Error during extraction', error=str(e))

# ─── HEALTH ──────────────────────────────────────────────────────────────────

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'version': '4.0'})

if __name__ == '__main__':
    app.run(port=3000, debug=False)
