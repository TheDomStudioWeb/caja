# Arma precios/0.json a 9.json: nombres, rubro y precio de supermercado en Mendoza.
# Uso: python3 -I armar-precios.py <copia de sepa-precios-datos> <carpeta del repo caja> [--ya]
# Lo corre solo .github/workflows/precios.yml. Con --ya no espera los 28 días.
# Si los datos son viejos o no cierran, no toca nada y termina con error.
import json,gzip,re,sys,collections,datetime
R,CAJA=sys.argv[1],sys.argv[2]
FECHA=min(datetime.date.fromisoformat(x[:10]) for x in json.load(open(f'{R}/data/ultima_actualizacion.json'))['ultima_fecha'].split('|'))
info=json.load(open(f'{CAJA}/precios/info.json')); TENGO=datetime.date.fromisoformat(info['fecha']); NUEVOS_ANTES=info['productos']; HOY=datetime.date.today()
if (HOY-TENGO).days<28 and '--ya' not in sys.argv: print(f'Los precios son del {TENGO}: todavía no toca.'); sys.exit()
if FECHA>HOY or (HOY-FECHA).days>10 or FECHA<=TENGO:
    print(f'La copia no tiene datos nuevos: es del {FECHA} y los nuestros, del {TENGO}.'); sys.exit((HOY-TENGO).days>40)
g=lambda p:json.load(gzip.open(f'{R}/data/{p}','rt',encoding='utf8'))
N=g('nacional/referencia_origen.json.gz'); L={i['ean']:i for i in g('provincias/AR-M/lista_local.json.gz')}; M={i['ean']:i for i in g('provincias/AR-M/mayoristas_local.json.gz')}
viejo={}
for i in range(10): viejo.update(json.load(open(f'{CAJA}/catalogo/{i}.json',encoding='utf8')))
def ok(c):
    if not re.fullmatch(r'\d{8}|\d{12,13}',c): return False
    d=c.zfill(14); s=sum(int(x)*(3 if i%2==0 else 1) for i,x in enumerate(d[:-1])); return (10-s%10)%10==int(d[-1])
