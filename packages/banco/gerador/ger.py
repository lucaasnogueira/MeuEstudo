import random,math,json,sqlite3,datetime as D,io,contextlib
from fractions import Fraction as Fr
from math import comb,factorial
R=random.Random(2027)
def br(v,d=None):
    if d is None: d=0 if abs(v-round(v))<1e-9 else 2
    s=f'{v:,.{d}f}'; return s.replace(',','X').replace('.',',').replace('X','.')
rs=lambda v:'R$ '+br(v)
pc=lambda v:(f'{v:.2f}'.rstrip('0').rstrip('.')).replace('.',',')+'%'
EMP=['Alfa Comércio','Boreal Indústria','Cia. Tapajós','Delta Serviços','Encontro das Águas S.A.','Farol Importadora','Cia. Guaraná','Horizonte Ltda.','Igarapé Têxtil','Jutaí Alimentos','Cia. Kappa','Lótus Componentes','Mirante Logística','Cia. Negro','Órbita Eletrônicos','Pioneira S.A.']
NOM=['Ana','Bruno','Carla','Davi','Elisa','Fábio','Helena','Igor','Joana','Marcos','Nair','Otávio','Paula','Renato','Sílvia','Tiago']
out={}
def add(mat,tema,fam,e,cert,dist,c,fmt=rs,sort=True):
    ops=[cert]
    for d in dist:
        if d is not None and all(fmt(d)!=fmt(o) for o in ops) and (not isinstance(d,(int,float)) or d>=0): ops.append(d)
    k=[1.1,.9,1.25,.8,1.5,.5,1.2,2]
    if isinstance(cert,(int,float,Fr)):
        for f in k:
            if len(ops)>=5: break
            d=cert*f
            if isinstance(cert,int): d=round(d)
            if all(fmt(d)!=fmt(o) for o in ops): ops.append(d)
        i=0
        while len(ops)<5:
            i+=1
            if all(fmt(cert+i)!=fmt(o) for o in ops): ops.append(cert+i)
    if len(ops)<5: return
    ops=ops[:5]
    if sort and isinstance(cert,(int,float,Fr)): ops.sort()
    else: R.shuffle(ops)
    a=[fmt(o) for o in ops]
    if len(set(a))<5: return
    key=(fam,e)
    if key in out: return
    out[key]=dict(m=mat,o='g',tm=tema,f=fam,e=e,a=a,g=a.index(fmt(cert)),c=c)
def rep(n):
    def w(fn):
        t=0;fam=fn.__name__
        while sum(1 for k in out if k[0]==fam)<n and t<n*12: t+=1; fn(fam)
        return fn
    return w
ch=R.choice; emp=lambda:ch(EMP)
# --- Contabilidade
@rep(22)
def deprec(f):
    vu=ch([5,8,10]);res=ch([5,10,20]);c=ch(range(6,40))*vu*1000;r=c*res//100;m=ch(range(3,34));mes=(c-r)/(vu*12)
    if m*mes%1: return
    e=f'A {emp()} adquiriu equipamento por {rs(c)}, com vida útil estimada de {vu} anos e valor residual equivalente a {res}% do custo. A empresa adota o método linear e o bem ficou disponível para uso no início do mês. Após {m} meses de uso, o valor contábil do equipamento será de'
    add('ctb','Depreciação e imobilizado',f,e,c-m*mes,[m*mes,c-m*c/(vu*12),c-r-m*mes,c-mes*12*vu/2],f'Valor depreciável: {rs(c-r)}. Quota mensal: {rs(c-r)} ÷ {vu*12} = {rs(mes)}. Depreciação acumulada em {m} meses: {rs(m*mes)}. Valor contábil: {rs(c)} − {rs(m*mes)} = {rs(c-m*mes)} (NBC TG 27).')
@rep(22)
def cmv(f):
    ei=ch(range(10,60))*1000;c=ch(range(60,200))*1000;fr=ch(range(2,9))*1000;dv=ch(range(1,8))*1000;ef=ch(range(8,50))*1000;v=ei+c+fr-dv-ef
    e=f'A {emp()} apresentou, no período: estoque inicial de {rs(ei)}; compras de {rs(c)}; fretes sobre compras de {rs(fr)}; devoluções de compras de {rs(dv)}; e estoque final de {rs(ef)}. Desconsiderando os tributos, o custo das mercadorias vendidas foi de'
    add('ctb','Operações com mercadorias',f,e,v,[v-fr,v+dv,v+2*dv,v-2*fr,ei+c-ef],f'CMV = estoque inicial + compras líquidas − estoque final. Compras líquidas: {rs(c)} + {rs(fr)} − {rs(dv)} = {rs(c+fr-dv)}. CMV: {rs(ei)} + {rs(c+fr-dv)} − {rs(ef)} = {rs(v)}.')
