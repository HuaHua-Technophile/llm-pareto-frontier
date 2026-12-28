"""Read selected factual aggregates from Vals AI public benchmark figures.
Usage: python collect/vals.py PATH_TO_NEW_CANDIDATE.json
"""
from datetime import datetime, timezone, timedelta
from html.parser import HTMLParser
import json
import re
from pathlib import Path
import sys
from urllib.request import urlopen
from time import sleep

SUITES = {
    'programbench': ('ProgramBench', 200, 200),
    'fabv2-1': ('Finance Agent v2.1', 449, 449),
    'emb-v1-1': ('EMB v1.1', 51, 102),
    'legal_research': ('Legal Research Bench v2', 208, 208),
    'tax_agent_bench': ('Tax Agent Bench', 193, 193),
    'code-migration-v1-1': ('Code Migration v1.1', 40, 130),
}
MODELS = {
    'openai/gpt-6.3-astra': 'GPT-6.3 Astra',
    'openai/gpt-6.2-sol': 'GPT-6.2 Sol',
    'openai/gpt-6.1-terra': 'GPT-6.1 Terra',
    'openai/gpt-6-luna': 'GPT-6 Luna',
    'anthropic/claude-fable-5-2': 'Claude Fable 5.2',
    'google/gemini-4-neon': 'Gemini 4 Neon',
    'minimax/MiniMax-M4': 'MiniMax-M4',
    'zai/glm-5.4': 'GLM-5.4',
}

def unpack(x):
    if isinstance(x, dict):
        return {k: unpack(v) for k,v in x.items()}
    if isinstance(x,list) and len(x)==2 and isinstance(x[0],int):
        return [unpack(y) for y in x[1]] if x[0]==1 else unpack(x[1])
    return x

class Charts(HTMLParser):
    def handle_starttag(self,tag,attrs):
        props=dict(attrs).get('props') or ''
        if tag=='astro-island' and 'reasoning_effort' in props:
            view=unpack(json.loads(props)).get('benchmarkView',{})
            if 'overall' in view.get('tasks',{}):
                self.figures.append(view)

def collect(slug):
    name,n,expected=SUITES[slug]
    url='https://www.vals.ai/benchmarks/'+slug
    chart=Charts()
    chart.figures=[]
    for retry in range(4):
        try:
            with urlopen(url,timeout=20) as response:
                body=response.read().decode('utf-8')
                if slug=='programbench':
                    source=re.search(r'href="(/_astro/benchmark_view_programbench\.[\w-]+\.json)"',body)
                    with urlopen('https://www.vals.ai'+source[1],timeout=20) as stream:
                        chart.figures.append(json.load(stream))
                else:
                    chart.feed(body)
            break
        except OSError:
            if retry==3: raise
            sleep(1)
    view=chart.figures[0]
    meta=view['metadata']
    assert meta['benchmark']==name and meta['slug']==slug
    for mid,label in MODELS.items():
        r=view['tasks']['overall'].get(mid)
        if not r: continue
        effort=r['reasoning_effort'] or r['compute_effort'] or '未标注'
        if mid.startswith('openai/') and effort!='max': raise ValueError(mid)
        measured=r.get('token_tasks_measured')
        assert measured and measured<=expected
        score=round(r['accuracy'],2)
        model=label+' / Vals'+(' · '+r['provider'] if mid.startswith('zai/') else '')
        usd=round(r['cost_per_test'],4)
        note=f'计量 {measured}/{expected}。'
        if measured!=expected:
            note+=f'原榜每题 USD {usd}，计量覆盖不足，仅作旁注。'
        note+='评分标准误见 JSON。重复、完整工具费用和失败开销未核。'
        yield dict(id=model+' · '+effort,model=model,modelId=mid,vendor='Z.AI' if mid.startswith('zai/') else r['provider'],provider=r['provider'],
            region='中国' if mid.startswith(('minimax/','zai/')) else '美国',
            effort=effort,org='Vals AI',bench=name,
            domain='code' if slug in ('programbench','code-migration-v1-1') else 'office',
            score=score,raw=score,max=100,se=round(r['stderr'],3),n=n,repeats=None,
            success=None,usd=usd if measured==expected else None,
            minutes=round(r['latency']/60,2) if measured==expected else None,
            estimated=True,date=datetime.now(timezone(timedelta(hours=8))).date().isoformat(),version=meta['updated']+' / '+str(meta['version']),
            url=url,tool='Vals AI · '+name,notes=note,measured=measured,expected=expected)

if __name__=='__main__':
    records=[row for slug in SUITES for row in collect(slug)]
    assert len(records)==40
    with Path(sys.argv[1]).open('x',encoding='utf-8',newline='\n') as output:
        json.dump(records,output,ensure_ascii=False,indent=2)
        output.write('\n')