RUB=[(n,re.compile(r,re.I)) for n,r in [
('Mascotas',r'\b(perros?|gatos?|cachorro|pedigree|whiskas|dog|cat chow|pets|mascota|sanitario p/gato)\b'),
('Perfumería',r'\b(shampoo|sham|champ[uú]|acond\w*|desod(?!orante (de )?(amb|piso))\w*|antitrans\w*|jab[oó]n (de )?(toc|tocador|liq\w* (?!ropa)|en barra|gluc\w*)|jabon (dove|lux|rexona|palmolive|nivea|protex)|crema (dental|corporal|facial|para manos|peinar|p/peinar|manos)|dentif\w*|cepillo dental|cep\.? ?dent\w*|enjuague buc\w*|hilo dental|colgate|pa[ñn]al\w*|toallitas?|toallas? (hig\w*|femen\w*)|protector(es)? diari\w*|tamp[oó]n\w*|preserv\w*|afeit\w*|gillette|maq(uina)?\.? (de )?afei\w*|colonia|perfume|eau de|tintura|colorac\w*|talco|algod[oó]n|hisopos?|labial|esmalte|maquillaje|rubor|m[aá]scara (de )?pesta\w*|protector solar|agua mic\w*|serum|gel (fijador|capilar|p/cabello)|peine|curitas|ap[oó]sito\w*|elvive|pantene|sedal|nivea|rexona|axe|huggies|pampers|babysec|bagovit|sarnol|hinds|shamp|protec solar|alcohol en gel|ap incont|nonisec)\b'),
('Limpieza y hogar',r'\b(woolite|pomada|wassington|suprabond|ropa diluir|lavand\w*|deterg\w*|det\.|limp\w*|desinf\w*|suaviz\w*|suav\.|jab[oó]n (liq\w* )?(p/ropa|para ropa|ropa|en polvo|polvo|p/lavar|blanco)|quitamanchas|esponja|fibra|virulana|trapo|rejilla|pa[ñn]o|franela|escob\w*|secador|balde|guantes?|insectic\w*|mata(moscas|mosquitos|cucar\w*|hormig\w*)|repelente|espiral\w*|raid|fuyi|desodorante (de )?(amb\w*|piso)|aromat\w*|glade|poett|cif|ayudin|procenex|lysoform|magistral|skip|vanish|vivere|cera|lustra\w*|blem|papel (hig\w*|cocina|alum\w*|film)|rollo (de )?cocina|servilletas?|bolsas? (de |p/)?(resid\w*|basura|cons\w*|camiseta)|pa[ñn]uelos?|f[oó]sforos|encendedor\w*|velas?|pilas?|l[aá]mparas?|broches|sahumerio\w*|antihumedad|destapa\w*|carb[oó]n)\b'),
('Helados',r'\bhelad[oa]s?\b|\bpalito (helado|bomb)'),
('Golosinas y snacks',r'alfaj|chicle|caramel|\bcaram\b|chocolat[eií]n|\bchoc\.|\bchocolate(?!.* (en polvo|taza))\b|bomb[oó]n|\bturr[oó]n|gomitas|pastillas|chupet[ií]n|papas? (fritas|lays|pay|pringles)|papas .*(lays|pringles)|\bnachos|palitos|\bman[ií]\b|chizitos|bon o bon|snack|oblea|barra (de )?(cereal|prot\w*)|barrita|puflitos|doritos|cheetos|rhodesia|mogul|billiken|halls|menthoplus|beldent|tic ?tac|confite|maicitos|bocadito|chocman|pochoclo|garrapi[ñn]ada'),
('Galletitas',r'\bgall?\b|gallet|\bgalle\b|cookies?|bizcoch(?!uelo)|bizc\b|oreo|cracker|tostadas?|scons|talitas|biscuit|criollitas|vainillas? (?!liq)|9 de oro|don satur|pepitos|grisin'),
('Yerba, café y té',r'\byerba|\bcaf[eé]\b|\bt[eé]s?\b (?!hel)|mate cocido|cacao|infusi[oó]n|nescaf|nesquik|capuch|cappuc|chocolatada en polvo|manzanilla|boldo'),
('Congelados',r'congelad|\bcong\b|frozen|nuggets?|medall[oó]n|papas (prefritas|baston|noisette)|patitas|rebozad'),
('Lácteos',r'\bqueso (unt|crem|rall)'),
('Fiambres y carnes',r'jam[oó]n|salame|salam[ií]n|salch|mortadela|hamburg|panceta|chorizo|paleta (coc|cocida|sandw)|lomito|bondiola|leberw|salchich'),
('Cervezas y vinos',r'cervez|\bcerv\b|\bvinos?\b|malbec|cabernet|chardonnay|torront|syrah|bonarda|fernet|licor|aperitiv|vodka|\bgin\b|whisk|\bron\b|sidra|champa|espumante|espum\b|vermouth|campari|aperol|gancia|tequila|\bfrizz'),
('Panadería',r'\bpan\b|\bpanes\b|bud[ií]n|magdalena|pan dulce|tapas? (de |p/)?(emp|tarta|past)|prepizza|pizza|torta|piononos?|muffin|rapiditas|tortillas'),
('Almacén',r'\bporotos?\b'),
('Lácteos',r'yogu?r|\byog\b|\bleche\b(?! (de )?(coco|almen))|\bqueso|\bques\b|manteca|margarina|\bcrema (de leche|ac|p/bat)|ricota|\bricotta|dulce de leche|\bddl\b|postre|flan (?!.*polvo)|casancrem|finlandia|danonino|actimel|serenito'),
('Bebidas',r'gaseosa|\bgas\b|\bagua\b|\bjugos?\b|\bjug\b|\bcola\b|bebida|\bbeb\b|\bsoda\b|energiz|isot[oó]n|gatorade|powerade|red bull|monster|speed unl|sprite|fanta|tang\b|clight|t[oó]nica|am[ae]rgo|pomelo|levit[eé]|terma|manaos|juvin|baggio|cepita'),
('Almacén',r'porotos?|fideo|\bfid\b|tallar|spag|mo[ñn]it|arroz|harina|aceite|\bac\b|az[uú]car|edulc|stevia|\bsal\b|salsa|tomate|pur[eé]|mayon|ketchup|mostaza|savora|mermel|jalea|at[uú]n|sardina|caballa|polenta|lentej|poroto|garbanz|arvej|choclo|jardinera|avena|cereal|granola|vinagre|aceto|caldo|sopa|especia|or[eé]gano|piment|pimienta|\baj[ií]\b|condim|provenzal|aceitun|palmito|champi|pan rall|rebozador|miel\b|gelatina|levadura|polvo (de |p/)?horn|bizcochuelo|premezcla|f[eé]cula|maicena|semilla|frutos? secos?|nuez|nueces|almendr|pasas|ciruela|dulce de (bat|memb)|picadillo|pat[eé]|mondongo|duraznos?|anan[aá]|leche de coco|\bcoco\b|esencia|vainilla liq|flan|postre|tomillo|laurel|colorante|knorr|alicante|ma[ií]z|hummus|huevos?|ravio|tortellet|panzot|[ñn]oqui|sorrent|capelet')]]
FUERA=re.compile(r'\b(carrefour|primer precio|p\.?precio|cuisine ?&? ?co|great value|coto|ciudad del lago|changom\w*|bici\w*|unibike|gabinete|sill[oó]n|silla|mesa ratona|heladera|cocina \d|lavarrop\w*|tv|smart|cel|celular|sweater|remer[oó]n|estampado|enlozad[oa]|jabonera|tostador|cuch|cuchillo|tenedor|decorativo|hidro|lechuga|x unidad|home|notebook|termotanque|aire acond\w*|ventilador|cubierta|neum\w*|remera|pantal[oó]n|zapatill\w*|ojotas?|campera|buzo|calza|s[aá]bana\w*|acolchado|toall[oó]n|cortina|juego de living|parrilla|carne picada|x ?kg\.?|xkg|kg\.$|fracc?|feteado|granel|combo|pck)\b',re.I)
ENV=re.compile(r'\b[A-Z]{3}-([\d.,]+)-([A-Za-z]+)\.?')
UN={'un':'u','kg':'kg','gr':'g','grs':'g','g':'g','ml':'ml','cc':'ml','cm3':'ml','lt':'l','l':'l'}
marcas=set()
for i in N:
    s=i['nombre']
    if s!=s.upper(): marcas|={w for w in re.findall(r"[A-ZÑÁÉÍÓÚ&'.]{4,}",ENV.sub('',s))}
    else:
        for w in re.findall(r', ([^,]{3,24}),',s): marcas|=set(w.split())
