"""Leads de site a partir dos CNPJs abertos recentemente, pelos dados abertos da Receita Federal.

Uso:  python buscar.py --municipio 6291 --desde 2026-09-01 [--mes 2026-12] [--saida campinas.xlsx]
O código do município é o da Receita (tabela Municipios.zip), não o do IBGE: Campinas é 6291.

Passos: lê os Estabelecimentos direto da internet (sem gravar os 5,5 GB), fica com as matrizes ativas da cidade
abertas desde a data; junta razão social, porte e capital (Empresas) e o MEI (Simples); tira o MEI; classifica o
e-mail e, quando o domínio é da própria empresa, abre o endereço para ver se há site no ar. Sai uma planilha do Excel
(precisa do openpyxl: python -m pip install --user openpyxl).
"""
import argparse, base64, concurrent.futures as cf, http.client, json, os, re, ssl, struct, tempfile, time, urllib.request, zlib
from collections import Counter
from datetime import date

PASTA = 'https://arquivos.receitafederal.gov.br/public.php/webdav/Dados/Cadastros/CNPJ'
COMPARTILHAMENTO = 'gn672Ad4CF8N6TK'  # link público da Receita: o "usuário" é o código do link, sem senha
GRATUITOS = {'gmail.com', 'hotmail.com', 'hotmail.com.br', 'outlook.com', 'outlook.com.br', 'live.com', 'msn.com',
             'yahoo.com', 'yahoo.com.br', 'bol.com.br', 'uol.com.br', 'terra.com.br', 'ig.com.br', 'icloud.com',
             'me.com', 'globo.com', 'globomail.com', 'zipmail.com.br', 'protonmail.com', 'proton.me'}
CARA_DE_CONTADOR = re.compile(r'contab|contabil|escrit|fiscal|assessoria')
# Contador com Gmail: "arcontabil500", "admcont276". "cont" sozinho pegaria contato, encontro e desconto.
CONTADOR_NO_NOME = re.compile(r'contab|contador|fiscal|cont\d')
HOLDINGS = {'6462000', '6463800'}  # participação em outras empresas: não vende ao público
# Pelo começo do código do ramo (CNAE). "PJ" é o profissional que fatura como empresa para um só contratante:
# raramente compra site. A lista é palpite a ajustar com as respostas; o resto fica em "outros".
# Fora de propósito: 4110 (incorporação) e 6822 (administração de imóveis) são, quase sempre, SPE e holding de família.
ATENDE_O_PUBLICO = ('412', '42', '43', '45', '47', '55', '56', '6821', '6911', '7111', '7420', '75', '79',
                    '8130', '8230', '85', '86', '87', '9311', '9312', '9313', '9319', '9329', '9601', '9602', '9609')
PJ = ('8211', '8219', '7020', '7319002', '7490104', '62', '8599604', '461', '8299')
TIPOS = ['atende o público', 'outros', 'provável PJ']
SITUACOES = ['sem site (e-mail gratuito)', 'domínio não abre', 'site com erro', 'domínio sem site de verdade',
             'domínio leva a rede social', 'sem e-mail: conferir no Google', 'e-mail do contador: conferir no Google',
             'site no ar']
CABECALHO = ['situação do site', 'tipo', 'nome', 'razão social', 'ramo', 'aberta em', 'porte', 'capital social',
             'telefone 1', 'telefone 2', 'WhatsApp', 'aviso do telefone', 'e-mail', 'endereço testado', 'endereço', 'bairro', 'CEP', 'CNPJ']
LARGURAS = [30, 17, 36, 36, 44, 14, 13, 17, 15, 15, 17, 40, 34, 32, 44, 24, 11, 17]
# (fundo, texto) de cada grupo: verde é lead forte, amarelo falta conferir, cinza já tem site.
CORES = {'forte': ('DCFCE7', '166534'), 'conferir': ('FEF3C7', '92400E'), 'tem site': ('F3F4F6', '6B7280')}


def grupo(situacao):
    if situacao == 'site no ar':
        return 'tem site'
    return 'conferir' if 'Google' in situacao else 'forte'


def tipo(cnae):
    if cnae.startswith(PJ):
        return 'provável PJ'
    return 'atende o público' if cnae.startswith(ATENDE_O_PUBLICO) else 'outros'
