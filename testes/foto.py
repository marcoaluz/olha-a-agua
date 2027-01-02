import sys,asyncio,http.server,threading,functools
from playwright.async_api import async_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
async def main(pag,sai,w,h,js):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))));threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':w,'height':h})
        pg.on('console',lambda m:print('CONSOLE',m.type,m.text[:400]) if m.type in('error','warning') and 'GPU stall' not in m.text and '404' not in m.text else None);pg.on('pageerror',lambda e:print('ERRO',str(e.stack)[:900]))
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/{pag}');await pg.wait_for_function('window.PRONTO===true',timeout=90000);await pg.wait_for_function("!document.getElementById('marca')",polling=250,timeout=90000)
        if js:print('js ->',await pg.evaluate(js))
        await pg.wait_for_timeout(300);await pg.screenshot(path=sai,type='jpeg',quality=88);await b.close()
if __name__=='__main__':
    a=sys.argv;asyncio.run(main(a[1],a[2],int(a[3]),int(a[4]),a[5] if len(a)>5 else ''))
