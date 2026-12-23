import json,re,random,math,collections,os
from ger import out as G
R=random.Random(147)
B=[]
sim=json.load(open('fontes/sim.json'))
P={ # correções por mudança legislativa conferida em 22/12/2026
 'adu-s039':dict(a=['dez dias, contados da ciência.','vinte dias úteis, contados da intimação.','trinta dias corridos, contados da intimação.','quinze dias úteis, contados da ciência.','sessenta dias, contados da ciência.'],g=1,c='Decreto 70.235/1972, art. 15, com a redação da LC 227/2026: a impugnação passou de trinta dias corridos para vinte dias úteis.'),
 'tri-s085':dict(c='Art. 14 do Decreto 70.235/1972 e art. 151, III, do CTN. Desde a LC 227/2026, o prazo é de vinte dias úteis da intimação (antes, trinta dias corridos).')}
corr=0
for q in sim:
    if q['id'] in P: q.update(P[q['id']]);corr+=1
    if q['id']=='leg-s006':
        q['e']=q['e'].replace('15%','17,5%');q['a'][2]='R$ 14.000.';q['c']='17,5% × 80.000 = 14.000. A LC 224/2025 elevou o IRRF sobre JCP de 15% para 17,5%. '+q['c'].split('12.000. ')[1];corr+=1
    if q['id']=='leg-s007': q['c']=q['c'].replace('retenção de 15%','retenção de 17,5% (LC 224/2025)');corr+=1
    if q['id']=='leg-s002': q['c']+=' Cálculo pelo percentual básico, como pede o enunciado; desde a LC 224/2025, há acréscimo de 10% na presunção sobre a parcela da receita que exceder R$ 5 milhões no ano.';corr+=1
# código que veio colado na extração dos PDFs
COD={
 'dad-s022':'Considere os comandos de Git:\ngit init\ngit add relatorio.sql\ngit commit -m "versao inicial"\nApós a execução desses comandos em uma pasta vazia que contém o arquivo relatorio.sql, o resultado é',
 'dad-s026':'Considere as tabelas DECLARACAO(id, cpf, ano, imposto) e CONTRIBUINTE(cpf, nome, uf), e a consulta:\nSELECT c.uf, COUNT(*) AS qtd\nFROM declaracao d\nJOIN contribuinte c ON c.cpf = d.cpf\nWHERE d.ano = 2025\nGROUP BY c.uf\nHAVING COUNT(*) > 100\nORDER BY qtd DESC;\nO resultado exibe',
 'dad-s027':"Considere a consulta SQL:\nSELECT nome FROM contribuinte\nWHERE uf IN ('AM','PA') AND renda > 5000 OR uf = 'RR';\nEm relação à precedência dos operadores lógicos, a consulta retorna os contribuintes",
 'dad-s028':'Considere a tabela A, com os ids 1, 2 e 3, e a tabela B, com os ids 2 e 4. O resultado da consulta\nSELECT A.id FROM A LEFT JOIN B ON A.id = B.id\nWHERE B.id IS NULL\nretorna',
 'dad-s031':'Considere a seguinte instrução SQL:\nSELECT uf, SUM(valor) AS total, AVG(valor) AS media\nFROM lancamento\nGROUP BY uf;\nPara cada UF, são retornados',
 'dad-s036':'Considere o trecho em Python:\nvalores = [10, 20, 30, 40]\nresultado = [v * 2 for v in valores if v > 15]\nprint(resultado)\nO resultado impresso é',
 'dad-s037':'Considere o código em Python:\nd = {"AM": 3, "PA": 5}\nd["RR"] = d.get("RR", 0) + 2\nprint(sorted(d.items(), key=lambda x: x[1])[0])\nA saída é',
 'dad-s038':'Considere o código em Python, com a biblioteca pandas:\nimport pandas as pd\ndf = pd.DataFrame({"uf": ["AM", "AM", "PA"], "v": [10, 20, 30]})\nprint(df.groupby("uf")["v"].sum()["AM"])\nO valor impresso é',
 'dad-s039':'Considere o código em Python:\nx = [1, 2, 3]\ny = x\ny.append(4)\nprint(len(x))\nA saída é',
 'dad-s040':'Considere o código em R:\nv <- c(2, 4, 6, 8)\nmean(v[v > 3])\nO valor retornado é',
 'dad-s077':'Considere a tabela VENDAS(produto, valor) e a instrução SQL:\nSELECT produto, valor, RANK() OVER (ORDER BY valor DESC) AS posicao\nFROM vendas;\nA cláusula OVER, nessa consulta, tem a função de',
 'dad-s079':'Considere uma tabela PESSOA(id, nome, uf) com chave primária em id. A instrução SQL\nSELECT COUNT(DISTINCT uf) FROM pessoa;\nretorna'}
