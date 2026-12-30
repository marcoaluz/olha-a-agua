# fotografa as 45 fases para a prévia "Amanhã" do balanço: python3 testes/fotos.py [primeira] [ultima]
import os,sys,asyncio,http.server,threading,functools,json,io
from playwright.async_api import async_playwright
from PIL import Image
args=[int(x) for x in sys.argv[1:3]]; sys.argv=sys.argv[:1]
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
AJ=r'''var J=JOGO;var roda=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);J.atualizar(1/60)}};var clica=s=>{var b=[...document.querySelectorAll(s)].find(x=>x.offsetParent!==null&&!x.disabled);if(!b)throw Error("invisivel "+s+" tela "+JG.tela);b.click()};var pula=()=>{let g=0;while(!document.getElementById("conversa").hidden&&g++<9)clica("#pula")};var ate=(f,m=4000)=>{let g=0;while(JG.rua.fase!==f&&g++<m)roda(1)};var camp=(i,x={})=>{var d=DIAS[i];var lib=[],tr=[];for(let m=0;m<d.m;m++){lib.push(MUNDOS[m].hab);tr.push(chefeDe(m,"dinho"))}Object.assign(J.P,{eu:"dinho",fase:i,dinheiro:900,equip:{pes:1,roupa:1,caixa:1,cabeca:1,grito:1},hab:Object.fromEntries(lib.map(h=>[h,1])),libera:lib,trajes:tr,tem:{},vistos:{moto:1,mar:1,torcida:1},pago:null,fim:false},x)};var fase=(i,x)=>{camp(i,x);J.abrirFase(i);pula();clica("#bSug");clica("#bBora");roda(5)};var enche=()=>{for(let i=0;i<9;i++)JG.rua.encher(JG.eu())};var cer=null;var corre=(n,ia)=>{if(ia&&(!cer||cer.r!==JG.rua))cer=new Cerebro(JG.rua,JG.eu(),ia);var c=ia?cer:null;roda(n,()=>c&&JG.tela==="dia"&&c.passo(1/60))};'''
A,B=(args+[1,45])[:2] if len(args)==2 else (1,45); LISTA=[int(x) for x in os.environ['LISTA'].split(',')] if os.environ.get('LISTA') else range(A,B+1)
async def main():
    http.server.ThreadingHTTPServer.request_queue_size=128;srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=RAIZ));threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':960,'height':600});pg.set_default_timeout(200000);pg.on('pageerror',lambda e:print('ERRO',e))
        await pg.add_init_script("window.PARADO=true;localStorage.setItem('olhaagua.v1',JSON.stringify({v:3,vagas:[null,null,null],lingua:'pt',graf:'alta'}));")
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html');await pg.wait_for_function('window.PRONTO===true')
        await pg.evaluate("window.eval("+json.dumps(AJ)+")")
        await pg.add_style_tag(content='#hud,#medalha,#baloes,#faixa,#dica{display:none!important}')
        for i in LISTA:
            await pg.evaluate("(i)=>{fase(i-1,{equip:{pes:2,roupa:2,caixa:1,cabeca:1,grito:1}});enche();ate('vermelho');corre(DIAS[i-1].pedagio?620:430,.7);J.Cena.camera(99);J.atualizar(1/60);const c=J.Cena.cam;c.position.set(-1.2,6.6,9.5);c.fov=46;c.updateProjectionMatrix();c.lookAt(.2,[40,41].includes(i)?1.7:3.4,-14);c.updateMatrixWorld();J.Cena.desenhar()}",i)
            im=Image.open(io.BytesIO(await pg.screenshot(type='png'))).convert('RGB'); im.crop((40,70,850,526)).resize((640,360),Image.LANCZOS).save(f'{RAIZ}/fotos/fase{i}.jpg',quality=78,optimize=True,progressive=True); print(i,end=' ',flush=True)
        await b.close()
asyncio.run(main())
