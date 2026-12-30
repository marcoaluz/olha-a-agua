# fotografa cada ato das fases (js/atos.js) no jogo de verdade, com o painel, para conferir aviso, desenho e fim: python testes/atos.py <pasta das fotos> [fases, ex. 8,11] [largura x altura] [pt|en]
import os,sys,asyncio,http.server,threading,functools,json,re
from playwright.async_api import async_playwright
sys.dont_write_bytecode=True
SAI=sys.argv[1]; FASES=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else list(range(7,46)); W,H=[int(x) for x in (sys.argv[3] if len(sys.argv)>3 else '1280x720').split('x')]; LING=sys.argv[4] if len(sys.argv)>4 else 'pt'
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.makedirs(SAI,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
AJ=re.search(r"AJ=r'''(.*?)'''",open(os.path.join(RAIZ,'testes','fotos.py'),encoding='utf-8').read(),re.S).group(1)+r'''
var EV=[];{const o=Rua.prototype.diz;Rua.prototype.diz=function(t,x={}){if(t==='ato'||t==='onda'||t==='casal'||t==='golpe'||t==='clima'||t==='empurrou'||t==='muda'||t==='mudou'||t==='encomenda'||t==='tomate'||t==='gol'||t==='ouro'||t==='pisca'||t==='viu')EV.push([t+(x.k?'_'+x.k:'')+(x.q?'_'+x.q:'')+(x.quem&&t==='gol'?'_'+x.quem:'')+(x.mansa?'_mansa':'')+(x.est?'_'+x.est:'')+(x.n&&t!=='gol'&&t!=='ouro'?x.n:''),this.farol,+this.ft.toFixed(1),this.fase]);return o.call(this,t,x)}};
var ateEv=(n,vez,m=14000)=>{let g=0;const q=()=>EV.filter(e=>e[0]===n).length;while(q()<vez&&JG.tela==='dia'&&g++<m)corre(1,.7);return q()>=vez};
/* os últimos segundos vão no tempo real, para as faixas e os balõezinhos aparecerem como a pessoa vê */
var real=s=>new Promise(fim=>{const t0=performance.now();let n=0;const f=()=>{const q=Math.min(s,(performance.now()-t0)/1000);while(n<q*60){n++;corre(1,.7)}J.Cena.desenhar();q<s&&JG.tela==='dia'?setTimeout(f,16):fim()};f()});0;'''
# fase: [(nome da foto, evento, qual vez, segundos depois)]
QUANDO={7:[('onda1','onda_mansa',1,2.6),('onda2','onda',1,2)],8:[('avisa','ato_excursao_avisa',1,1),('comeca','ato_excursao_comeca',1,.6),('desce','ato_excursao_comeca',1,4),('acaba','ato_excursao_acaba',1,.8)],
 9:[('avisa','ato_casais_avisa',1,1),('casais','ato_casais_avisa',1,12),('fechou','casal',1,.25),('meio','ato_casais_meio',1,11)],10:[('sol','onda',1,2.2),('cedo','ato_virada_cedo',1,1.5),('avisa','ato_virada_avisa',1,1),('comeca','ato_virada_comeca',1,.5),('chove','ato_virada_comeca',1,8)],
 11:[('avisa','ato_bloco_avisa',1,1),('comeca','ato_bloco_comeca',1,.6),('passa','ato_bloco_comeca',1,8),('perto','ato_bloco_comeca',1,12),('sede','ato_bloco_sede',1,3),('ensaio','golpe_aviso',1,.8),('volta','ato_bloco_comeca',2,10)],12:[('avisa','ato_fogos_avisa',1,1),('conta3','ato_fogos_conta4',1,1.4),('virou','ato_fogos_comeca',1,.7),('festa','ato_fogos_comeca',1,2.6)],
 13:[('avisa','ato_pressa_avisa',1,1),('corre','ato_pressa_avisa',1,13),('fim','ato_pressa_fim',1,1)],14:[('avisa','ato_greve_avisa',1,1),('comeca','ato_greve_comeca',1,.7),('ponto','ato_greve_comeca',1,7),('volta','ato_greve_volta',1,2.6),('acaba','ato_greve_acaba',1,.8)],
 15:[('avisa','ato_muda_avisa',1,1),('pisca','muda',1,.8),('trocou','mudou',1,.35)],16:[('avisa','ato_atrasado_avisa',1,1),('corre','ato_atrasado_avisa',1,13),('casal','casal',1,.3)],
 17:[('avisa','ato_cheia_avisa',1,2.6),('comeca','ato_cheia_comeca',1,.7),('alagou','ato_cheia_comeca',1,8),('acaba','ato_cheia_acaba',1,1.2),('ensaio','golpe_aviso',1,.8),('volta','ato_cheia_volta',1,14)],18:[('avisa','ato_encomenda_avisa',1,1.2),('vale','ato_encomenda_avisa',1,12),('entregou','encomenda',1,.6)],
 19:[('avisa','ato_estreia_avisa',1,1),('tomate','tomate',1,1.6)],20:[('cedo','ato_seca_cedo',1,1.2),('avisa','ato_seca_avisa',1,1),('comeca','ato_seca_comeca',1,.7),('sol','ato_seca_comeca',1,7)],21:[('quebrado','ato_pegou_cedo',1,.7),('avisa','ato_pegou_avisa',1,1),('comeca','ato_pegou_comeca',1,.7),('passa','ato_pegou_comeca',1,8)],
 22:[('avisa','ato_tres_avisa',1,1),('tres','ato_tres_avisa',1,13),('meio','ato_tres_meio',1,11)],23:[('ensaio','golpe_aviso',1,.8),('avisa','ato_xepa_avisa',1,1),('comeca','ato_xepa_comeca',1,.8),('xepa','ato_xepa_comeca',1,7)],24:[('avisa','ato_rainha_avisa',1,1.2),('vale','ato_rainha_avisa',1,12),('coroa','encomenda',1,1)],
 25:[('avisa','ato_calma_avisa',1,1),('fim','ato_calma_comeca',1,1.2)],26:[('comeca','ato_emperra_comeca',1,.7),('preso','ato_emperra_comeca',1,8),('volta','ato_emperra_comeca',2,1)],
 27:[('avisa','ato_comboio_avisa',1,1),('comeca','ato_comboio_comeca',1,.8),('tres','ato_comboio_comeca',1,8),('acaba','ato_comboio_acaba',1,1)],28:[('avisa','ato_nevoa_avisa',1,1),('comeca','ato_nevoa_comeca',1,.8),('fechada','ato_nevoa_comeca',1,8),('viu','viu',1,.5),('abre','ato_nevoa_abre',1,1.5)],
 29:[('avisa','ato_familia_avisa',1,1),('familia','ato_familia_avisa',1,14),('ensaio','golpe_aviso',1,.8)],30:[('avisa','ato_ouro_avisa',1,1),('soa','ouro_avisa',1,.8),('comeca','ouro_comeca',1,1.2)],
 31:[('avisa','ato_radio_avisa',1,1),('perigo','ato_radio_perigo1',1,1.5),('gol','gol_casa',1,.7)],32:[('avisa','ato_portoes_avisa',1,1),('comeca','ato_portoes_comeca',1,.8),('passa','ato_portoes_comeca',1,9),('sede','ato_portoes_sede',1,4)],
 33:[('avisa','ato_refrao_avisa',1,1),('refrao','gol_refrao',1,.7)],34:[('avisa','ato_placar_avisa',1,1),('casa','gol_casa',1,.7),('visita','gol_visita',1,.7)],35:[('ensaio','golpe_aviso',1,.8),('penaltis','ato_empate_penaltis',1,1),('cobra','gol_errou',1,.7),('fim','gol_casa',3,.7)],
 36:[('avisa','ato_volta_avisa',1,1),('comeca','ato_volta_comeca',1,.8),('taca','ato_volta_comeca',1,9),('campeao','ato_volta_sede',1,1)],37:[('avisa','ato_turistas_avisa',1,1),('comeca','ato_turistas_comeca',1,.8),('espera','ato_turistas_comeca',1,9),('acaba','ato_turistas_acaba',1,1)],
 38:[('avisa','ato_quadrilha_avisa',1,1),('cobra','ato_quadrilha_cobra',1,.8),('mentira','ato_quadrilha_mentira',1,.8),('passa','ato_quadrilha_mentira',1,5)],39:[('avisa','ato_procissao_avisa',1,1),('passa','ato_procissao_comeca',1,11),('volta','ato_procissao_comeca',2,11)],
 40:[('viola','ato_musica_avisa',1,1),('rock','ato_musica_troca',2,2),('choro','ato_musica_troca',3,2)],41:[('avisa','ato_manha_avisa',1,1),('comeca','ato_manha_comeca',1,6),('ensaio','golpe_aviso',1,.8),('limpou','ato_manha_acaba',1,1.5)],
 42:[('avisa','ato_sino_avisa',1,1),('comeca','ato_sino_comeca',1,.8),('toca','ato_sino_toca4',1,1)],43:[('orla','ato_vorla_comeca',1,4),('centro','ato_vcentro_avisa',1,13),('feira','ato_vfeira_avisa',1,13),('bloco','ato_vbloco_comeca',1,9)],
 44:[('avisa','ato_pisca_avisa',1,1),('curto','pisca_curto',1,2.6),('longo','pisca_longo',1,2.6),('acaba','ato_pisca_acaba',1,1)],45:[('avisa','ato_farois_avisa',1,1),('acende','ato_farois_comeca',1,.8),('acesa','ato_farois_comeca',1,8)]}
async def main():
    http.server.ThreadingHTTPServer.request_queue_size=128;srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=RAIZ));threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':W,'height':H});pg.set_default_timeout(60000);pg.on('pageerror',lambda e:print('ERRO',e));pg.on('console',lambda m:m.type=='error' and '404' not in m.text and print('CONSOLE',m.text[:200]))
        await pg.add_init_script("window.PARADO=true;localStorage.setItem('olhaagua.v1',JSON.stringify({v:3,vagas:[null,null,null],lingua:'%s',graf:'alta'}));"%LING)
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html');await pg.wait_for_function('window.PRONTO===true',polling=250);await pg.evaluate("window.eval("+json.dumps(AJ)+")")
        for i in FASES:
            await pg.evaluate("(i)=>{EV.length=0;camp(i-1,{equip:{pes:2,roupa:2,caixa:2,cabeca:1,grito:1}});J.abrirFase(i-1);pula();}",i); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{SAI}/f{i}_0deposito.png')
            await pg.evaluate("()=>{clica('#bSug');clica('#bBora');roda(5);enche()}")
            for n,(nome,ev,vez,seg) in enumerate(QUANDO[i]):
                ok=await pg.evaluate("async([e,v,s])=>{const ok=ateEv(e,v);if(s>3)corre(Math.round((s-3)*60),.7);document.querySelectorAll('.pop').forEach(x=>x.remove());await real(Math.min(3,s));return ok&&JG.tela==='dia'}",[ev,vez,seg]); await pg.screenshot(path=f'{SAI}/f{i}_{n+1}{nome}.png')
                if not ok: print('NÃO ACONTECEU',i,nome)
            r=await pg.evaluate("()=>{let g=0;while(JG.tela==='dia'&&g++<14000)corre(1,.7);return [JG.tela,EV.filter(e=>!/conta|bate/.test(e[0])).map(e=>e.join(' '))]}"); await pg.wait_for_timeout(200); await pg.screenshot(path=f'{SAI}/f{i}_9balanco.png'); print(i,r[0],' | '.join(r[1]),flush=True)
        await b.close()
asyncio.run(main())
