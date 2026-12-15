"""Derive task-level statistics from two publisher sources. Python 3.10+."""
import argparse
import csv
import hashlib
import io
import json
import statistics
from pathlib import Path
from urllib.request import urlopen

ROOT = 'https://bughunt.productcompass.pm/'
GPT = {'GPT-6.3 Astra', 'GPT-6.2 Sol', 'GPT-6.1 Terra', 'GPT-6 Luna'}
EFFORT = {'low', 'medium', 'high', 'xhigh', 'max'}


def derive(board, runs, date):
    for item in board['runs']:
        if item.get('superseded'):
            continue
        model, vendor, effort = item['model'], item['vendor'], item['effort']
        if vendor == 'OpenAI':
            if model not in GPT or effort not in EFFORT or item['harness'] != 'Codex CLI':
                continue
        elif item['featured'] and item['cost_kind'] in {'list', 'bill'}:
            model = ('Claude ' if vendor == 'Anthropic' else '') + model + ' / BHB'
        else:
            continue
        matching = [r for r in runs if r['board_row'] == item['id'] and r['row_status'] == 'live']
        assert len(matching) == item['n_runs'] >= 2, item['id']
        assert all(r['model'] == item['model'] and r['effort'] == effort and
                   r['cost_kind'] == item['cost_kind'] for r in matching)
        fixed = [int(r['fixed_of_105']) for r in matching]
        costs = [float(r['cost_usd']) for r in matching if r['cost_usd']]
        times = [float(r['wall_min']) for r in matching]
        assert item['cost_usd'] > 0 and min(times) > 0
        avg = statistics.mean(fixed)
        assert abs(avg - item['fixed']) < 0.051, item['id']
        corrected = not costs
        assert corrected or len(costs)==len(matching)
        assert corrected or abs(statistics.mean(costs) - item['cost_usd']) < 0.011, item['id']
        billed = item['cost_kind'] == 'bill'
        yield dict(id=model+' · '+effort, model=model, modelId=item['model_id'], vendor=vendor,
                   region='中国' if vendor in {'DeepSeek', 'Moonshot AI'} else '美国',
                   effort=effort, org='Bug Hunt Bench', bench='Bug Hunt Bench', domain='code',
                   score=100*avg/105, raw=avg, max=105, usd=item['cost_usd'] if corrected else statistics.mean(costs),
                   minutes=statistics.mean(times), n=1, repeats=len(matching), success=None,
                   estimated=not billed, url=ROOT, date=date, version='105 / '+item['date'],
                   tool=item['harness']+' · '+item['harness_version'], costKind=item['cost_kind'],
                   notes='每轮两个仓库合为一次任务，105 个缺陷只计完全修复。费用为'+
                         ('账单或余额差。' if billed else '按用量折算。')+
                         '时长合计两仓库，不含安装与健康检查。其他开销未知。'+
                         ('采用发布者修正均费，分轮费用未公开。' if corrected else ''))


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--files', type=Path, nargs=2)
    cli.add_argument('--date', required=True)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    data = [p.read_bytes() for p in args.files] if args.files else [
        urlopen(ROOT+path, timeout=40).read() for path in ('data/benchmark.json', 'results/runs.csv')]
    for buf in data:
        print(hashlib.sha256(buf).hexdigest())
    rows = list(derive(json.loads(data[0]), list(csv.DictReader(io.StringIO(
        data[1].decode('utf-8-sig')))), args.date))
    assert len({r['id'] for r in rows}) == len(rows)
    assert {(r['model'], r['effort']) for r in rows if r['vendor']=='OpenAI'} == {
        (g, e) for g in GPT for e in EFFORT}
    with args.output.open('x', encoding='utf8', newline='\n') as out:
        json.dump(rows, out, ensure_ascii=False, indent=2)
        out.write('\n')
    print(len(rows), 'configurations')
