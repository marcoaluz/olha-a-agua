# Junta as tomadas filmadas, toca os efeitos do próprio jogo no momento certo e mistura com a trilha.
# python ferramentas/trailer/montar.py <ffmpeg> <pasta de trabalho> <pt|en> <video de saida.mp4>
import asyncio,sys,json,http.server,threading,functools,subprocess,base64,os,re
from playwright.async_api import async_playwright
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..')).replace('\\','/');FF,S,LING,SAIDA=sys.argv[1:5]
if os.path.exists(SAIDA) and '--troca' not in sys.argv: sys.exit('ja existe: '+SAIDA+' (use --troca para refazer)')
BATIDA=60/130;ACAO=72*BATIDA;TITULO=9.5;TOTAL=ACAO+TITULO
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
TOCA='''async ({L,dur})=>{
  const c=new OfflineAudioContext(2,Math.ceil(dur*48000),48000);Object.defineProperty(c,'state',{get:()=>'running'});
  const s=new Som();s.iniciar(c);s.volumes({volM:0,volE:1,volV:1,volA:0});
  const G=new Map();for(const [t,m,a] of L){const k=Math.max(0,Math.round(t*375)/375);if(k<dur-.05)(G.get(k)||G.set(k,[]).get(k)).push([m,a]);}
  const roda=l=>{for(const [m,a] of l)try{s.tF=0;if(m==='fregues')s.tF=-1e9;s[m](...a);}catch(e){console.log('som',m,e.message)}};
  for(const [t,l] of G)if(t<=0)roda(l);else c.suspend(t).then(()=>{roda(l);c.resume();});
  const b=await c.startRendering(),n=b.length,o=new Int16Array(n*2),e=b.getChannelData(0),d=b.getChannelData(1);
  for(let i=0;i<n;i++){o[i*2]=Math.max(-1,Math.min(1,e[i]))*32767;o[i*2+1]=Math.max(-1,Math.min(1,d[i]))*32767;}
  const u=new Uint8Array(o.buffer);let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(t);}'''
def ff(*a):
    r=subprocess.run([FF,'-y','-hide_banner',*a],capture_output=True,text=True,encoding='utf-8',errors='replace')
    if r.returncode: sys.exit(r.stderr[-1500:])
    return r.stderr
async def efeitos():
    http.server.ThreadingHTTPServer.request_queue_size=128 # com a fila de 5, um arquivo do jogo as vezes nao chegava
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome');pg=await b.new_page();pg.on('console',lambda m:print(m.text) if m.text.startswith('som') else 0)
        await pg.add_init_script("window.PARADO=true");pg.on('requestfailed',lambda r:print('nao carregou',r.url,r.failure));pg.on('pageerror',lambda e:print('ERRO',e))
        for vez in range(3): # de vez em quando o jogo nao abre aqui (provavel: a fila do servidor, acima): tenta de novo e diz o que falhou
            try: await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html');await pg.wait_for_function('window.PRONTO===true',timeout=30000,polling=250);break
            except Exception as e:
                print('o jogo nao abriu, tentativa',vez+1,flush=True)
                if vez==2: raise
        # as tomadas dizem os sons marcados à mão; os do jogo foram anotados na filmagem
        await pg.evaluate("window.eval("+json.dumps(open(os.path.dirname(os.path.abspath(__file__))+'/tomadas.js',encoding='utf-8').read())+")")
        mao=await pg.evaluate("TOMADAS.map((t,i)=>t.sons.map(([b,e,o])=>[INICIO[i]/60+(t.titulo?b:b*60/130),'efeito',[e,o||{}]]))")
        L=[]
        for i,m in enumerate(mao):
            jogo=json.load(open(f'{S}/{LING}{i:02d}.json'));L+=jogo
            L+=[x for x in m if not any(g[2] and g[2][0]==x[2][0] and abs(g[0]-x[0])<.15 for g in jogo)]
        L.sort(key=lambda x:x[0]);r=await pg.evaluate(TOCA,{'L':L,'dur':TOTAL});await b.close();print(len(L),'sons');return base64.b64decode(r)
open(f'{S}/fx_{LING}.raw','wb').write(asyncio.run(efeitos()))
n=18;open(f'{S}/lista_{LING}.txt','w').write(''.join(f"file '{LING}{i:02d}.mp4'\n" for i in range(n)))
MIX=(f"[0:a]atrim=14.065:{14.065+ACAO+.35},asetpts=PTS-STARTPTS,afade=t=out:st={ACAO-.02}:d=0.3[a];"
 f"[1:a]atrim=0.299:{.299+TITULO},asetpts=PTS-STARTPTS,volume=1.15,afade=t=out:st={TITULO-2}:d=1.9,adelay={ACAO*1000:.0f}:all=1[b];"
 f"[a][b]amix=2:normalize=0:duration=longest[m];[2:a]asplit[f][fs];[m][fs]sidechaincompress=threshold=0.16:ratio=3:attack=6:release=260[md];"
 f"[3:a]atrim=0:{TOTAL},volume=0.22,afade=t=out:st={TOTAL-2}:d=1.9[r];[md]volume=0.85[mv];[f]volume=0.8[fv];[mv][fv][r]amix=3:normalize=0:duration=first,apad,atrim=0:{TOTAL}")
E=['-i',R+'/musica/duelo.mp3','-i',R+'/musica/menu.mp3','-f','s16le','-ar','48000','-ac','2','-i',f'{S}/fx_{LING}.raw','-stream_loop','-1','-i',R+'/ambiente/avenida.mp3']
lufs=lambda t:float(re.findall(r'I:\s+(-?[\d.]+) LUFS',t)[-1])
g=-13-lufs(ff(*E,'-filter_complex',MIX+',ebur128','-f','null','-'));print('ganho',round(g,1))
FIM=f",volume={g+.6}dB,aresample=192000,alimiter=limit=0.84:attack=3:release=60:level=0,aresample=48000[s]"
ff(*E,'-filter_complex',MIX+FIM,'-map','[s]',f'{S}/mix_{LING}.wav')
ff('-f','concat','-i',f'{S}/lista_{LING}.txt','-i',f'{S}/mix_{LING}.wav','-map','0:v','-map','1:a','-c:v','libx264','-preset','slow','-crf','17','-maxrate','28M','-bufsize','40M','-profile:v','high','-pix_fmt','yuv420p','-r','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','320k','-movflags','+faststart',SAIDA)
print(re.search(r'Duration.*',ff('-i',SAIDA,'-f','null','-')).group(0));t=ff('-i',SAIDA,'-af','ebur128=peak=true','-vn','-f','null','-');print(lufs(t),'LUFS',re.findall(r'Peak:\s+(\S+)',t)[-1],'dB de pico')
