# Filma o trailer quadro a quadro. python ferramentas/trailer/filmar.py <ffmpeg> <pasta de trabalho> <pt|en> [--prova [de quantos em quantos quadros]] [tomadas, ex. 0,3,5]
# Precisa de Playwright com o Chrome instalado. Depois de filmar tudo: python ferramentas/trailer/montar.py
import asyncio,sys,json,re,http.server,threading,functools,subprocess,base64,io,os
from playwright.async_api import async_playwright
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..')).replace('\\','/');FF,S,LING=sys.argv[1:4];resto=sys.argv[4:]
prova=0
if '--prova' in resto: i=resto.index('--prova');prova=int(resto[i+1]) if len(resto)>i+1 and resto[i+1].isdigit() and ',' not in resto[i+1] else 14;resto=resto[:i]+resto[i+2:]
quais=[int(x) for x in resto[0].split(',')] if resto else None
AJ=re.search(r"AJ=r'''(.*?)'''",open(R+'/testes/fotos.py',encoding='utf-8').read(),re.S).group(1)
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
async def main():
    http.server.ThreadingHTTPServer.request_queue_size=128 # com a fila de 5, um arquivo do jogo as vezes nao chegava
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1920,'height':1080});pg.on('pageerror',lambda e:print('ERRO',str(e.stack)[:500]))
        await pg.add_init_script("window.PARADO=true;window.LING='%s';localStorage.setItem('olhaagua.v1',JSON.stringify({v:3,vagas:[null,null,null],lingua:'%s',graf:'alta'}));"%(LING,LING))
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html');await pg.wait_for_function('window.PRONTO===true',timeout=30000)
        await pg.evaluate("window.eval("+json.dumps(AJ)+")");await pg.evaluate("window.eval("+json.dumps(open(os.path.dirname(os.path.abspath(__file__))+'/tomadas.js',encoding='utf-8').read())+")")
        c=await pg.context.new_cdp_session(pg); n=await pg.evaluate("TOMADAS.length")
        async def foto(q=95): return base64.b64decode((await c.send('Page.captureScreenshot',{'format':'jpeg','quality':q,'optimizeForSpeed':True}))['data'])
        for i in quais or range(n):
            try: N=await pg.evaluate(f"prepara({i})")
            except Exception as e: print('tomada',i,'falhou',str(e)[:400],flush=True);continue
            nome=await pg.evaluate(f"TOMADAS[{i}].n")
            if prova:
                from PIL import Image
                L=[]
                for q in range(N):
                    m=q%prova==prova//2; await pg.evaluate(f"filma({q},{str(m).lower()})")
                    if m: L.append(Image.open(io.BytesIO(await foto(85))).resize((480,270)))
                M=Image.new('RGB',(1920,270*((len(L)+3)//4)))
                for k,x in enumerate(L): M.paste(x,(k%4*480,k//4*270))
                M.save(f'{S}/prova{i:02d}.jpg',quality=82)
            else:
                f=subprocess.Popen([FF,'-y','-v','error','-f','mjpeg','-r','60','-i','-','-c:v','libx264','-preset','veryfast','-crf','12','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',f'{S}/{LING}{i:02d}.mp4'],stdin=subprocess.PIPE)
                for q in range(N): await pg.evaluate(f"filma({q},true)"); f.stdin.write(await foto())
                f.stdin.close(); f.wait()
            json.dump(await pg.evaluate("pegaSons()"),open(f'{S}/{LING}{i:02d}.json','w')); print(i,nome,N,'ok',flush=True)
        await b.close()
asyncio.run(main())
