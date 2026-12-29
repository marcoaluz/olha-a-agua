# Imagens da página da Steam, tiradas do próprio jogo. python ferramentas/loja.py <pasta> <pt|en> [capturas] [capsulas] [conquistas] [programa] [--prova]
# capturas: 8 fotos de partida em 1920x1080 (uma por lugar e uma de dois jogadores); --prova mostra vários momentos de cada uma para escolher
# capsulas: todos os tamanhos da loja e da biblioteca · conquistas: ícones de 256 (colorido e cinza) e a lista nos dois idiomas · programa: refaz pc/icone.png e pc/icone.ico (só quando pedido). Precisa de Playwright com Chrome.
import asyncio,math,sys,json,re,http.server,threading,functools,io,os,base64
from playwright.async_api import async_playwright
from PIL import Image,ImageDraw
sys.stdout.reconfigure(encoding='utf-8')
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));SAI,LING=sys.argv[1:3];QUE=[a for a in sys.argv[3:] if not a.startswith('--')] or ['capturas','capsulas','conquistas'];PROVA='--prova' in sys.argv
AJ=re.search(r"AJ=r'''(.*?)'''",open(R+'/testes/fotos.py',encoding='utf-8').read(),re.S).group(1)
AJ+=r'''
var fixa=()=>{let s=7;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};Date.now=()=>1.7e12};  /* o mesmo sorteio sempre, para o momento escolhido se repetir */
var eqs={pes:2,roupa:2,caixa:2,cabeca:1,grito:1};
var campo=(m,k,eu,sinal)=>{fixa();camp(FASE_DE(m,k),{eu,equip:eqs});J.abrirFase(FASE_DE(m,k));pula();clica("#bSug");clica("#bBora");roda(5);enche();cer=null;for(let i=0;i<sinal;i++){ate('vermelho');if(i<sinal-1){corre(200,.8);let g=0;while(JG.rua.fase==='vermelho'&&g++<3000)corre(1,.8);enche()}}};
var doisJ=()=>{fixa();JG.modo='duo';JG.partida=J.novaPartida('local','dupla',[PERFIL('nanda',260),PERFIL('zeca',260)],'avenida');for(const p of JG.partida.perfis)p.equip={...eqs};J.entreRodadas();document.querySelectorAll('section').forEach(s=>s.hidden=true);J.iniciarRodada(9);roda(5);window.cs=JG.rua.v.map(v=>new Cerebro(JG.rua,v,.8,{amigo:true}));let g=0;while(JG.rua.fase!=='vermelho'&&g++<3000){for(const v of JG.rua.v)JG.rua.encher(v);roda(1)}};
var dois=n=>roda(n,()=>JG.tela==='dia'&&cs.forEach(c=>c.passo(1/60)));
'''
# lugar, fase do mundo, quem joga, em qual sinal, passos (60 por segundo) depois de fechar
CENAS=[('avenida',0,2,'dinho',2,390),('orla',1,1,'keila',2,900),('centro',2,3,'bira',2,240),('feira',3,3,'cleide',2,540),('pedagio',4,2,'julia',1,240),('estadio',5,1,'leo',2,765),('ladeira',6,3,'zeca',2,390),('dois_jogadores',None,0,'',1,390)]
LONGE=set()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
async def pagina(b,porta,w,h):
    pg=await b.new_page(viewport={'width':w,'height':h});pg.set_default_timeout(120000);pg.on('pageerror',lambda e:print('ERRO',str(e.stack)[:400]))
    await pg.add_init_script("window.PARADO=true;localStorage.setItem('olhaagua.v1',JSON.stringify({v:3,vagas:[null,null,null],lingua:'%s',graf:'alta',som:false}));"%LING)
    await pg.goto(f'http://127.0.0.1:{porta}/index.html');await pg.wait_for_function('window.PRONTO===true');await pg.evaluate("window.eval("+json.dumps(AJ)+")");return pg
