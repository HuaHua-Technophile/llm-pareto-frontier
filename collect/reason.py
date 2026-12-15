"""Tabulate selected derived statistics without copying the private suite or rankings."""
import argparse
import html
import json
import re
from pathlib import Path

URL = 'https://aibenchy.com/model/openai-gpt-6-2-sol-medium/'
EFFORT = ('low', 'medium', 'high', 'xhigh', 'max')
MODELS = ('GPT-6.3 Astra', 'GPT-6.2 Sol', 'GPT-6.1 Terra', 'GPT-6 Luna')


def tabulate(page, date):
    source = html.unescape(page)
    for model in MODELS:
        mid = model.lower().replace(' ', '-')
        for effort in EFFORT[:3] if model == 'GPT-6 Luna' else EFFORT:
            marker = '{"id":"openai/' + mid + '::' + effort + '"'
            matches = [json.JSONDecoder().raw_decode(source[m.start():])[0]
                       for m in re.finditer(re.escape(marker), source)]
            row, = [r for r in matches if 'categories' in r]
            cats = row['categories'].values()
            assert sum(c['total_tests'] for c in cats) == row['total_tests'] == 23
            assert all(c['total_attempts'] == 3*c['total_tests'] for c in cats)
            passed = sum(c['correct_attempts'] for c in cats)
            assert abs(passed/69 - row['avg_pass_rate']) < .0001
            assert row['total_cost_usd'] > 0
            assert abs(row['avg_answer_latency_ms']*23-row['total_answer_latency_ms']) < 1
            yield dict(id=model+' · '+effort, model=model, modelId='openai/'+mid,
                       vendor='OpenAI', region='美国', effort=effort, org='AI BENCHY',
                       bench='AI BENCHY 23', domain='general', score=round(100*passed/69, 6),
                       raw=passed, max=69, n=23, repeats=3, success=passed,
                       usd=round(row['total_cost_usd']/23, 8),
                       minutes=round(row['avg_answer_latency_ms']/60000, 6),
                       url='https://aibenchy.com'+row['href'], date=date,
                       estimated=True, fullCost=None, excludesFailures=True,
                       version='23 tests / 2026-12-14', tool='AI BENCHY API',
                       notes='11类私题，按69次作答计分。费用按站方当期整套折算价除以23题，未能核实是否含全部尝试。响应时间不代表端到端用时。')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--date', required=True)
    cli.add_argument('--source', required=True, type=Path, help='Authorised local copy of the comparison page')
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    body = args.source.read_text(encoding='utf8')
    result = list(tabulate(body, args.date))
    with args.output.open('x', encoding='utf8', newline='\n') as f:
        json.dump(result, f, indent=2, ensure_ascii=False)
        f.write('\n')