# Só frases de página parada: nome de hospedagem e pouco texto davam falso positivo em site feito em JavaScript.
# O \S{0,2} cobre o acento perdido quando a página não vem em UTF-8 ("Domnio", "construo").
SEM_SITE_DE_VERDADE = re.compile(r'domain (is )?for sale|dom\S{0,2}nio (indispon|.{0,20}venda)|em constru\S{0,2}o|'
                                 r'coming soon|'
                                 r'under construction|parked domain|<title>index of /|default (web )?page|site em breve',
                                 re.I)


def abrir(url, tentativas=3):
    pedido = urllib.request.Request(url)
    cred = base64.b64encode(f'{COMPARTILHAMENTO}:'.encode()).decode()
    pedido.add_header('Authorization', f'Basic {cred}')
    for n in range(tentativas):
        try:
            return urllib.request.urlopen(pedido, timeout=120)
        except Exception:
            if n == tentativas - 1:
                raise
            time.sleep(5 * (n + 1))


def linhas_do_zip(url):
    """Lê o único arquivo de dentro do zip enquanto baixa, sem gravar em disco."""
    resp = abrir(url)
    cab = resp.read(30)
    if cab[:4] != b'PK\x03\x04' or struct.unpack('<H', cab[8:10])[0] != 8:
        raise ValueError(f'zip inesperado: {url}')
    n, m = struct.unpack('<HH', cab[26:30])
    resp.read(n + m)
    z, resto = zlib.decompressobj(-15), b''
    while not z.eof:
        bloco = resp.read(1 << 20)
        if not bloco:  # a conexão caiu antes do fim do arquivo: ler pela metade dava número errado sem aviso
            raise IOError(f'download interrompido: {url}')
        resto += z.decompress(bloco)
        *prontas, resto = resto.split(b'\n')
        for l in prontas:
            yield l.decode('latin-1')
    if resto:
        yield resto.decode('latin-1')


def campos(linha):
    # Tira uma aspa de cada ponta, não todas: com strip('"'), duas colunas vazias no fim viravam uma.
    return linha.strip()[1:-1].split('";"')


def com_cache(caminho, gerar):
    if os.path.exists(caminho):
        with open(caminho, encoding='utf-8') as f:
            return json.load(f)
    for n in range(3):
        try:
            dados = gerar()
            break
        except (OSError, zlib.error, http.client.HTTPException) as erro:
            if n == 2:
                raise
            print(f'repetindo {os.path.basename(caminho)}: {erro}', flush=True)
            time.sleep(10)
    with open(caminho, 'w', encoding='utf-8') as f:
        json.dump(dados, f)
    return dados


def estabelecimentos(url, municipio, desde):
    """Matrizes ativas abertas desde a data, e a contagem de domínios de e-mail de todas as ativas da cidade."""
    marca, achados, dominios = f'"{municipio}"', [], Counter()
    for l in linhas_do_zip(url):
        if marca not in l:
            continue
        c = campos(l)
        if len(c) < 30 or c[20] != municipio or c[5] != '02':
            continue
        email = c[27].strip().lower()
        if '@' in email:
            dominios[email.rsplit('@', 1)[1]] += 1
        if c[3] == '1' and c[10] >= desde and c[11] not in HOLDINGS:
            achados.append(c)
    return {'achados': achados, 'dominios': dominios}


def filtrar_por_cnpj(url, cnpjs):
    return {c[0]: c for c in map(campos, linhas_do_zip(url)) if c[0] in cnpjs}


def tabela(url):
    return dict((c[0], c[1]) for c in map(campos, linhas_do_zip(url)) if len(c) > 1)


DDDS = {str(d) for d in (*range(11, 20), 21, 22, 24, 27, 28, *range(31, 36), 37, 38, *range(41, 50), 51,
                         *range(53, 56), *range(61, 70), 71, *range(73, 76), 77, 79, *range(81, 90), *range(91, 100))}