@rep(22)
def peps(f):
    q1,q2=ch(range(10,40))*10,ch(range(10,40))*10;p1=ch(range(10,30));p2=p1+ch(range(2,9));q=ch(range(q1//10+1,(q1+q2)//10))*10
    v=q1*p1+(q-q1)*p2;med=(q1*p1+q2*p2)/(q1+q2)
    e=f'No início do mês, a {emp()} tinha em estoque {q1} unidades de um produto, ao custo unitário de {rs(p1)}. Em seguida, comprou {q2} unidades a {rs(p2)} cada uma e, depois, vendeu {q} unidades. Pelo critério PEPS (primeiro que entra, primeiro que sai), o custo das mercadorias vendidas foi de'
    ue=q2*p2+(q-q2)*p1 if q>q2 else q*p2
    add('ctb','Avaliação de estoques',f,e,v,[ue,round(q*med,2),q*p1,q*p2],f'Saem primeiro as {q1} unidades mais antigas ({rs(q1*p1)}) e, depois, {q-q1} unidades da compra ({rs((q-q1)*p2)}). Total: {rs(v)}.')
@rep(20)
def mediap(f):
    q1,q2=ch(range(10,40))*10,ch(range(10,40))*10;p1=ch(range(10,30));p2=p1+ch(range(2,9));T=q1*p1+q2*p2
    if T%(q1+q2): return
    m=T//(q1+q2);q=ch(range(5,(q1+q2)//10))*10
    e=f'A {emp()} controla os estoques pela média ponderada móvel. Havia {q1} unidades a {rs(p1)} e foram compradas mais {q2} unidades a {rs(p2)}. Em seguida, foram vendidas {q} unidades. O saldo final do estoque é de'
    add('ctb','Avaliação de estoques',f,e,(q1+q2-q)*m,[q*m,(q1+q2-q)*p2,(q1+q2-q)*p1,T],f'Custo médio: {rs(T)} ÷ {q1+q2} = {rs(m)}. Restam {q1+q2-q} unidades × {rs(m)} = {rs((q1+q2-q)*m)}.')
@rep(22)
def dfc(f):
    l=ch(range(40,200))*1000;d=ch(range(5,30))*1000;cl=ch(range(2,25))*1000;es=ch(range(2,20))*1000;fo=ch(range(2,25))*1000;v=l+d-cl+es+fo
    e=f'No exercício, a {emp()} apurou lucro líquido de {rs(l)}, já deduzida depreciação de {rs(d)}. No período, a conta Clientes aumentou {rs(cl)}, a conta Estoques diminuiu {rs(es)} e a conta Fornecedores aumentou {rs(fo)}. Pelo método indireto, o caixa gerado pelas atividades operacionais foi de'
    add('ctb','Demonstração dos fluxos de caixa',f,e,v,[l-d-cl+es+fo,l+d+cl-es-fo,l+d-cl-es+fo,l-cl+es+fo],f'Lucro {rs(l)} + depreciação {rs(d)} − aumento de clientes {rs(cl)} + redução de estoques {rs(es)} + aumento de fornecedores {rs(fo)} = {rs(v)} (NBC TG 03).')
@rep(18)
def impair(f):
    vc=ch(range(100,400))*1000;vu=vc-ch(range(5,60))*1000;vj=vu-ch(range(2,40))*1000;cv=ch(range(1,8))*1000
    e=f'Um ativo da {emp()} tem valor contábil de {rs(vc)}. O valor justo é de {rs(vj)}, com despesas de venda de {rs(cv)}, e o valor em uso é de {rs(vu)}. A perda por desvalorização a reconhecer é de'
    add('ctb','Redução ao valor recuperável',f,e,vc-vu,[vc-vj+cv,vc-vj,vu-vj,vu-vj+cv],f'Valor recuperável é o maior entre o valor justo líquido de venda ({rs(vj-cv)}) e o valor em uso ({rs(vu)}). Perda: {rs(vc)} − {rs(vu)} = {rs(vc-vu)} (NBC TG 01).')
@rep(18)
def mep(f):
    p=ch([20,25,30,40]);l=ch(range(10,60))*10000;d=ch(range(1,8))*10000;i=ch(range(20,80))*10000;v=i+(l-d)*p//100
    if d>=l: return
    e=f'A {emp()} possui {p}% do capital de uma coligada, sobre a qual exerce influência significativa. O investimento, avaliado por equivalência patrimonial, tinha saldo de {rs(i)}. No ano, a coligada lucrou {rs(l)} e distribuiu dividendos de {rs(d)}. O saldo final do investimento é de'
    add('ctb','Equivalência patrimonial',f,e,v,[i+l*p//100,i+(l+d)*p//100,i+l-d,i],f'Equivalência: {p}% × {rs(l)} = {rs(l*p//100)}. Dividendos reduzem o investimento: {p}% × {rs(d)} = {rs(d*p//100)}. Saldo: {rs(v)} (NBC TG 18).')
@rep(18)
def reslegal(f):
    cap=ch(range(5,40))*100000;lim=cap//5;s=lim-ch(range(2,30))*1000;l=ch(range(20,90))*10000;v=min(l//20,lim-s)
    if s<0: return
    e=f'A {emp()} tem capital social de {rs(cap)} e saldo de reserva legal de {rs(s)}. No exercício, apurou lucro líquido de {rs(l)}, sem prejuízos acumulados. Considerando somente o limite relativo ao capital social, a parcela a destinar à reserva legal é de'
    add('ctb','Reservas e destinação do resultado',f,e,v,[l//20,lim-s,lim,l//10],f'5% do lucro: {rs(l//20)}. Limite de 20% do capital: {rs(lim)}; espaço disponível: {rs(lim-s)}. Destina-se o menor valor: {rs(v)} (Lei 6.404/1976, art. 193).')
@rep(18)
def seguro(f):
    m=ch([12,24]);p=ch(range(5,40))*m*100;k=ch(range(2,11));mes=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][12-k];v=p//m*k
    e=f'Em 1º de {mes}, a {emp()} pagou à vista {rs(p)} por apólice de seguro com vigência de {m} meses, a partir dessa data. No balanço de 31 de dezembro do mesmo ano, o total ainda registrado como despesa antecipada é de'
    add('ctb','Despesas e receitas antecipadas',f,e,p-v,[v,p,p-p//m*(k-1),p-p//m*(k+1)],f'Apropriação mensal: {rs(p//m)}. Até 31/12 decorreram {k} meses: {rs(v)} em despesa. Saldo a apropriar: {rs(p-v)}.')
@rep(18)
def dre(f):
    b=ch(range(200,900))*1000;dv=ch(range(2,20))*1000;i=ch(range(20,90))*1000;c=ch(range(60,int(b*.5/1000)))*1000;ds=ch(range(10,50))*1000;v=b-dv-i-c
    e=f'A {emp()} registrou: vendas brutas de {rs(b)}; devoluções de vendas de {rs(dv)}; tributos sobre vendas de {rs(i)}; custo das mercadorias vendidas de {rs(c)}; e despesas administrativas de {rs(ds)}. O lucro bruto do período foi de'
    add('ctb','Demonstração do resultado',f,e,v,[v-ds,b-c,v+dv,b-dv-i],f'Receita líquida: {rs(b-dv-i)}. Lucro bruto: {rs(b-dv-i)} − {rs(c)} = {rs(v)}. As despesas administrativas vêm depois do lucro bruto.')
# --- Legislação tributária
@rep(24)
def presum(f):
    a,p=ch([('venda de mercadorias',8),('prestação de serviços em geral',32)]);r=ch(range(4,25))*50000
    b=r*p//100;ad=max(0,b-60000)/10;v=b*.15+ad
    if ad==0 and R.random()<.7: return
    e=f'A {emp()}, tributada pelo lucro presumido, auferiu no trimestre receita bruta de {rs(r)}, decorrente exclusivamente de {a} (percentual de presunção de {p}%). Sem outras receitas e com receita anual inferior a R$ 5 milhões, o IRPJ devido no trimestre, com alíquota de 15% e adicional de 10% sobre a parcela da base que exceder R$ 60.000, é de'
    add('leg','IRPJ: cálculo no lucro presumido',f,e,v,[b*.15,b*.25,r*.15,b*.15+b*.1/2,b*.09],f'Base: {p}% × {rs(r)} = {rs(b)}. IRPJ: 15% = {rs(b*.15)}. Adicional: 10% × {rs(max(0,b-60000))} = {rs(ad)}. Total: {rs(v)} (Lei 9.249/1995, arts. 3º e 15).')
@rep(20)
def prej(f):
    l=ch(range(20,150))*10000;p=ch(range(10,200))*10000;v=l-min(p,l*3//10)
    e=f'No ano, a {emp()}, optante pelo lucro real anual, apurou lucro líquido ajustado, antes da compensação, de {rs(l)}. Ela possui prejuízos fiscais de exercícios anteriores de {rs(p)}. Compensado o máximo permitido, o lucro real será de'
    add('leg','IRPJ: compensação de prejuízos',f,e,v,[max(0,l-p),l*3//10,l,max(0,l-p*3//10)],f'Limite: 30% de {rs(l)} = {rs(l*3//10)}. Compensa-se {rs(min(p,l*3//10))}. Lucro real: {rs(v)} (Lei 9.065/1995, art. 15).')
@rep(20)
def pcnc(f):
    r=ch(range(10,90))*10000;i=ch(range(2,int(r*.7/10000)))*10000;v=(r-i)*.0925
    e=f'A {emp()}, sujeita ao regime não cumulativo, auferiu receita tributável de {rs(r)} no mês e adquiriu insumos com direito a crédito no valor de {rs(i)}. Com alíquotas de 1,65% (PIS/Pasep) e 7,6% (Cofins), o total das contribuições a recolher é de'
    add('leg','PIS/Pasep e Cofins: cálculo',f,e,v,[r*.0925,i*.0925,r*.0365,(r-i)*.0365],f'Débito: 9,25% × {rs(r)} = {rs(r*.0925)}. Crédito: 9,25% × {rs(i)} = {rs(i*.0925)}. A recolher: {rs(v)}.')
@rep(18)
def simples(f):
    al,pd,lo,hi=ch([(7.3,5940,181,360),(9.5,13860,361,720),(10.7,22500,721,1800)]);rb=ch(range(lo//10+1,hi//10+1))*10000;ef=(rb*al/100-pd)/rb;rm=ch(range(2,12))*10000;v=round(rm*ef,2)
    e=f'Uma empresa comercial optante pelo Simples Nacional acumulou, nos doze meses anteriores, receita bruta de {rs(rb)}, faixa com alíquota nominal de {pc(al)} e parcela a deduzir de {rs(pd)}. Se a receita do mês for de {rs(rm)}, o valor devido no regime será, aproximadamente, de'
    add('leg','Simples Nacional: cálculo',f,e,v,[rm*al/100,rm*al/100-pd if rm*al/100>pd else rm*.04,rm*.04,v*1.15,v*.85],f'Alíquota efetiva: ({rs(rb)} × {pc(al)} − {rs(pd)}) ÷ {rs(rb)} = {pc(ef*100)}, aproximadamente. Devido: {rs(rm)} × alíquota efetiva = {rs(v)} (LC 123/2006, art. 18, §1º-A).')
@rep(18)
def ibs(f):
    p=ch(range(10,90))*1000;c,i=ch([(8,17),(9,18),(10,16),(8,18)]);k=ch(range(3,9))*1000
    if k>=p: return
    t=c+i;v=(p-k)*t/100
    e=f'Em exemplo didático, com alíquotas hipotéticas de {c}% de CBS e {i}% de IBS, a {emp()} vende mercadoria por {rs(p)} (preço sem os tributos) e tem direito a créditos sobre aquisições de {rs(k)}, também sem os tributos e às mesmas alíquotas. Sem incidência de Imposto Seletivo, o total de IBS e CBS a recolher é de'
    add('leg','Reforma tributária: IBS e CBS',f,e,v,[p*t/100,p*t/(100+t),(p-k)*c/100,p*t/100+k*t/100],f'Cálculo por fora: débito de {t}% × {rs(p)} = {rs(p*t/100)}; crédito de {t}% × {rs(k)} = {rs(k*t/100)}. A recolher: {rs(v)}. IBS e CBS não integram a própria base (LC 214/2025, art. 12).')
@rep(14)
def jcp(f):
    j=ch(range(10,200))*2000;v=j*.175
    e=f'Em 2026, a {emp()} creditou a sócio pessoa física juros sobre o capital próprio de {rs(j)}, dentro do limite de dedutibilidade. Com a alíquota de 17,5% fixada pela LC 224/2025, o valor líquido recebido pelo sócio foi de'
    add('leg','IRRF: juros sobre capital próprio',f,e,j-v,[v,j*.85,j*.725,j],f'IRRF: 17,5% × {rs(j)} = {rs(v)}. Líquido: {rs(j-v)} (Lei 9.249/1995, art. 9º, §2º, com a LC 224/2025).')
# --- Aduaneira
@rep(24)
def vaii(f):
    fob=ch(range(10,120))*1000;fr=ch(range(1,9))*500;sg=ch(range(1,9))*100;a=ch([10,12,14,16,18,20]);va=fob+fr+sg;v=va*a/100
    e=f'A {emp()} importou mercadoria por {rs(fob)} (valor FOB já convertido), com frete internacional de {rs(fr)} e seguro internacional de {rs(sg)}. O transporte interno, do porto ao estabelecimento, custou {rs(ch(range(4,20))*100)}, destacado do preço. Sendo a alíquota do imposto de importação de {a}%, o imposto devido é de'
    add('adu','Valor aduaneiro e imposto de importação',f,e,v,[fob*a/100,(fob+fr)*a/100,(va+1500)*a/100,(fob+sg)*a/100],f'Valor aduaneiro: {rs(fob)} + {rs(fr)} + {rs(sg)} = {rs(va)}; o transporte interno não o integra. II: {a}% × {rs(va)} = {rs(v)} (RA, arts. 75, 77 e 79).')
@rep(24)
def ipiimp(f):
    va=ch(range(10,150))*1000;a=ch([10,12,14,16,20]);b=ch([5,10,15,20]);ii=va*a/100;v=(va+ii)*b/100
    e=f'Mercadoria estrangeira com valor aduaneiro de {rs(va)} foi despachada para consumo pela {emp()}. As alíquotas são de {a}% para o imposto de importação e de {b}% para o IPI. Sem outros encargos, o IPI devido no desembaraço é de'
    add('adu','IPI na importação',f,e,v,[va*b/100,ii*b/100,va*(a+b)/100,v+ii],f'II: {a}% × {rs(va)} = {rs(ii)}. Base do IPI: {rs(va)} + {rs(ii)} = {rs(va+ii)}. IPI: {b}% = {rs(v)} (CTN, art. 47, I; RA, art. 239).')
@rep(20)
def admtemp(f):
    t=ch(range(20,200))*1000;m=ch(range(3,37));v=t*m/100
    e=f'Um equipamento ingressou no País em admissão temporária para utilização econômica pelo prazo de {m} meses. Os tributos que incidiriam em uma importação comum somam {rs(t)}. Aplicado o percentual de 1% por mês de permanência, o valor a pagar é de'
    add('adu','Admissão temporária: cálculo',f,e,v,[t,t-v,t/100,t*(m+1)/100],f'Pagamento proporcional: 1% × {m} meses = {m}% de {rs(t)} = {rs(v)} (Lei 9.430/1996, art. 79; RA, art. 373).')
@rep(18)
def pcimp(f):
    va=ch(range(10,200))*1000;v=round(va*.1175,2)
    e=f'Na importação de um bem com valor aduaneiro de {rs(va)}, a {emp()} deve recolher PIS/Pasep-Importação e Cofins-Importação às alíquotas gerais de 2,1% e 9,65%. Desconsiderando adicionais, o total das duas contribuições é de'
    add('adu','PIS/Cofins-Importação: cálculo',f,e,v,[va*.0925,va*.0965,va*.021,round(va/(1-.1175)*.1175,2)],f'A base é o valor aduaneiro: 11,75% × {rs(va)} = {rs(v)} (Lei 10.865/2004, arts. 7º, I, e 8º, I).')
# --- Tributário: prazos
dt=lambda d:f'{d.day}{"º" if d.day==1 else ""} de '+['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][d.month-1]+f' de {d.year}'
@rep(24)
def antnon(f):
    y=ch([2023,2024,2025,2026]);d=D.date(y,ch(range(3,13)),ch(range(1,28)));n=d+D.timedelta(90);j=D.date(y+1,1,1)
    t,v,c=ch([('do ICMS',max(n,j),'O ICMS sujeita-se às duas anterioridades: anual e nonagesimal; prevalece a data mais distante.'),('do IPI',n,'O IPI é exceção à anterioridade anual, mas observa a nonagesimal (CF, art. 150, §1º).'),('da CSLL',n,'As contribuições para a seguridade social observam apenas a noventena (CF, art. 195, §6º).'),('do imposto sobre a renda',j,'O imposto sobre a renda é exceção à anterioridade nonagesimal, mas observa a anual (CF, art. 150, §1º).'),('do ISS',max(n,j),'O ISS sujeita-se às duas anterioridades: anual e nonagesimal; prevalece a data mais distante.'),('do imposto de importação',d,'O imposto de importação é exceção às duas anterioridades (CF, art. 150, §1º).')])
    e=f'Norma válida, publicada em {dt(d)} com cláusula de vigência imediata, majorou a alíquota {t}. À luz das anterioridades constitucionais, contados noventa dias da publicação, a nova alíquota pode alcançar fatos geradores ocorridos a partir de'
    add('tri','Anterioridade: casos práticos',f,e,v,[d,n,j,D.date(y+1,ch([4,7]),1),D.date(y+2,1,1),D.date(y+1,3,31)],f'{c} Publicação + 90 dias: {dt(n)}. Primeiro dia do exercício seguinte: {dt(j)}. Resposta: {dt(v)}.',fmt=dt)
@rep(24)
def decad(f):
    y=ch(range(2015,2025));d=D.date(y,ch(range(1,12)),ch(range(2,28)));pg=R.random()<.5
    v=D.date(y+5,d.month,d.day) if pg else D.date(y+6,1,1)
    s='antecipou o pagamento em valor inferior ao devido, sem dolo, fraude ou simulação' if pg else 'não declarou nem efetuou pagamento algum'
    e=f'Em relação a tributo sujeito a lançamento por homologação, com fato gerador ocorrido em {dt(d)}, a {emp()} {s}. O direito de a Fazenda Pública lançar de ofício a diferença ou o tributo devido considera-se extinto, pela decadência, em'
    reg=f'Havendo pagamento antecipado e sem dolo, conta-se o prazo de cinco anos do fato gerador (CTN, art. 150, §4º).' if pg else f'Sem pagamento, aplica-se o art. 173, I, do CTN: o prazo inicia-se em {dt(D.date(y+1,1,1))} e se completa cinco anos depois (Súmula 555 do STJ, quando não há declaração).'
    add('tri','Decadência: casos práticos',f,e,v,[D.date(y+5,d.month,d.day),D.date(y+6,1,1),D.date(y+5,1,1),D.date(y+10,d.month,d.day),D.date(y+11,1,1)],reg+f' Extinção em {dt(v)}.',fmt=dt)
# --- RLM
@rep(18)
def sucess(f):
    a,b=ch([10,15,20,25,30,40]),ch([5,10,20,25,30]);up=R.random()<.5
    v=((1+a/100)*(1-b/100)-1)*100 if up else (1-(1-a/100)*(1-b/100))*100
    if up and v<=0: return
    e=f'O preço de um serviço '+(f'aumentou {a}% e, em seguida, foi reduzido em {b}%. Em relação ao preço inicial, houve aumento de' if up else f'sofreu dois descontos sucessivos, de {a}% e de {b}%. O desconto total, em relação ao preço inicial, foi de')
    add('rlm','Porcentagem',f,e,round(v,4),[abs(a-b) if up else a+b,(a+b)/2,v+2.5,v+5,abs(v-2)],(f'Fator: {br(1+a/100,2)} × {br(1-b/100,2)}' if up else f'Fator: {br(1-a/100,2)} × {br(1-b/100,2)}')+f' = {br((1+a/100)*(1-b/100) if up else (1-a/100)*(1-b/100),4)}. Variação: {pc(v)}.',fmt=pc)
@rep(18)
def composto(f):
    c=ch(range(2,40))*1000;i=ch([5,10,20]);n=ch([2,3]);v=c*(1+i/100)**n
    e=f'{ch(NOM)} aplicou {rs(c)} a juros compostos de {i}% ao ano. Ao final de {n} anos, o montante será de'
    add('rlm','Juros',f,e,round(v,2),[c*(1+i*n/100),c*(1+i/100),v-c,c*(1+i/100)**(n+1)],f'M = {rs(c)} × (1 + {br(i/100,2)})^{n} = {rs(v)}.')
@rep(18)
def comissao(f):
    h,m,k=ch(range(4,8)),ch(range(3,7)),ch([3,4]);v=comb(h+m,k)-comb(h,k)
    e=f'Em uma equipe com {h} auditores e {m} analistas, será formada uma comissão de {k} pessoas com pelo menos um analista. O número de comissões distintas é'
    add('rlm','Contagem',f,e,v,[comb(h+m,k),comb(h,k),m*comb(h+m-1,k-1),m*comb(h,k-1)],f'Total: C({h+m},{k}) = {comb(h+m,k)}. Sem analistas: C({h},{k}) = {comb(h,k)}. Pelo menos um: {v}.',fmt=lambda x:br(x))
@rep(20)
def anag(f):
    import collections
    w=ch(['TRIBUTO','RECEITA','FISCAL','ADUANA','IMPOSTO','PRAZO','AUDITOR','MANAUS','EDITAL','PARCELA','DESPESA','CRÉDITO','BANCADA','TARIFA','LEILÃO','ATIVO','PASSIVO','BALANÇO','ESTOQUE','CONTRATO'])
    k=collections.Counter(w);v=factorial(len(w));dv=1
    for x in k.values(): dv*=factorial(x)
    rp=', '.join(f'{l} ({n}×)' for l,n in k.items() if n>1) or 'nenhuma'
    e=f'O número de anagramas da palavra {w}, diferenciando-se as letras apenas por sua grafia, é'
    add('rlm','Contagem',f,e,v//dv,[v,factorial(len(w)-1),v//dv//2,v//(dv*3),v//dv*3],f'{len(w)} letras; repetidas: {rp}. Resultado: {len(w)}! ÷ {dv} = {br(v//dv)}.',fmt=lambda x:br(x))
frs=lambda x:f'{x.numerator}/{x.denominator}' if isinstance(x,Fr) and x.denominator>1 else str(x)
@rep(18)
def urna(f):
    a,b=ch(range(3,9)),ch(range(2,8));v=Fr(a*b*2,(a+b)*(a+b-1))
    if v>=1: return
    e=f'Uma caixa contém {a} processos físicos e {b} processos digitais. Retirando-se dois ao acaso, sem reposição, a probabilidade de que sejam de tipos diferentes é'
    add('rlm','Probabilidade',f,e,v,[Fr(a*b,(a+b)*(a+b-1)),Fr(2*a*b,(a+b)**2),1-v,Fr(a,a+b)*Fr(1,2),Fr(b,a+b)*Fr(1,3)],f'2 × ({a}/{a+b}) × ({b}/{a+b-1}) = {frs(v)}.',fmt=frs)
@rep(18)
def bayes(f):
    p=ch([5,10,20,25,40]);s=ch([80,90,60,75]);fp=ch([5,10,20]);n=Fr(p*s,p*s+(100-p)*fp)
    e=f'Em certo setor, {p}% das declarações contêm irregularidade. Um filtro sinaliza {s}% das declarações irregulares e {fp}% das regulares. Se uma declaração foi sinalizada, a probabilidade de que seja irregular é'
    add('rlm','Teorema de Bayes',f,e,n,[Fr(s,100),Fr(p*s,10000),1-n,Fr(p,100),Fr(s,s+fp)],f'P = ({p}% × {s}%) ÷ ({p}% × {s}% + {100-p}% × {fp}%) = {frs(n)}, cerca de {pc(float(n)*100)}.',fmt=frs)
@rep(20)
def medmed(f):
    n=ch([5,7]);l=[R.randint(2,30) for _ in range(n)];s=sum(l);md=sorted(l)[n//2]
    if s%n or s//n==md: return
    e=f'Os números de processos concluídos por {n} servidores em uma semana foram: {", ".join(map(str,l))}. A diferença, em valor absoluto, entre a média e a mediana desses dados é'
    add('rlm','Estatística descritiva',f,e,abs(s//n-md),[abs(s//n-l[n//2]),s//n,md,abs(s//n-md)+1,abs(s//n-md)+2],f'Média: {s} ÷ {n} = {s//n}. Em ordem: {", ".join(map(str,sorted(l)))}; mediana {md}. Diferença: {abs(s//n-md)}.',fmt=str)
@rep(18)
def conj(f):
    t=ch(range(10,40))*10;i=ch(range(1,5))*10;a=i+ch(range(2,9))*10;b=i+ch(range(2,9))*10;v=t-(a+b-i)
    if v<=0: return
    e=f'Entre {t} servidores, {a} fizeram o curso de legislação, {b} fizeram o de dados e {i} fizeram os dois. O número de servidores que não fizeram nenhum dos dois cursos é'
    add('rlm','Conjuntos',f,e,v,[t-a-b if t>a+b else v+i,t-(a+b),a+b-i,v+2*i,v+i//2],f'Fizeram ao menos um: {a} + {b} − {i} = {a+b-i}. Nenhum: {t} − {a+b-i} = {v}.',fmt=str)
@rep(18)
def regra3(f):
    a,d,q=ch(range(3,10)),ch(range(4,13)),ch(range(5,30))*12;a2,q2=ch(range(3,12)),ch(range(5,40))*12;v=Fr(q2*a*d,q*a2)
    if v.denominator>1 or a2==a or v>90: return
    v=int(v)
    e=f'{a} servidores, com a mesma produtividade, analisam {q} processos em {d} dias. Mantido o ritmo, {a2} servidores analisarão {q2} processos em quantos dias?'
    add('rlm','Proporcionalidade',f,e,v,[round(q2*d*a2/(q*a)),round(q2*d/q),round(a*d/a2),v+2,v+4],f'Cada servidor faz {frs(Fr(q,a*d))} processo(s) por dia. {q2} ÷ ({a2} × {frs(Fr(q,a*d))}) = {v} dias.',fmt=str)
@rep(16)
def normal(f):
    mu=ch(range(40,120));sd=ch([2,4,5,8,10]);z,p=ch([(1,15.87),(2,2.28),(1.5,6.68)]);x=mu+z*sd;ab=R.random()<.5
    e=f'O tempo de análise de um pedido, em minutos, segue distribuição normal com média {mu} e desvio-padrão {sd}. Sabendo que P(Z > {br(z)if z%1==0 else "1,5"}) = {br(p/100,4)}, a probabilidade de um pedido levar '+(f'mais de {br(x,None if x%1==0 else 1)}' if ab else f'menos de {br(mu-z*sd,None if x%1==0 else 1)}')+' minutos é'
    add('rlm','Distribuição normal',f,e,p,[100-p,2*p,50-p,p/2],f'O limite está a {br(z,None if z%1==0 else 1)} desvio(s)-padrão da média'+('' if ab else '; pela simetria, a cauda inferior tem a mesma área da superior')+f'. Probabilidade: {pc(p)}.',fmt=pc)
@rep(16)
def binom(f):
    n=ch([3,4,5]);k=ch(range(1,n));p=ch([Fr(1,2),Fr(1,3),Fr(1,4),Fr(1,5)]);v=comb(n,k)*p**k*(1-p)**(n-k)
    e=f'A probabilidade de uma declaração cair em malha é {frs(p)}, de modo independente das demais. Entre {n} declarações, a probabilidade de que exatamente {k} caia{"m" if k>1 else ""} em malha é'
    add('rlm','Distribuição binomial',f,e,v,[p**k*(1-p)**(n-k),p**k,1-v,k*p/n if k*p/n<1 else None,comb(n,k)*p**k*(1-p)**(n-k)/2,v*Fr(3,2) if v*Fr(3,2)<1 else None],f'C({n},{k}) × ({frs(p)})^{k} × ({frs(1-p)})^{n-k} = {frs(v)}.',fmt=frs)
@rep(16)
def semana(f):
    ds=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];i=R.randrange(7);n=R.randint(40,500)
    e=f'Se hoje é {ds[i]}, daqui a {n} dias será'
    o=[ds[(i+n+j)%7] for j in (1,2,3,4,5,6)];R.shuffle(o)
    add('rlm','Orientação temporal',f,e,ds[(i+n)%7],o,f'{n} = 7 × {n//7} + {n%7}. Avançam-se {n%7} dia(s) a partir de {ds[i]}: {ds[(i+n)%7]}.',fmt=str)
@rep(16)
def dist(f):
    a,b,c=ch([(3,4,5),(6,8,10),(5,12,13),(8,15,17),(9,12,15)]);x,y=R.randint(-6,6),R.randint(-6,6)
    if R.random()<.5:a,b=b,a
    e=f'No plano cartesiano, a distância entre os pontos ({x}, {y}) e ({x+a}, {y+b}) é igual a'
    add('rlm','Plano cartesiano',f,e,c,[a+b,abs(a-b),c+1,c-1,c+2],f'√({a}² + {b}²) = √{a*a+b*b} = {c}.',fmt=str)
@rep(16)
def varia(f):
    m=R.randint(5,20);d=ch([[-2,-1,0,1,2],[-4,-2,0,2,4],[-3,-1,1,3],[-3,0,0,3],[-6,-2,2,6],[-3,-3,3,3]]);l=[m+x for x in d];R.shuffle(l);v=Fr(sum(x*x for x in d),len(d))
    g=lambda x:br(float(x))
    e=f'A variância populacional do conjunto de dados {", ".join(map(str,l))} é'
    add('rlm','Estatística descritiva',f,e,float(v),[sum(x*x for x in d)/(len(d)-1),sum(map(abs,d))/len(d),float(sum(x*x for x in d)),float(m),float(v)+1],f'Média {m}. Soma dos quadrados dos desvios: {sum(x*x for x in d)}. Dividindo por {len(d)}: {g(v)}.',fmt=g)
# --- Fluência em dados (resultados obtidos executando o código)
def run(c):
    b=io.StringIO()
    with contextlib.redirect_stdout(b): exec(c,{})
    return b.getvalue().strip()
@rep(24)
def pyfat(f):
    l=[R.randint(1,9)*ch([1,10]) for _ in range(7)];s=R.randint(0,3);t=ch([None,s+2,s+3,-1]);st=ch(['','::2'][:1]+[':2'])
    sl=f'{s}:{"" if t is None else t}{st}'
    c=f'v = {l}\nprint(v[{sl}])'
    al=[run(f'v={l}\nprint(v[{x}])') for x in (f'{s+1}:{"" if t is None else t}{st}',f'{s}:{"" if t is None else (t+1 if t>0 else "")}{st}',f'{max(0,s-1)}:{"" if t is None else t}{st}',f':{s+2}',f'{s}:',f'::-1','1:4')]
    add('dad','Python',f,'Considere o código Python a seguir.\n'+c+'\nO resultado exibido é',run(c),al,f'O fatiamento v[início:fim:passo] inclui o índice inicial, contado a partir de 0, e exclui o final. Resultado: {run(c)}.',fmt=str)
@rep(24)
def pyloop(f):
    k=R.randrange(3);n=R.randint(5,12);a=R.randint(2,4)
    if k==0: c=f't = 0\nfor i in range(1, {n}):\n    if i % {a} == 0:\n        t += i\nprint(t)'
    elif k==1: c=f'n = {n*a}\nk = 0\nwhile n > 1:\n    n = n // {a}\n    k += 1\nprint(k)'
    else: c=f'def f(n):\n    return 0 if n <= 0 else n + f(n - {a})\nprint(f({n}))'
    v=int(run(c))
    add('dad','Python',f,'Considere o código Python a seguir.\n'+c+'\nO valor exibido é',v,[v+a,v-a,v+n,v+1,v+2,v+3],f'Executando passo a passo, o programa exibe {v}. '+['range(1, n) não inclui n; somam-se só os múltiplos indicados.','A divisão inteira // descarta a parte decimal a cada iteração.','A recursão soma n, n − passo, … até chegar a valor não positivo.'][k],fmt=str)
@rep(24)
def sqlq(f):
    ufs=['AM','PA','SP','RJ'];rows=[(i+1,ch(ufs),ch([None,100,200,300,400,500])) for i in range(R.randint(6,7))]
    con=sqlite3.connect(':memory:');con.execute('create table nota(id int, uf text, valor int)');con.executemany('insert into nota values(?,?,?)',rows)
    u=ch(ufs);x=ch([200,300]);qs=[(f'SELECT COUNT(*) FROM nota WHERE valor <> {x};','Comparações com NULL resultam em UNKNOWN; essas linhas não são contadas.'),('SELECT COUNT(valor) FROM nota;','COUNT(coluna) ignora valores nulos.'),(f'SELECT COUNT(DISTINCT uf) FROM nota WHERE valor >= {x};','Contam-se as UFs distintas entre as linhas que atendem ao filtro.'),(f'SELECT SUM(valor) FROM nota WHERE uf <> \'{u}\';','SUM ignora valores nulos.')]
    q,c=ch(qs);v=con.execute(q).fetchone()[0]
    if v is None: return
    tab='id │ uf │ valor\n'+'\n'.join(f'{a} │ {b} │ {"NULL" if d is None else d}' for a,b,d in rows)
    big='SUM' in q
    add('dad','SQL',f,f'Considere a tabela nota:\n{tab}\nO resultado da consulta {q} é',v,[v+100,v-100 if v>=100 else v+400,v+200,v+300] if big else [len(rows),v+1,v-1,v+2,v+3,0],c+f' Resultado: {v}.',fmt=str)
@rep(20)
def matconf(f):
    vp,fp,fn=ch(range(4,19))*5,ch(range(1,9))*5,ch(range(1,9))*5;vn=ch(range(10,40))*5;tot=vp+fp+fn+vn
    nome,v,fo=ch([('precisão',vp/(vp+fp),'VP ÷ (VP + FP)'),('revocação (recall)',vp/(vp+fn),'VP ÷ (VP + FN)'),('acurácia',(vp+vn)/tot,'(VP + VN) ÷ total')])
    e=f'Um modelo que sinaliza declarações com indício de fraude produziu, em teste, {vp} verdadeiros positivos, {fp} falsos positivos, {fn} falsos negativos e {vn} verdadeiros negativos. A {nome} do modelo foi de, aproximadamente,'
    g=lambda x:br(x*100,1)+'%'
    add('dad','Métricas de classificação',f,e,v,[vp/(vp+fp),vp/(vp+fn),(vp+vn)/tot,vn/(vn+fp),v*.9,v*.85],f'{nome.capitalize()} = {fo} = {g(v)}.',fmt=g)
@rep(16)
def minmax(f):
    a=ch(range(0,50,5));b=a+ch([50,100,200]);p=ch([10,20,30,40,60,70,80,90]);x=a+(b-a)*p/100
    e=f'Uma variável tem mínimo {a} e máximo {b}. Aplicada a normalização min-max para o intervalo [0, 1], o valor {br(x)} passa a ser'
    g=lambda y:br(y,2)
    add('dad','Transformação de dados',f,e,p/100,[x/b,1-p/100,p/100+.1,p/100-.05,p/100+.05],f'(x − mín) ÷ (máx − mín) = ({br(x)} − {a}) ÷ {b-a} = {g(p/100)}.',fmt=g)
if __name__=='__main__':
    import collections
    c=collections.Counter(k[0] for k in out);print(len(out),c)
    s={}
    for k,q in out.items(): s.setdefault(k[0],q)
    for q in s.values(): print('--',q['m'],q['e'],'\n  ',q['a'],q['g'],'\n  ',q['c'])