for q in sim:
    if q['id'] in COD: q['e']=COD[q['id']]
    if q['id']=='dad-s024': q['a']=[x.replace('–hard','--hard') for x in q['a']]
    if q['id']=='dad-s037': q['a']=[x.replace('‘',"'").replace('’',"'") for x in q['a']]
print('corrigidas',corr)
p22=json.load(open('fontes/p22.json'))
for q in p22:
    if q['g']<0: continue
    i=q['id']
    fx=lambda x:x.replace('\uf06d','μ').replace('\uf062','β').replace('\uf061','α').replace('\uf0b7','\n•').replace('\uf0a7','\n•').replace('\uf09f','\n•').replace('\n\n','\n').strip()
    q['e']=fx(q['e']);q['a']=[fx(x) for x in q['a']]
    if i=='rlm-pm34': q['e']=re.sub(r'média desconhecida\s+\S?\s*e variância','média desconhecida μ e variância',q['e']);q['e']=re.sub(r'confiança para\s+\S?\s*será','confiança para μ será',q['e'])
    if i=='dad-pm64': q['e']='Analise o código R a seguir.\nlista <- function(param) {\n  if (param > -3) {\n    temp <- param + lista(param - 3)\n    print(temp)\n  } else {\n    return(0)\n  }\n}\nlista(15)\nAssinale os valores exibidos pela execução desse código, na ordem.'
    if i=='dad-pm65': q['e']='Analise o código Python a seguir.\nL=[]\nfor x in range(10,1,-2):\n    L.append(x)\nprint(L[2:4])\nAssinale a opção que indica os valores exibidos na execução desse código.'
    if i=='dad-pm66': q['e']='Analise o código Python a seguir.\ndef xxx(a, b):\n    while b != 0:\n        a, b = b, a % b\n    return a\nprint(xxx(90,15))\nAssinale o resultado exibido na execução desse código.'
    if i=='dad-pm69': q['e']=q['e'].replace('a consulta a seguir: SELECT','a consulta a seguir:\nSELECT').replace('t1.B = NULL O número','t1.B = NULL\nO número')
    if i=='dad-pm70': q['e']='Num banco de dados relacional, considere uma tabela R, com duas colunas A e B, ambas do tipo string de caracteres, cuja instância é exibida a seguir.\nA │ B\nPedro │ João\nMaria │ Ida\nMaria │ Ida\nPedro │ João\nEdson │ Wilson\nEdson │ Maria\nNesse cenário, analise os comandos a seguir.\nI. DELETE FROM R WHERE EXISTS (SELECT * FROM R r1 WHERE R.A = r1.A and R.B = r1.B)\nII. DELETE FROM R WHERE EXISTS (SELECT * FROM R r1 WHERE R.A + R.B > r1.A + r1.B)\nIII. DELETE FROM R WHERE R.A + R.B in (SELECT A + B FROM R)\nAssinale a lista que contém o número de registros deletados em cada um dos comandos I, II e III, respectivamente, quando executados separadamente e usando a mesma instância inicial descrita.'
    q['c']='Gabarito oficial definitivo da FGV (prova de 19/03/2023, tipo 1). A questão reflete a legislação e as normas vigentes à época.'
    q.pop('n');B.append(q)
# pares
T=[];cur=None
for f in('pares1.txt','pares2.txt','pares3.txt'):
    for l in open('fontes/'+f):
        l=l.strip()
        if l[:1]=='@': m,t=l[1:].split('|');cur=(m,t,[]);T.append(cur)
        elif l: cur[2].append(l.split('||'))
def mk(m,o,tm,f,e,cert,errs,c,idd,shuffle=True):
    a=[cert]+errs; assert len(set(a))==5,(idd,a)
    R.shuffle(a);return dict(id=idd,m=m,o=o,tm=tm,f=f,e=e,a=a,g=a.index(cert),c=c)
ST=['Acerca do tema, assinale a afirmativa correta.','Assinale a afirmativa correta.','A respeito do assunto, é correto afirmar que','Assinale a opção que apresenta afirmação correta.']
SUB=['I','II','III']
def lab(s):
    s=[SUB[i] for i in s]
    return 'I, II e III.' if len(s)==3 else (s[0]+', apenas.' if len(s)==1 else ' e '.join(s)+', apenas.')