def suspeito(ddd, numero):
    """Número que não existe: DDD inválido, começa com 0 ou 1, ou é um dígito só ou sequência."""
    ddd, numero = re.sub(r'\D', '', ddd).lstrip('0'), re.sub(r'\D', '', numero)
    return (ddd not in DDDS or len(numero) != 8 or numero[0] in '01' or len(set(numero)) == 1
            or numero in '0123456789' or numero in '9876543210')


def marcar_telefones(linhas):
    """Põe a coluna "aviso do telefone" depois do WhatsApp. Número em 3 ou mais empresas da lista é, quase
    sempre, do contador que abriu os CNPJs, não de quem decide."""
    partes = lambda t: (re.match(r'\((\d*)\)\s*(\d+)', t) or re.match(r'()()', '')).groups()
    conta = Counter(t for l in linhas for t in (l[8], l[9]) if t)
    novas = []
    for l in linhas:
        avisos = []
        for i, t in ((1, l[8]), (2, l[9])):
            if t and suspeito(*partes(t)):
                avisos.append(f'tel. {i} não existe')
            elif t and conta[t] >= 3:
                avisos.append(f'tel. {i} em {conta[t]} empresas: provável contador')
        novas.append(l[:11] + ['; '.join(avisos)] + l[11:])
    return novas


def whatsapp(ddd, numero):
    """Link wa.me do celular. A Receita guarda o celular com 8 dígitos, sem o 9 da frente: ele volta aqui."""
    if suspeito(ddd, numero):
        return ''
    ddd, numero = re.sub(r'\D', '', ddd).lstrip('0'), re.sub(r'\D', '', numero)
    if len(numero) == 8 and numero[0] in '6789':
        numero = '9' + numero
    return f'https://wa.me/55{ddd}{numero}' if len(ddd) == 2 and len(numero) == 9 and numero[0] == '9' else ''