marcas-=set('LECHE CREMA POLVO QUESO AGUA VINO PARA DULCE CHOCOLATE SALSA JABON LIQUIDO CLASICO CLASICA LIGHT ORIGINAL LIMON NARANJA FRUTILLA VAINILLA GRANDE CHICO MEDIANO CARNE POLLO TOMATE ARROZ YERBA CAFE BLANCO BLANCA NEGRO NEGRA ROJO ROJA CON SIN DEL LAS LOS DE LA EL AL Y X'.split())
def lindo(s):
    m=ENV.search(s); s=re.sub(r'\(z\)|[<>{}\\"*]','',ENV.sub('',s))
    s=re.sub(r'\s*(?<!\d),\s*|,(?!\d)\s*',' ',s); s=re.sub(r'(?<![\w.])x\s*(?=\d+([.,]\d+)?\s*(gr?s?|kg|k|cc|cm3|ml|lts?|l|u|un|uni\w*)\b)','',s,flags=re.I); s=re.sub(r'\s+',' ',s).strip(' .,-')
    med=r'(\d+(?:[.,]\d+)?)\s*(grs?|g|kg|k|cc|cm3|cm|ml|lts?|l|uni?d?|u)\b\.?'
    def t(k):
        u=k[2].lower(); u={'gr':'g','grs':'g','k':'kg','cm3':'ml','cc':'ml','lt':'l','lts':'l','un':'u','uni':'u','unid':'u','und':'u'}.get(u,u); return ' '+k[1].replace('.',',')+' '+u+' '
    s=re.sub(med,t,s,flags=re.I)
    if m and not re.search(r'\d (g|kg|ml|l|u)\b',s) and m[2].lower() in UN: s+=f' {m[1].replace(".",",")} {UN[m[2].lower()]}'
    out=[]
    for w in s.split():
        W=w.upper().strip('.')
        out.append(w.title().replace("'S","'s") if W in marcas and len(W)>2 else w.lower())
    s=' '.join(out); return (s[:1].upper()+s[1:])[:70].strip()
