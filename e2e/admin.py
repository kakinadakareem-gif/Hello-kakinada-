"""Drives the real admin panel: two-step sign-in, moderation, money, categories, roles, and a WhatsApp campaign sent by the real worker (mock provider)."""
import sys, time
from playwright.sync_api import sync_playwright, expect
A='http://localhost:3001'; W='http://localhost:3000'; S='/tmp/shots/'; errs=[]; run=str(int(time.time()))[-5:]
with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':900}); p=c.new_page()
    p.on('pageerror',lambda e:errs.append(f'{p.url} {e}')); p.on('console',lambda m:errs.append(f'{p.url} {m.text}') if m.type=='error' and '401' not in m.text and '409' not in m.text and '422' not in m.text else None)
    p.goto(A+'/listings'); expect(p.get_by_role('heading',name='Admin sign-in')).to_be_visible(); p.get_by_label('Mobile number or email').fill('9000000099'); p.get_by_label('Password').fill('dev-admin-password'); p.get_by_role('button',name='Continue').click(); p.get_by_label('6-digit code').fill(p.locator('text=The code is').locator('strong').inner_text()); p.get_by_role('button',name='Sign in').click()
    # Moderate
    p.get_by_label('Status').select_option('PENDING'); row=p.get_by_role('button',name='Browser test house near the port').first; row.click(); p.screenshot(path=S+'a-review.png')
    p.get_by_role('button',name='Reject',exact=True).click(); expect(p.get_by_role('alert').first).to_contain_text('Tell the owner why'); p.get_by_role('button',name='Mark as verified').click(); p.get_by_role('button',name='Mark as verified').last.click(); expect(p.get_by_role('button',name='Remove Verified mark')).to_be_visible(); p.get_by_role('button',name='Approve').click(); expect(p.get_by_role('dialog')).to_have_count(0)
    g=p.request.get('http://localhost:4000/v1/listings?q=browser+test+house').json()['items'][0]; assert g['verified'] and g['premium']; time.sleep(1); assert p.request.get(W+f"/listing/{g['slug']}/").status==200
    for u in ['','listings','reviews','leads','users','payments','ads','whatsapp','contacts','categories','locations','plans','content','roles','settings','audit']:
        p.goto(f'{A}/{u}'); expect(p.get_by_role('heading',level=1).first).to_be_visible(); p.wait_for_timeout(350); assert p.locator('main [role=alert]').count()==0,u
        if u in('','whatsapp','settings','payments'): p.screenshot(path=S+f'a-{u or "home"}.png')
    # Category question reaches the public form's data
    p.goto(A+'/categories'); p.get_by_role('button',name='Gym',exact=True).click(); p.get_by_label('Extra questions on the listing form').fill('trainer | Trainer available | select | optional | Yes; No'); p.get_by_role('button',name='Save').click(); expect(p.get_by_role('dialog')).to_have_count(0); m=p.request.get('http://localhost:4000/v1/meta').json(); assert [x for x in m['categories'] if x['slug']=='gym'][0]['fields'][0]['options']==['Yes','No']
    # Site notice and privacy page
    p.goto(A+'/settings'); p.get_by_role('button',name='Edit Website notice and contact').click(); p.get_by_label('Notice bar').fill('Beware of fraud calls. We never ask for payment by phone.'); p.get_by_role('button',name='Save').click(); expect(p.get_by_role('dialog')).to_have_count(0)
    p.goto(A+'/content'); p.get_by_role('button',name='Add a page').click(); p.get_by_label('Title',exact=True).fill('Test page '+run); p.get_by_label('Address part').fill('test-page-'+run); p.get_by_label('Text (HTML)').fill('<h2>Hello</h2><p>Safe</p><script>window.bad=1</script><img src=x onerror="window.bad=1">'); p.get_by_label('Public').check(); p.get_by_role('button',name='Save').click(); expect(p.get_by_role('dialog')).to_have_count(0)
    w=c.new_page(); w.goto(W+f'/test-page-{run}/'); expect(w.get_by_text('Safe')).to_be_visible(); assert w.evaluate('window.bad')is None; w.close()
    # Import, then a campaign
    csv='phone,name,consent_categories,consent_evidence,consent_date\n'+'\n'.join(f'9{run}{i:04d},Person {i},'+('JOBS,Signed form,2026-10-01' if i<6 else ',,') for i in range(10)); p.goto(A+'/contacts'); p.get_by_role('button',name='Import').click(); p.get_by_label('CSV or Excel file').set_input_files({'name':'fair.csv','mimeType':'text/csv','buffer':csv.encode()}); p.get_by_label('Add to list').fill('Fair '+run); p.get_by_role('dialog').get_by_role('button',name='Import').click(); expect(p.get_by_text('10 added')).to_be_visible()
    p.goto(A+'/whatsapp'); p.get_by_role('button',name='Refresh from Meta').click(); p.get_by_role('button',name='New campaign').click(); p.get_by_label('Name (staff only)').fill('Jobs '+run); p.get_by_label('Template').select_option(label='weekly_jobs (en)'); p.get_by_label('Value for {{1}}').fill('{name}'); p.get_by_label('Value for {{2}}').fill('12 openings '+run); p.get_by_label('Fair '+run).check(); p.get_by_role('button',name='Check audience').click(); expect(p.get_by_text('6 people')).to_be_visible(); expect(p.get_by_text('4 have not agreed')).to_be_visible(); p.screenshot(path=S+'a-campaign.png'); p.get_by_role('button',name='Save draft').click()
    p.get_by_role('button',name='Ask for approval').click(); p.get_by_role('button',name='Approve and send').click(); p.get_by_role('dialog').get_by_role('button',name='Approve and send').click(); expect(p.get_by_text('Completed')).to_be_visible(timeout=30000); p.screenshot(path=S+'a-result.png')
    p.set_viewport_size({'width':390,'height':844}); p.goto(A+'/listings'); p.wait_for_timeout(500); assert p.evaluate('document.documentElement.scrollWidth')<=390
    b.close()
bad=[e for e in errs]; print('browser errors:',bad); sys.exit(bool(bad))