def testar_site(dominio):
    """Devolve (situação, endereço final). Abre https e depois http, com e sem www, seguindo redirecionamentos."""
    contexto = ssl._create_unverified_context()  # só se quer saber se o site existe; certificado vencido conta
    for endereco in (f'https://{dominio}', f'https://www.{dominio}', f'http://{dominio}', f'http://www.{dominio}'):
        try:
            pedido = urllib.request.Request(endereco, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(pedido, timeout=10, context=contexto) as r:
                final, html = r.geturl(), r.read(200_000).decode('utf-8', 'ignore')
            if dominio.split('.')[0] not in final and re.search(r'instagram|facebook|wa\.me|whatsapp|linktr', final):
                return 'domínio leva a rede social', final
            if SEM_SITE_DE_VERDADE.search(html[:20000]):
                return 'domínio sem site de verdade', final
            return 'site no ar', final
        except urllib.error.HTTPError as erro:
            # O servidor respondeu. 4xx e 503 costumam ser bloqueio de robô (o navegador abre); 404 e 5xx, site quebrado.
            if erro.code in (404, 410) or (erro.code >= 500 and erro.code != 503):
                return 'site com erro', endereco
            return 'site no ar', endereco
        except Exception:
            continue
    return 'domínio não abre', ''


def gravar_planilha(caminho, linhas, filtros):
    """Aba Leads (uma linha por empresa, na ordem de CABECALHO) e aba Resumo, com cores por grupo."""
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    from openpyxl.utils import get_column_letter

    escuro, branco = PatternFill('solid', fgColor='1F2937'), Font(bold=True, color='FFFFFF')
    fio, link = Border(bottom=Side(style='thin', color='E5E7EB')), Font(color='2563EB', underline='single')
    cor_do_tipo = {'atende o público': Font(bold=True, color='166534'), 'provável PJ': Font(color='9CA3AF')}

    def cabecalho(celulas):
        for cel in celulas:
            cel.fill, cel.font, cel.alignment = escuro, branco, Alignment(vertical='center')

    wb = Workbook()
    ws = wb.active
    ws.title = 'Leads'
    ws.append(CABECALHO)
    cabecalho(ws[1])
    ws.row_dimensions[1].height = 26
    for linha in linhas:
        ws.append(linha)
        celulas = ws[ws.max_row]
        for cel in celulas:
            cel.border = fio
        fundo, texto = CORES[grupo(linha[0])]
        celulas[0].fill, celulas[0].font = PatternFill('solid', fgColor=fundo), Font(bold=True, color=texto)
        if linha[1] in cor_do_tipo:
            celulas[1].font = cor_do_tipo[linha[1]]
        celulas[5].number_format = 'DD/MM/YYYY'
        celulas[7].number_format = '"R$" #,##0.00'
        if celulas[11].value:
            celulas[11].font = Font(bold=True, color=CORES['conferir'][1])
        for cel, rotulo in ((celulas[10], 'abrir conversa'), (celulas[13], None)):
            if cel.value:
                cel.hyperlink, cel.font = cel.value, link
                cel.value = rotulo or cel.value
    for i, largura in enumerate(LARGURAS, 1):
        ws.column_dimensions[get_column_letter(i)].width = largura
    ws.freeze_panes = 'D2'  # cabeçalho, situação, tipo e nome ficam à vista ao rolar
    ws.auto_filter.ref = ws.dimensions

    rs = wb.create_sheet('Resumo', 0)
    rs.append(['Leads de site'])
    rs['A1'].font = Font(bold=True, size=16)
    rs.append([])
    for chave, valor in filtros.items():
        rs.append([chave, valor])
        rs.cell(rs.max_row, 1).font = Font(bold=True)
    rs.append([])
    rs.append(['Situação do site', *TIPOS, 'total'])
    cabecalho(rs[rs.max_row])
    conta = Counter((l[0], l[1]) for l in linhas)
    for s in SITUACOES:
        por_tipo = [conta[(s, t)] for t in TIPOS]
        if sum(por_tipo):
            rs.append([s, *por_tipo, sum(por_tipo)])
            fundo, texto = CORES[grupo(s)]
            rs.cell(rs.max_row, 1).fill = PatternFill('solid', fgColor=fundo)
            rs.cell(rs.max_row, 1).font = Font(color=texto, bold=True)
    rs.append(['total', *[sum(conta[(s, t)] for s in SITUACOES) for t in TIPOS], len(linhas)])
    for cel in rs[rs.max_row]:
        cel.font = Font(bold=True)
    rs.append([])
    for nome, explicacao in (('forte', 'Lead forte: sem site, ou domínio parado ou quebrado'),
                             ('conferir', 'Falta conferir no Google: o e-mail não diz se há site'),
                             ('tem site', 'Já tem site no ar')):
        rs.append(['', explicacao])
        rs.cell(rs.max_row, 1).fill = PatternFill('solid', fgColor=CORES[nome][0])
    rs.append([])
    rs.append(['Tipo "provável PJ" é palpite pelo ramo: profissional que fatura como empresa e raramente compra site.'])
    rs.cell(rs.max_row, 1).font = Font(italic=True, color='6B7280')
    for col, largura in zip('ABCDE', (40, 18, 12, 14, 10)):
        rs.column_dimensions[col].width = largura
    wb.save(caminho)


def principal():
    a = argparse.ArgumentParser()
    a.add_argument('--municipio', required=True)
    a.add_argument('--desde', required=True, help='AAAA-MM-DD')
    a.add_argument('--mes', default=date.today().strftime('%Y-%m'), help='pasta da Receita, AAAA-MM')
    a.add_argument('--saida', default=None)
    arg = a.parse_args()
    base, desde = f'{PASTA}/{arg.mes}', arg.desde.replace('-', '')
    cache = os.path.join(tempfile.gettempdir(), 'leads-cnpj', arg.mes, arg.municipio, desde)
    os.makedirs(cache, exist_ok=True)

    with cf.ThreadPoolExecutor(3) as ex:
        partes = list(ex.map(lambda i: com_cache(os.path.join(cache, f'estab{i}.json'),
                                                   lambda: estabelecimentos(f'{base}/Estabelecimentos{i}.zip',
                                                                            arg.municipio, desde)), range(10)))
    estab = [c for p in partes for c in p['achados']]
    dominios = sum((Counter(p['dominios']) for p in partes), Counter())
    cnpjs = {c[0] for c in estab}
    print(f'{len(estab)} matrizes ativas abertas desde {arg.desde}', flush=True)

    with cf.ThreadPoolExecutor(3) as ex:
        simples = ex.submit(com_cache, os.path.join(cache, 'simples.json'),
                            lambda: filtrar_por_cnpj(f'{base}/Simples.zip', cnpjs))
        cnaes = ex.submit(com_cache, os.path.join(cache, 'cnaes.json'), lambda: tabela(f'{base}/Cnaes.zip'))
        cidade = ex.submit(lambda: tabela(f'{base}/Municipios.zip').get(arg.municipio, '').title())
        emp = list(ex.map(lambda i: com_cache(os.path.join(cache, f'emp{i}.json'),
                                                lambda: filtrar_por_cnpj(f'{base}/Empresas{i}.zip', cnpjs)), range(10)))
        empresas = {k: v for p in emp for k, v in p.items()}
        simples, cnaes, cidade = simples.result(), cnaes.result(), cidade.result()

    leads, mei, nao_empresa = [], 0, 0
    for c in estab:
        e = empresas.get(c[0], [''] * 7)
        s = simples.get(c[0], [''] * 7)
        if s[4] == 'S' and s[6] in ('', '00000000'):
            mei += 1
            continue
        if not e[2].startswith('2'):  # natureza jurídica 2xxx: entidade empresarial (fora: associação, órgão público)
            nao_empresa += 1
            continue
        email = c[27].strip().lower()
        dom = email.rsplit('@', 1)[1] if '@' in email else ''
        if not dom:
            situacao = 'sem e-mail: conferir no Google'
        elif dom in GRATUITOS and CONTADOR_NO_NOME.search(email.split('@')[0]):
            situacao = 'e-mail do contador: conferir no Google'
        elif dom in GRATUITOS:
            situacao = 'sem site (e-mail gratuito)'
        elif dominios[dom] >= 5 or CARA_DE_CONTADOR.search(dom):
            situacao = 'e-mail do contador: conferir no Google'
        else:
            situacao = 'testar'
        leads.append({'c': c, 'e': e, 'email': email, 'dom': dom, 'situacao': situacao})

    testar = sorted({l['dom'] for l in leads if l['situacao'] == 'testar'})
    print(f'MEI fora: {mei}; não empresa fora: {nao_empresa}; domínios a testar: {len(testar)}', flush=True)
    with cf.ThreadPoolExecutor(16) as ex:
        testes = dict(zip(testar, ex.map(testar_site, testar)))
    for l in leads:
        if l['situacao'] == 'testar':
            l['situacao'], l['final'] = testes[l['dom']]

    porte = {'00': 'não informado', '01': 'micro', '03': 'pequena', '05': 'demais'}
    capital = lambda l: float(l['e'][4].replace(',', '.') or 0)
    leads.sort(key=lambda l: (SITUACOES.index(l['situacao']), TIPOS.index(tipo(l['c'][11])), -capital(l)))

    saida = arg.saida or f'{arg.municipio}-{arg.mes}.xlsx'
    tel = lambda d, n: f'({d}) {n}' if n.strip() else ''
    linhas = []
    for l in leads:
        c, e = l['c'], l['e']
        linhas.append([l['situacao'], tipo(c[11]), c[4] or e[1], e[1], cnaes.get(c[11], c[11]),
                       date(int(c[10][:4]), int(c[10][4:6]), int(c[10][6:8])), porte.get(e[5], e[5]), capital(l),
                       tel(c[21], c[22]), tel(c[23], c[24]), whatsapp(c[21], c[22]) or whatsapp(c[23], c[24]),
                       l['email'], l.get('final', ''),
                       ' '.join(x for x in (c[13], c[14], c[15], c[16]) if x.strip()), c[17], c[18],
                       f'{c[0]}{c[1]}{c[2]}'])
    gravar_planilha(saida, marcar_telefones(linhas), {'Município (código da Receita)': f'{cidade} ({arg.municipio})',
                                    'Abertas desde': date.fromisoformat(arg.desde).strftime('%d/%m/%Y'),
                                    'Base da Receita': arg.mes,
                                    'Fora da lista': 'MEI, filiais, holdings e o que não é empresa'})
    print(f'{len(leads)} leads em {saida}')
    print(json.dumps(Counter(l['situacao'] for l in leads), ensure_ascii=False))


if __name__ == '__main__':
    principal()