def rubro(s):
    for n,r in RUB:
        if r.search(s): return n
    return 'Perfumería' if re.search(r'\bjab[oó]n',s,re.I) else ''
P=collections.defaultdict(dict); cu=collections.Counter(); vis=set()
for i in N:
    e=i['ean']; c=e if ok(e) else e.lstrip('0').zfill(8) if ok(e.lstrip('0').zfill(8)) else ''
    if not c or len(c.lstrip('0'))<8 or (len(e)==13 and e[0]=='2'): cu['codigo']+=1; continue
    k=c.lstrip('0'); s=re.sub(r'\s+',' ',i['nombre']).strip()
    if k in vis: cu['repetido']+=1; continue
    l=L.get(e); p=0
    if l and l['bocas_relevadas']>=3 and l['precio_lista_local']>=200:
        p=round(l['precio_lista_local']); m=M.get(e)
        if m and not .35<=m['precio_mayorista_local']/p<=1.3: p=0; cu['precio dudoso']+=1
    r=rubro(ENV.sub('',s)); v=viejo.get(k)
    if v:
        r='' if v[1] else r
        if p or r: P[c[-2]][k]=['',r,p]; vis.add(k); cu['completa uno viejo']+=1; cu['rubro nuevo']+=bool(r)
        continue
    if FUERA.search(s) or len(s)<5 or re.search(r'[^\x00-\u024f]',s): cu['fuera']+=1; continue
    if not r and (not k.startswith('779') or (i['precio_base_origen'] or 0)>30000): cu['otro rubro']+=1; continue
    n=lindo(s); P[c[-2]][k]=[n,r,p]; vis.add(k); cu['nuevo']+=1; cu['r:'+(r or '-')]+=1; cu['con precio']+=p>0

# Controles: ante la duda, quedan los precios anteriores
antes={}
for j in range(10): antes.update(json.load(open(f'{CAJA}/precios/{j}.json',encoding='utf8')))
ahora={k:v for q in P.values() for k,v in q.items()}
con=lambda d:{k for k,v in d.items() if v[2]>0}
if len(ahora)<.8*NUEVOS_ANTES: sys.exit(f'Vinieron pocos productos: {len(ahora)}, antes {NUEVOS_ANTES}. No se cambió nada.')
if len(con(ahora))<.7*len(con(antes)): sys.exit(f'Vinieron pocos precios: {len(con(ahora))}, antes {len(con(antes))}. No se cambió nada.')
r=sorted(ahora[k][2]/antes[k][2] for k in con(ahora)&con(antes)); med=r[len(r)//2] if r else 0
if len(r)<1000 or not .8<=med<=1.5: sys.exit(f'El cambio de precios no es creíble: {med:.2f} veces, en {len(r)} productos. No se cambió nada.')
for k,v in antes.items(): # lo que ya no viene conserva el nombre, sin precio
    if k not in ahora: P[k.zfill(2)[-2]][k]=[v[0],v[1],0]
for j in range(10): json.dump(dict(sorted(P[f'{j}'].items())),open(f'{CAJA}/precios/{j}.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
json.dump({'fecha':FECHA.isoformat(),'productos':len(ahora)},open(f'{CAJA}/precios/info.json','w'))
print(f'Precios al {FECHA}: {len(con(ahora))} con precio, {len(r)} comparados, variación típica {100*(med-1):.1f} %')
