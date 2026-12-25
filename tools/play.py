"""Plays the whole game in a real browser, the way a careful player would, and saves screenshots.
Run: npm start, then: python3 tools/play.py [output folder]"""
import sys, os
from playwright.sync_api import sync_playwright
out = sys.argv[1] if len(sys.argv) > 1 else 'docs/screenshots'; os.makedirs(out, exist_ok=True)
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox']); pg = b.new_page(viewport={'width': 1280, 'height': 720})
    pg.on('pageerror', lambda e: errors.append(e.stack))
    pg.goto('http://localhost:8080/'); pg.wait_for_timeout(900)
    snap = lambda n: pg.screenshot(path=f'{out}/{n}.png')
    click = lambda name, exact=False: pg.get_by_role('button', name=name, exact=exact).first.click(timeout=40000)
    scene = lambda: pg.evaluate('moss.S.scene')
    def soft(name, exact=False):   # these buttons can vanish by themselves as the scene moves on
        try: pg.get_by_role('button', name=name, exact=exact).first.click(timeout=700)
        except Exception: pass
    def until(*names):
        for _ in range(900):
            s = scene()
            if s in names: return s
            if s == 'talk': pg.evaluate("moss.S.chars=999"); soft('Continue')
            elif s == 'train' and pg.get_by_role('button', name='Study faster').count(): soft('Study faster')
            elif s == 'train' and pg.get_by_role('button', name='He is ready').count(): soft('He is ready')
            elif s == 'night' and pg.evaluate("moss.S.phase==='ring'"): soft('Refuse' if pg.evaluate("moss.L.night[moss.S.i].v.mimic") else 'Let in')
            elif s == 'night' and pg.get_by_role('button', name='Faster', exact=True).count(): soft('Faster', True)
            pg.wait_for_timeout(60)
        raise SystemExit(f'stuck in {scene()} waiting for {names}: {errors[:2]}')
    snap('01-title'); click('Start: teach Moss')
    pg.wait_for_timeout(1500); snap('02-intro')
    for lv in range(5):
        if lv in (1, 2, 3):
            until('night'); pg.wait_for_timeout(1500); snap(f'{lv+1}a-night'); until('morning'); pg.wait_for_timeout(300); snap(f'{lv+1}b-xray')
            click('Find the forgeries' if lv == 3 else 'Fix the lesson book')
        if lv < 4:
            until('lesson')
            if lv < 3:
                snap(f'{lv+1}c-lesson-start')
                pick = pg.evaluate("""lv=>{const t=moss.L.tray.map((c,i)=>({i,m:c.v.mimic,r:c.v.hood==='red',f:c.v.folk}));
                  if(lv===0)return t.slice(0,8).map(c=>[c.i,c.m]); if(lv===1)return [...t.filter(c=>!c.m&&c.r).slice(0,3),...t.filter(c=>c.m&&!c.r).slice(0,3)].map(c=>[c.i,c.m]);
                  return t.filter(c=>c.f==='river').map(c=>[c.i,c.m]);}""", lv)
                for i, m in pick: click(f'Visitor {i+1}:'); click('Mimic' if m else 'Friend', True)
            else:
                for i in pg.evaluate("moss.L.book.map((c,i)=>c.forged?i:-1).filter(i=>i>=0)"): pg.locator('#buttons button[aria-label^="Page"]').nth(i).click()
            pg.wait_for_timeout(200); snap(f'{lv+1}d-lesson'); click('Teach'); pg.wait_for_timeout(900); snap(f'{lv+1}e-train')
        else:
            until('bell'); pg.wait_for_timeout(200); snap('5a-bell'); click('Nightfall')
            for _ in range(400):
                if scene() != 'night' or pg.evaluate("moss.S.phase==='ring'"): break
                pg.wait_for_timeout(60)
            snap('5b-ring')
        until('result'); pg.wait_for_timeout(1200); snap(f'{lv+1}f-result'); print(f'night {lv+1}:', pg.evaluate('moss.S.right'), 'of 12, before', pg.evaluate('moss.S.was'), 'after', pg.evaluate('moss.S.exam'))
        if pg.evaluate('moss.S.stars') == 0: click('Move on')
        else: click('What it means')
        pg.wait_for_timeout(200); snap(f'{lv+1}g-real'); click('Finish' if lv == 4 else 'On to night')
    pg.wait_for_timeout(300); snap('9-end'); b.close()
print('errors:', errors or 'none'); sys.exit(bool(errors))