sub7=[(0,),(1,),(2,),(0,1),(0,2),(1,2),(0,1,2)]
for ti,(m,t,ps) in enumerate(T):
    tk=f'{m}-c{ti:02d}';n=len(ps);assert n==6
    low=re.sub(r'\s*\(.*?\)','',t) if m not in('dad',) else t
    frase={'':''}
    for i,(v,f,b) in enumerate(ps):
        js=[j for j in range(n) if j!=i];R.shuffle(js);js=js[:4]
        c=f'{b}\nAs demais estão incorretas:\n'+'\n'.join(f'• “{ps[j][1]}” — {ps[j][2]}' for j in js)
        B.append(mk(m,'c',t,tk,f'Sobre o tema “{t}”, assinale a afirmativa correta.',v,[ps[j][1] for j in js],c,f'{tk}a{i}'))
        js=[j for j in range(n) if j!=i];R.shuffle(js);js=js[:4]
        B.append(mk(m,'c',t,tk,f'Sobre o tema “{t}”, assinale a afirmativa INCORRETA.',f,[ps[j][0] for j in js],f'O correto é: {v[0].lower()+v[1:] if v.split()[0] in ("O","A","Os","As","É","Na","No") else v} {b}',f'{tk}b{i}'))
        for w,(txt,g) in enumerate(((v,0),(f,1))):
            B.append(dict(id=f'{tk}-v{i}{w}',m=m,o='v',tm=t,f=tk,e=txt,a=['Certo','Errado'],g=g,c=b if g==0 else f'O correto: {v} {b}'))
    seen=set();k=0
    while k<8:
        tr=tuple(sorted(R.sample(range(n),3)))
        s=sub7[(k+ti)%7]
        if (tr,s) in seen or sum(1 for x in seen if x[0]==tr)>=1: continue
        seen.add((tr,s));o=list(tr);R.shuffle(o)
        e=f'Considere as afirmações a seguir, sobre o tema “{t}”.\n'+'\n'.join(f'{SUB[z]}. {ps[j][0 if z in s else 1]}' for z,j in enumerate(o))+'\nEstá correto o que se afirma em'
        op=[x for x in sub7 if x!=s];R.shuffle(op);op=sorted(op[:4]+[s],key=sub7.index)
        c='\n'.join(f'{SUB[z]}. {"Correta" if z in s else "Incorreta"}. '+('' if z in s else ps[j][0]+' ')+ps[j][2] for z,j in enumerate(o))
        B.append(dict(id=f'{tk}i{k}',m=m,o='c',tm=t,f=tk,e=e,a=[lab(x) for x in op],g=op.index(s),c=c));k+=1
# português
T2=[];cur=None
for l in open('fontes/port.txt'):
    l=l.strip()
    if l[:1]=='@': cur=(l[1:],[]);T2.append(cur)
    elif l: cur[1].append(l.split('||'))
for ti,(t,ps) in enumerate(T2):
    for i,(v,f,b) in enumerate(ps):
        js=[j for j in range(len(ps)) if j!=i];R.shuffle(js);js=js[:4]
        B.append(mk('por','c',t,f'por-n{ti}','Assinale a frase inteiramente redigida de acordo com a norma-padrão da língua portuguesa.',v,[ps[j][1] for j in js],b+'\nCorreção das demais:\n'+'\n'.join(f'• {ps[j][0]} ({ps[j][2].rstrip(".")}.)' for j in js),f'por-n{ti}a{i}'))
        R.shuffle(js)
        B.append(mk('por','c',t,f'por-n{ti}','Assinale a frase que apresenta desvio em relação à norma-padrão da língua portuguesa.',f,[ps[j][0] for j in js],f'Redação adequada: “{v}” {b}',f'por-n{ti}b{i}'))
# inglês
V=[l.strip().split('|') for l in open('fontes/voc.txt') if l.strip()]
X={'comprehensive':['general'],'widespread':['considerable'],'significant':['general'],'misleading':['unclear'],'ambiguous':['deceptive'],'straightforward':['general'],'enhance':['encourage'],'foster':['improve'],'detect':['reveal','evaluate'],'disclose':['identify'],'predict':['reveal','evaluate','identify'],'assess':['identify'],'flaw':['disadvantage'],'drawback':['defect','load'],'outdated':[],'agreement':[],'incentive':[],'uphold':['impose'],'levy':['maintain'],'burden':['disadvantage']}
cls={'Although':1,'however':1,'Unlike':1,'Despite':1,'therefore':2,'thus':2,'because of':3,'in order to':4,'As long as':5,'unless':5,'while':6,'moreover':7}
for i,(pos,s,syn) in enumerate(V):
    w=re.search(r'\*\*(.+?)\*\*',s)[1]
    o=[(re.search(r'\*\*(.+?)\*\*',y[1])[1],y[2]) for y in V if y[0]==pos and y[1]!=s]
    o=[b for a,b in o if b not in X.get(w,[]) and not(pos=='conn' and cls[a]==cls[w])];R.shuffle(o)
    q=mk('ing','c','Vocabulary and connectives' if 0 else 'Vocabulário e conectores','ing-voc',f'In the sentence “{s.replace("**","")}”, the expression “{w}” is closest in meaning to',syn[0].lower()+syn[1:]+'.',[x[0].lower()+x[1:]+'.' for x in o[:4]],f'“{w}” ≈ “{syn}” in this context.',f'ing-w{i:02d}');B.append(q)
