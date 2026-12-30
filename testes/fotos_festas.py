# fotografa as 7 festas: python3 testes/fotos_festas.py [1 a 7 ...]
import sys,asyncio,http.server,threading,functools,io,os
from playwright.async_api import async_playwright
from PIL import Image
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
async def main(L):
    http.server.ThreadingHTTPServer.request_queue_size=128;srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=RAIZ));threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':960,'height':600});pg.set_default_timeout(200000);pg.on('pageerror',lambda e:print('ERRO',e))
        await pg.add_init_script("window.PARADO=true;localStorage.setItem('olhaagua.v1',JSON.stringify({v:3,vagas:[null,null,null],lingua:'pt',graf:'alta'}));")
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html');await pg.wait_for_function('window.PRONTO===true')
        await pg.add_style_tag(content='#hud,#medalha,#baloes,#faixa,#dica,.folha,.pops{display:none!important}')
        for i in L:
            await pg.evaluate("""(i)=>{const f=FESTAS[i-1];Object.assign(P,{eu:['dinho','nanda','julia','cleide','leo','zeca','keila'][i-1],fase:44,equip:{pes:2,roupa:2,caixa:1,cabeca:1,grito:1},estrelas:{[f.i]:0}});JOGO.abrirFesta(i-1);[...document.querySelectorAll('#painel .b')].pop().click();const J=JOGO,r=()=>J.JG.rua,v=r().v[0];
              J.JG.cerebros.push(new Cerebro(r(),v,.8));let n=0;while(r().fase!=='vermelho'&&n++<4000)J.atualizar(1/60);const T=f.pedagio?620:f.goleada?500:430;for(let k=0;k<T;k++)J.atualizar(1/60);if(f.goleada){r().gol();for(let k=0;k<40;k++)J.atualizar(1/60)}
              J.Cena.camera(99);const c=J.Cena.cam;c.position.set(-1.2,6.6,9.5);c.fov=46;c.updateProjectionMatrix();c.lookAt(.2,3.4,-14);c.updateMatrixWorld();J.Cena.desenhar()}""",i)
            im=Image.open(io.BytesIO(await pg.screenshot(type='png'))).convert('RGB');im.crop((40,70,850,526)).resize((640,360),Image.LANCZOS).save(f'{RAIZ}/fotos/festa{i}.jpg',quality=78,optimize=True,progressive=True);print(i,end=' ',flush=True)
        await b.close()
asyncio.run(main([int(x) for x in sys.argv[1:]] or range(1,8)))