async def capturas(b,porta):
    pg=await pagina(b,porta,1920,1080)
    for n,(nome,m,k,eu,sinal,t) in enumerate(CENAS,1):
        if n>1: await pg.close();pg=await pagina(b,porta,1920,1080)
        d=m is None;await pg.evaluate("doisJ()" if d else f"campo({m},{k},'{eu}',{sinal})");passo="dois" if d else "corre"
        momentos=range(90,960,75) if PROVA else [x for x in range(90,960,75) if x<t]+[t];feito=0;L=[]
        if not d and nome not in LONGE: await pg.evaluate("J.Cena.perto=true")
        await pg.wait_for_timeout(1500);await pg.evaluate("document.getElementById('dica').hidden=true")
        for q in momentos:
            await pg.evaluate(f"{passo}({q-feito}"+("" if d else ",.8")+");J.Cena.desenhar()");feito=q;im=Image.open(io.BytesIO(await pg.screenshot())).convert('RGB')
            if PROVA: L.append(im.resize((640,360)))
            elif q==t: im.save(f'{SAI}/captura_{n}_{nome}_{LING}.png',optimize=True)
        if PROVA:
            M=Image.new('RGB',(1920,360*((len(L)+2)//3)));[M.paste(x,(i%3*640,i//3*360)) for i,x in enumerate(L)];M.save(f'{SAI}/prova_{nome}.jpg',quality=80)
        print(nome,list(momentos),flush=True)
    await pg.close()
# nome, largura, altura, câmera, para onde olha, abertura, logo (esquerda, topo e tamanho da letra em % da altura, linhas), subtítulo
CAPS=[('cabecalho_header',920,430,(7.0,2.4,9.6),(3.4,2.15,-1),35,(3,7,30,2)),('pequena_small',462,174,(6.6,2.2,7.4),(2.5,1.75,-1),29,(3,5,44,2)),('principal_main',1232,706,(7.2,2.6,10.4),(3.9,2.7,-1),38,(4,6,23,2)),
 ('vertical',748,896,(5.6,2.0,11.6),(4.6,3.15,-1),42,(9,3,18.5,2)),('biblioteca_capsula',600,900,(5.6,2.0,11.9),(4.6,3.2,-1),45,(8,3,15.5,2)),('biblioteca_header',920,430,(7.0,2.4,9.6),(3.4,2.15,-1),35,(3,7,30,2)),
 ('biblioteca_hero',3840,1240,(7.0,2.4,9.8),(4.4,2.3,-1),34,None),('biblioteca_logo',1280,720,None,None,0,(6,10,33,2)),('fundo_pagina',1438,810,(7.6,4.6,14.2),(5.7,1.9,-1),48,None),('icone_app',184,184,None,None,0,None)]
LOGO="""(x,y,t,en,limpo)=>{const h=innerHeight/100;let e=document.getElementById('lg');if(!e){e=document.createElement('div');e.id='lg';document.documentElement.append(e)}
e.style.cssText=`position:fixed;z-index:9999;left:${x*innerWidth/100}px;top:${y*h}px;font:${t*h}px/1.02 Knewave;color:#e4002b;transform:rotate(-5deg);transform-origin:0 50%;letter-spacing:-.01em;white-space:nowrap;paint-order:stroke fill;-webkit-text-stroke:.13em #fff;filter:drop-shadow(.045em .05em 0 #0b4da2) drop-shadow(0 .03em .06em #0006)`;
e.innerHTML='Olha a<br>Água!'+(en?'<div style="font-size:.3em;line-height:1.5;color:#fff;-webkit-text-stroke:0;background:#0b4da2;display:table;padding:0 .5em .1em;margin-top:.5em;filter:none">Traffic Light Hustle</div>':'');}"""
def icone_sema(im): # Seu Semá sobre os raios amarelos, com a moldura vermelha do ícone do programa
    N=736;f=Image.new('RGBA',(N,N),'#ffd505');d=ImageDraw.Draw(f)
    for i in range(0,24,2): d.polygon([(N/2,N/2)]+[(N/2+N*math.cos(math.radians(g)),N/2+N*math.sin(math.radians(g))) for g in (i*15,i*15+15)],fill='#ffe45c')
    im=im.crop(im.getbbox());k=min(620/im.width,650/im.height);im=im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS);f.alpha_composite(im,((N-im.width)//2,714-im.height))
    m=Image.new('L',(N,N),255);ImageDraw.Draw(m).rounded_rectangle((30,30,N-31,N-31),90,fill=0);f.paste('#e4002b',(0,0),m);return f
async def programa(b,porta): # ícone do programa de Windows: o mesmo da loja, com os cantos transparentes
    f=icone_sema(await foto_sema(b,porta));m=Image.new('L',f.size,0);ImageDraw.Draw(m).rounded_rectangle((0,0,735,735),118,fill=255);f.putalpha(m);f.resize((512,512),Image.LANCZOS).save(R+'/pc/icone.png',optimize=True)
    f.resize((256,256),Image.LANCZOS).save(R+'/pc/icone.ico',sizes=[(t,t) for t in (16,32,48,64,128,256)],append_images=[f.resize((t,t),Image.LANCZOS) for t in (16,32,48,64,128)])
async def foto_sema(b,porta):
    pg=await pagina(b,porta,960,600);u=await pg.evaluate("Modelos.retrato('sema','normal',736)");await pg.close();return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
async def capsulas(b,porta):
    for nome,w,h,pos,olha,fov,lg in CAPS:
        if nome=='icone_app':
            icone_sema(await foto_sema(b,porta)).convert('RGB').resize((184,184),Image.LANCZOS).save(f'{SAI}/{nome}_184x184.jpg',quality=95,subsampling=0);continue
        z=2 if w<900 else 1;pg=await pagina(b,porta,w*z,h*z) # as pequenas saem do dobro do tamanho, para a borda ficar lisa
        await pg.add_style_tag(content='body>*:not(canvas){visibility:hidden!important}#lg{visibility:visible!important}')
        if pos: await pg.evaluate("([p,o,f,alto])=>{const PALCO={vertical:[[5.25,5.2,.05],[3.55,4.3,.15]],small:[[5.3,3.6,.05],[6.9,2.3,-.05]],principal:[[6.3,2.6,-.1],[3.6,1.9,.12]]}[alto]||[[6.75,3.4,-.05],[4.85,2.2,.1]];J.irMenu();roda(30);J.Cena.foco='video';J.Cena.palcoV=PALCO;J.Cena.camV={pos:p,olha:o,fov:f,corta:true};roda(20);J.Cena.pess.forEach((g,i)=>{g.userData.rosto('feliz')});J.Cena.desenhar()}",[pos,olha,fov,'vertical' if h>w else 'small' if w<500 else 'principal' if w==1232 else ''])
        else: await pg.add_style_tag(content='html,body{background:transparent!important}canvas{visibility:hidden!important}')
        if lg: await pg.evaluate(f"({LOGO})({lg[0]},{lg[1]},{lg[2]},{str(LING=='en' and w>500).lower()})")
        await pg.wait_for_timeout(300);im=Image.open(io.BytesIO(await pg.screenshot(omit_background=not pos)));im=(im.convert('RGB') if pos else im).resize((w,h),Image.LANCZOS)
        if nome=='biblioteca_logo': c=im.crop(im.getbbox());k=min(w/c.width,h/c.height);im=c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS);w,h=im.size
        im.save(f'{SAI}/{nome}_{w}x{h}_{LING}.png' if lg else f'{SAI}/{nome}_{w}x{h}.png',optimize=True);await pg.close();print(nome,flush=True)
async def conquistas(b,porta):
    global LING
    os.makedirs(SAI+'/conquistas',exist_ok=True);L={};era=LING
    for LING in ('pt','en'):
        pg=await pagina(b,porta,960,600);L[LING]=await pg.evaluate("(Telas.conquistas(()=>{}),CONQUISTAS.map((c,i)=>{const e=document.querySelectorAll('.conq>div')[i],n=e.querySelector('b').textContent;return [c.id,n,e.querySelector('b').parentElement.textContent.replace(n,'').trim(),c.ic]}))")
        if LING=='pt':
            for id,_,_,ic in L['pt']:
                u=await pg.evaluate(f"(async()=>{{const i=new Image();i.src=Modelos.icone('{ic}',256)||JG.ic('{ic}');await i.decode();const c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(i,0,0,256,256);return c.toDataURL()}})()");im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA');im.thumbnail((232,232))
                f=Image.new('RGBA',(256,256),'#ffd505');f.alpha_composite(im,((256-im.width)//2,(256-im.height)//2));f=f.convert('RGB');f.save(f'{SAI}/conquistas/{id}.jpg',quality=93);f.convert('L').point(lambda v:int(v*.62)).convert('RGB').save(f'{SAI}/conquistas/{id}_bloqueada.jpg',quality=93)
        await pg.close()
    LING=era;T='# Conquistas para cadastrar na Steamworks\n\nO **API Name** tem de ser igual à primeira coluna. Ícone colorido: `<id>.jpg`; antes de ganhar: `<id>_bloqueada.jpg`.\n\n| API Name | Nome | Descrição | Name | Description |\n|---|---|---|---|---|\n'
    T+=''.join(f'| `{a[0]}` | {a[1]} | {a[2]} | {e[1]} | {e[2]} |\n' for a,e in zip(L['pt'],L['en']));open(SAI+'/conquistas/LISTA.md','w',encoding='utf-8').write(T);print(len(L['pt']),'conquistas')
async def main():
    os.makedirs(SAI,exist_ok=True);http.server.ThreadingHTTPServer.request_queue_size=128;srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
        for q in QUE: await globals()[q](b,srv.server_port)
        await b.close()
if __name__=='__main__': asyncio.run(main())