for ti,t in enumerate(json.load(open('fontes/textos.json'))):
    for i,(e,a,g,c) in enumerate(t['q']): B.append(dict(id=f'{t["m"]}-t{ti}{i}',m=t['m'],o='c',tm=t['tm'] if t['m']=='por' else 'Interpretação de texto',f=f'txt{ti}',t=t['t'],e=e,a=a,g=g,c=c))
for i,q in enumerate(G.values()): q['id']=f'{q["m"]}-g-{q["f"]}-{i}';B.append(q)
# classificação por assunto (TF-IDF contra os temas) das questões s e p
tok=lambda s:[w[:7] for w in re.findall(r'[a-zà-ú]{4,}',s.lower())]
stop=set(tok('para como sobre afirma correto segundo está este essa pela pelo mais quando entre não seus suas também empresa valor questão opção assinale considere afirmações apenas'))
docs=collections.defaultdict(list)
for q in B:
    if q['o'] in 'cgv' and 'tm' in q and q['m'] not in('por','ing'): docs[q['m'],q['tm']]+=tok(q['e']+' '+' '.join(q['a'])+' '+q['c']+' '+q['tm']*2)
def rx(q):
    s=q['e'].lower()
    if q['m']=='ing': return 'Interpretação de texto' if 't' in q else ('Vocabulário e conectores' if re.search(r'closest in meaning|word|expression|synonym|means|opposite',s) else 'Gramática contextualizada')
    if 't' in q: return 'Compreensão de texto'
    al=s+' '.join(q['a']).lower()+q['c'].lower()
    for k,v in(('crase','Crase'),('vírgula|pontua|dois-pontos|travess','Pontuação'),('concordância nominal','Concordância nominal'),('concord','Concordância verbal'),('regên|transitiv|rege ','Regência'),('próclise|ênclise|mesóclise|colocação','Colocação pronominal'),('acentua|ortogr|grafi|escrit[ao]s? corretamente','Ortografia e acentuação'),('subjuntivo|pretérito|tempo verbal|modo verbal','Emprego de tempos e modos verbais'),('conect|conjun|oração|subordin|coorden|sujeito|predicat|voz passiva','Sintaxe e conectores')):
        if re.search(k,al): return v
    return 'Semântica, coesão e reescrita'
df=collections.Counter()
for k,v in docs.items():
    for w in set(v): df[k[0],w]+=1
nt=collections.Counter(k[0] for k in docs)
vec={k:{w:(1+math.log(c))*math.log((nt[k[0]]+1)/df[k[0],w]) for w,c in collections.Counter(v).items() if w not in stop} for k,v in docs.items()}
nrm={k:math.sqrt(sum(x*x for x in v.values())) or 1 for k,v in vec.items()}
for q in sim: B.append(q)
o2=0
for q in B:
    if q['o'] not in 'sp': continue
    if q['m'] in('por','ing'): q['tm']=rx(q);continue
    ws=collections.Counter(tok(q['e']+' '+' '.join(q['a'])+' '+(q['c'] if q['o']=='s' else '')))
    sc=sorted(((sum(c*vec[k].get(w,0) for w,c in ws.items())/nrm[k],k[1]) for k in vec if k[0]==q['m']),reverse=True)
    if sc[0][0]<.9 or sc[0][0]<sc[1][0]*1.08: q['tm']='Outros tópicos do edital';o2+=1
    else: q['tm']=sc[0][1]
print('outros',o2)
ids=[q['id'] for q in B];assert len(ids)==len(set(ids))
for q in B:
    assert 0<=q['g']<len(q['a']) and all(x.strip() for x in q['a']) and q['e'] and len(set(q['a']))==len(q['a']),q
    q['a']=[x.strip() for x in q['a']]
os.makedirs('../dados',exist_ok=True)
for m in sorted({q['m'] for q in B}):
    L=[q for q in B if q['m']==m]
    open(f'../dados/q-{m}.json','w').write('[\n'+',\n'.join(json.dumps(q,ensure_ascii=False,separators=(',',':')) for q in L)+'\n]')
c=collections.Counter((q['m'],q['o']) for q in B)
for m in sorted({q['m'] for q in B}): print(m,{o:c[m,o] for o in 'spcgv'},'5alt',sum(c[m,o] for o in 'spcg'))
print('total 5 alt',sum(v for k,v in c.items() if k[1]!='v'),'C/E',sum(v for k,v in c.items() if k[1]=='v'))
print('letras',{o:[sum(1 for q in B if q['o']==o and q['g']==i) for i in range(5)] for o in 'spcg'})
