"""Run after node build.mjs. Optional --live checks the public deployment."""
import json, sys, struct
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import urlopen
from urllib.robotparser import RobotFileParser
import xml.etree.ElementTree as ET

root = 'https://www.audexify.in/'
live = '--live' in sys.argv
@lru_cache(maxsize=None)
def get(path, private=False, offline=False):
    if live:
        with urlopen(root + path, timeout=45) as result:
            assert result.status == 200
            assert ('noindex' in result.headers.get('X-Robots-Tag','')) == (private or offline)
            if not path:
                assert result.geturl()==root
                for header in ('Strict-Transport-Security','Content-Security-Policy','Permissions-Policy','Referrer-Policy','X-Content-Type-Options','X-Frame-Options'):
                    assert result.headers.get(header), header
            if private:
                assert 'no-store' in result.headers['Cache-Control']
            return result.read()
    return Path('dist',path or 'index.html').read_bytes()

class Head(HTMLParser):
    def __init__(self,b):
        super().__init__()
        self.head, self.meta, self.links, self.text, self.title, self.ld = False, {}, {}, [], '', ''
        self.tag = ''
        self.feed(b.decode())
    def handle_starttag(self, tag, attrs):
        obj = dict(attrs)
        if tag == 'head': self.head = True
        self.tag = tag
        if self.head and tag == 'meta':
            self.meta[obj.get('name',obj.get('property'))] = obj.get('content')
        if self.head and tag == 'link':
            self.links.setdefault(obj['rel'],[]).append(obj['href'])
        if tag=='script' and obj.get('type')=='application/ld+json':
            self.tag='schema'
    def handle_endtag(self,tag):
        if tag == 'head': self.head = False
        self.tag=''
    def handle_data(self,s):
        if self.tag=='schema': self.ld+=s
        if self.tag=='title': self.title+=s
        if not self.head and self.tag not in ('script','style'): self.text.append(s)

assets=('landing.js','workspace.js','workspace.css','brand/disc.webp','brand/disc-small.webp','brand/400Regular.woff','brand/700Bold.woff')
if live:
    with ThreadPoolExecutor(max_workers=4) as pool:
        checks=[pool.submit(get,k) for k in ('','brand/wave.svg','brand/preview.png','brand/wave-512.png','brand/wave-32.png','robots.txt','sitemap.xml',*assets)]
        checks.extend([pool.submit(get,'player',True),pool.submit(get,'callback',True),pool.submit(get,'offline',offline=True)])
        for check in checks: check.result()
page=Head(get(''))
assert b"connect-src 'none'" in get('')
assert get('')==Path('dist/index.html').read_bytes()
assert page.meta['google-site-verification']=='YylrCKIPyS7R426qDt9W24Bc_OSTd35hJK5YEPvlpNg'
assert 'noindex' not in page.meta.get('robots','')
assert page.links['canonical']==[root] and page.meta['og:url']==root
assert page.title.startswith('Audexify') and page.meta['og:site_name']=='Audexify'
assert 'Audexify' in page.meta['description']
for prefix in ['og','twitter']:
    assert page.meta[prefix+':title']==page.title
    assert page.meta[prefix+':description']==page.meta['description']
    assert page.meta[prefix+':image']==root+'brand/preview.png'
assert page.meta['twitter:card']=='summary_large_image'
assert 'Audexify turns your Spotify listening history' in ''.join(page.text)
assert 'Extended streaming history' in ''.join(page.text)
site,app=json.loads(page.ld)['@graph']
assert site['@type']=='WebSite' and 'SoftwareApplication' in app['@type']
assert site['name']==app['name']=='Audexify' and app['url']==site['url']==root
assert site['about']['@id']==app['@id']
assert site['mentions']['logo']==app['image']==root+'brand/wave-512.png'
assert 'brand/wave.svg' in page.links['icon']
assert ET.fromstring(get('brand/wave.svg')).tag.endswith('svg')
for name,wh in [('preview',(1200,630)),('wave-512',(512,512)),('wave-32',(32,32))]:
    raw=get('brand/'+name+'.png')
    assert raw.startswith(b'\x89PNG') and struct.unpack('>II',raw[16:24])==wh
robots=RobotFileParser()
robots.parse(get('robots.txt').decode().splitlines())
assert robots.site_maps()==[root+'sitemap.xml'] and robots.can_fetch('Googlebot',root)
xml=ET.fromstring(get('sitemap.xml'))
assert [item.text for item in xml.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]==[root,root+'privacy',root+'terms']
headers={row['source']:{h['key']:h['value'] for h in row['headers']} for row in json.loads(Path('vercel.json').read_text())['headers']}
for path in ('player','callback'):
    assert robots.can_fetch('Googlebot',root+path) # Crawlers need to see noindex.
    raw=get(path if live else path+'.html',True)
    assert b'name="robots" content="noindex,' in raw
    for suffix in ('','.html'):
        row=headers['/'+path+suffix]
        assert 'noindex' in row['X-Robots-Tag'] and 'no-store' in row['Cache-Control']
standalone = Head(get('offline' if live else 'offline.html',offline=True))
assert 'noindex' in standalone.meta['robots']
assert 'aggregateRating' not in app and 'review' not in app
assert all('noindex' in headers[path]['X-Robots-Tag'] for path in ['/offline','/offline.html'])
for path in assets:
    data = get(path)
    assert data == Path('dist',path).read_bytes() and len(data)>1000
print('PASS', 'production' if live else 'build', 'verification tag, static text, schema, canonical, social cards, icons, robots, sitemap and private routes')
