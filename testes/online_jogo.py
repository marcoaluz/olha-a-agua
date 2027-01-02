# Duas cópias inteiras do jogo, lado a lado, jogando pela Steam de mentira. python testes/online_jogo.py [duelo|dupla] [atraso ms] [perda 0 a 1] [pasta das fotos]
# Confere: sala, começo, compras, vendas, placar igual nos dois lados, três rodadas, revanche e queda. Precisa de Playwright com Chrome.
import asyncio,sys,json,http.server,threading,functools,os
from playwright.async_api import async_playwright
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));MODO=sys.argv[1] if len(sys.argv)>1 else 'duelo';ATRASO=int(sys.argv[2]) if len(sys.argv)>2 else 60;PERDA=float(sys.argv[3]) if len(sys.argv)>3 else .05;FOTOS=sys.argv[4] if len(sys.argv)>4 and sys.argv[4]!='--mem' else None
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        if s.path=='/dois.html':
            b=('<!doctype html><body style="margin:0;display:flex"><script src="/testes/steam_falsa.js"></script><script>var module={};</script><script src="/pc/sala.js"></script><script>'
             'const M=new SteamFalsa({atraso:%d,varia:%d,perda:%s});window.M=M;'
             'window.liga=(w,i)=>{const e=M.api("7656119800000000"+i,["Ana","Beto"][i]);const fn=[];let conv=null;const diz=x=>fn.forEach(f=>f(JSON.parse(JSON.stringify(x))));'
             'e.sala=new Sala(e.api,diz,{proto:1,versao:"3.0.0"});e.convite=s=>{conv=s;diz({t:"convite"})};setInterval(()=>e.fora||e.sala.passo(),8);w.E=e;'
             'w.NATIVO={ler:()=>"",salvar(){},tela(){},fechar(){},conquista(){},steam:{ouvir:f=>fn.push(f),manda:(t,g)=>e.sala.manda(t,g),pede:async(f,a,b)=>{switch(f){case "como":return{ok:true,eu:{id:e.id,nome:e.nome},convite:!!conv};case "criar":return void e.sala.criar(a,b);case "entrar":return void e.sala.entrar(a);case "aceitar":{const c=conv;conv=null;return c?void e.sala.entrar(c):null}case "recusar":conv=null;return;case "sair":return void e.sala.sair();case "comecou":return e.sala.comecou();case "convidar":return e.sala.convidar(a);case "amigos":return[...M.gente.values()].filter(g=>g!==e).map(g=>({id:g.id,nome:g.nome,aqui:true}));case "salas":return[...M.salas.values()].filter(s=>s.aberta).map(s=>({id:s.id,nome:s.d.nome}));case "ligacao":return{ping:%d}}}}}};'
             '</script><iframe name="a" src="/index.html?0" width="960" height="600"></iframe><iframe name="b" src="/index.html?1" width="960" height="600"></iframe>')%(ATRASO,ATRASO//2,PERDA,ATRASO*2)
            b=b.encode();s.send_response(200);s.send_header('Content-Type','text/html; charset=utf-8');s.send_header('Content-Length',str(len(b)));s.end_headers();s.wfile.write(b)
        else: super().do_GET()
RUINS=[]
def ok(n,v,x=''):
    print('ok   ' if v else 'FALHA',n,'' if v else x,flush=True)
    if not v: RUINS.append(n)
async def main():
    http.server.ThreadingHTTPServer.request_queue_size=128;srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']);pg=await b.new_page(viewport={'width':1920,'height':600});erros=[]
        pg.on('pageerror',lambda e:erros.append(str(e.stack)[:400]));pg.on('console',lambda m:erros.append(m.text[:200]) if 'compra que' in m.text else None)
        await pg.add_init_script("if(window!==parent){localStorage.setItem('olhaagua.v1',JSON.stringify({v:3,vagas:[null,null,null],lingua:'pt',graf:'baixa',som:false}));parent.liga(window,+location.search.slice(1));}")
        async def vigia():
            while True:
                await asyncio.sleep(10)
                try: print('  mem',await asyncio.wait_for(A.evaluate("[Math.round(performance.memory.usedJSHeapSize/1e6),Math.round(performance.memory.totalJSHeapSize/1e6),JOGO.Cena.ren.info.memory.geometries,JOGO.Cena.ren.info.memory.textures,document.querySelectorAll('*').length,JG.tela,JG.partida&&JG.partida.lugar].join(' ')"),5),flush=True)
                except Exception: pass
        if '--mem' in sys.argv: asyncio.create_task(vigia())
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/dois.html');A,B=pg.frame('a'),pg.frame('b')
        for f in (A,B): await f.wait_for_function('window.PRONTO===true',timeout=40000)
        for f in (A,B): await f.wait_for_function("!document.getElementById('marca')",polling=250,timeout=90000)
        async def foto(n):
            if FOTOS: await pg.screenshot(path=f'{FOTOS}/on_{MODO}_{n}.png')
        async def clica(f,t): await f.evaluate("t=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t&&b.getClientRects().length&&!b.disabled);if(!b)throw new Error('sem botão '+t);b.click()}",t)
        tela=lambda f:f.evaluate("JG.tela+' '+(document.querySelector('#painel h2')?.textContent||'')")
        await A.evaluate("Steam.tela('%s')"%MODO);await A.wait_for_timeout(500);await foto('1_porta');await clica(A,'Criar sala')
        await A.wait_for_function("[...document.querySelectorAll('#painel button')].some(b=>b.textContent==='Convidar')",timeout=8000);await foto('2_esperando');await clica(A,'Convidar')
        await A.wait_for_function("Steam.est&&Steam.est.estado==='ligada'&&Steam.dele",timeout=8000);await B.wait_for_function("Steam.est&&Steam.est.estado==='ligada'",timeout=8000);await A.wait_for_timeout(300);await foto('3_sala');ok('convite aceito e conectado',True)
        await clica(A,'Começar')
        for f in (A,B): await f.wait_for_function("JG.tela==='camelo'",timeout=8000)
        ok('personagens combinam',await A.evaluate("JSON.stringify(JG.partida.perfis.map(p=>p.quem))")==await B.evaluate("JSON.stringify(JG.partida.perfis.map(p=>p.quem))"));ok('são dois diferentes',await A.evaluate("new Set(JG.partida.perfis.map(p=>p.quem)).size===2"))
        await A.evaluate("window.J_info=()=>{const i=JOGO.Cena.ren.info;return[i.memory.geometries,i.memory.textures,i.programs.length]}")
        robo="""()=>{clearInterval(window.R);window.R=setInterval(()=>{if(JG.tela!=='dia')return;const r=JG.rua,v=JG.eu();if(r.fase!=='vermelho'&&!r.controla){if(!v._e||performance.now()-v._e>1500){v._e=performance.now();r.encher(v);}return;}if(v.gritos>0&&r.fase==='vermelho')r.gritar(v);if(v.esp>=1)r.usar(v,'esp');if(JG.partida&&JG.partida.modo==='dupla'&&Math.random()<.02)r.passar(v);const ja=(v.ids||v.fila.filter(q=>q.p).map(q=>q.p.id));if(ja.length<2){const l=r.todosPedidos().filter(p=>p.est==='espera'&&!ja.includes(p.id)&&v.j.mao.includes(p.item));l.sort((a,b)=>Math.hypot(a.car.x-v.x,a.car.z-v.z)-Math.hypot(b.car.x-v.x,b.car.z-v.z));if(l[0])r.tocar(v,l[0]);}},150);}"""
        for f in (A,B): await f.evaluate(robo)
        placar="JSON.stringify([JG.partida.total,JG.partida.rodada,JG.rua.v.map(v=>[v.tot.fat,v.tot.vendas,v.tot.passes])])"
        await B.evaluate("(()=>{const p=JG.partida.perfis[1];[...document.querySelectorAll('#pecas button')].find(b=>!b.disabled).click();window.gastou=260-p.dinheiro;})()")
        n=3 if MODO=='duelo' else 2;rodada=0
        for rodada in range(n):
            if os.environ.get('LUGAR'): await A.evaluate("l=>{JG.partida.lugar=l}",os.environ['LUGAR'])
            # a segunda rodada tem ato: a fase é a do ATO (o bloco, se não disser outra)
            ato=rodada==1 and await A.evaluate("n=>{const m=JG.partida,d=DIAS.find(d=>d.nome===n);m.lugar=MUNDOS[d.m].id;for(let s=1;s<4000;s++)if(diaDaRodada(m,s).nome===n){m.sem=s;return d.atos[0].t}return ''}",os.environ.get('ATO','Bloco na rua'))
            for f in (B,A): await f.evaluate("document.getElementById('bCam2').click()")
            for f in (A,B): await f.wait_for_function("JG.tela==='dia'",timeout=15000)
            if rodada==0:
                ok('anfitrião descontou a compra da visita',await A.evaluate("260-JG.partida.perfis[1].dinheiro")==await B.evaluate("window.gastou")and await B.evaluate("window.gastou")>0)
            ok(f'rodada {rodada+1}: mesma fase',await A.evaluate("JG.rua.dia.nome+JG.partida.lugar")==await B.evaluate("JG.rua.dia.nome+JG.partida.lugar"))
            await pg.wait_for_timeout(16000);
            carros="JSON.stringify([...JOGO.Cena.vivos].filter(([i,g])=>g.userData.tipoV).map(([i,g])=>[i,g.userData.tipoV+g.userData.semV]))"
            ca,cb=dict(json.loads(await A.evaluate(carros))),dict(json.loads(await B.evaluate(carros)));juntos=ca.keys()&cb.keys();ok(f'rodada {rodada+1}: mesmos carros nas duas telas',len(juntos)>3 and all(ca[i]==cb[i] for i in juntos),f'{len(juntos)} em comum')
            await foto(f'4_rodada{rodada+1}')
            await A.evaluate("JG.rua.farol=Math.max(JG.rua.farol,(JG.rua.dia.farois||9)-1),JG.rua.dia.pedagio&&(JG.rua.t=Math.max(JG.rua.t,JG.rua.dia.tempo-20))") # pula para o último sinal
            if ato:
                vale="!!(JG.rua.atos&&/desce|passa|cobra|sobe|espera/.test(JG.rua.atos.l[0].est)||JG.rua.todosPedidos().some(p=>p.par||p.x>1))"
                for f in (A,B): await f.wait_for_function(vale,timeout=60000)
                await pg.wait_for_timeout(3500);await foto('ato');est="JSON.stringify([JG.rua.dia.nome,JG.rua.turma.filter(g=>g.bloco).length,JG.rua.atos.l[0].t])"
                a,c=await A.evaluate(est),await B.evaluate(est);ok('o ato aparece igual nas duas telas',a==c,a+' x '+c)
            for f in (A,B): await f.wait_for_function("JG.tela==='balanco'",timeout=200000)
            a,c=await A.evaluate(placar),await B.evaluate(placar);ok(f'rodada {rodada+1}: placar igual',a==c,a+' x '+c);print('      ',a);print('       memória',await A.evaluate("Math.round(performance.memory.usedJSHeapSize/1e6)+' MB, '+JSON.stringify(J_info())"));await foto(f'5_fim{rodada+1}')
            if await A.evaluate("!!JG.partida.acabou"): break
            for f in (A,B): await clica(f,'Camelódromo')
        if await A.evaluate("!!JG.partida.acabou"):
            for f in (B,A): await clica(f,'Revanche')
            for f in (A,B): await f.evaluate("document.getElementById('bCam2').click()")
            for f in (A,B): await f.wait_for_function("JG.tela==='dia'",timeout=15000)
            ok('revanche começa',True)
        else:
            for f in (B,A): await f.evaluate("document.getElementById('bCam2').click()")
            for f in (A,B): await f.wait_for_function("JG.tela==='dia'",timeout=15000)
        await pg.wait_for_timeout(3000);await B.evaluate("E.cai(1500)")
        for f in (A,B): await f.wait_for_function("JG.tela==='balanco'",timeout=15000)
        ok('queda avisa os dois',await A.evaluate("document.querySelector('#balanco p').textContent")=='A conexão foi interrompida.',await A.evaluate("document.querySelector('#balanco p').textContent"));await foto('6_queda')
        await B.evaluate("E.fora=false");await clica(A,'Menu');await clica(B,'Voltar para a sala');await pg.wait_for_timeout(400);ok('volta ao menu e à sala',(await tela(A)).startswith('menu') and (await tela(B)).startswith('painel'),await tela(B))
        ok('nada preso',await pg.evaluate("!M.salas.size&&[...M.gente.values()].every(g=>g.sala.estado==='fora'&&!g.cs.size)"))
        ok('sem erro na página',not erros,erros[:3]);print('rede:',await pg.evaluate("JSON.stringify(M.foi)"));await b.close()
    print('tudo certo' if not RUINS else f'{len(RUINS)} falhas');sys.exit(1 if RUINS else 0)
asyncio.run(main())
