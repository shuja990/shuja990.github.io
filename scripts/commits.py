"""Rebuilds commits.js, the data behind the seismograph on the front page.

Usage: python3 scripts/commits.py repos.txt
repos.txt holds one public repository name per line. Only commits written by
the people in AUTHORS are counted, so bots and team mates are left out.
"""
import collections, json, re, subprocess, sys, tempfile

OWNER = 'shuja990'
AUTHORS = re.compile(r'shuja', re.I)

days = collections.defaultdict(collections.Counter)
for repo in open(sys.argv[1]).read().split():
    with tempfile.TemporaryDirectory() as tmp:
        url = f'https://github.com/{OWNER}/{repo}'
        subprocess.run(['git', 'clone', '-q', '--bare', '--filter=tree:0', url, tmp], check=True)
        log = subprocess.run(['git', '-C', tmp, 'log', '--all', '--format=%ad\t%an', '--date=format:%Y-%m-%d'],
                             capture_output=True, text=True, check=True).stdout
    for line in log.splitlines():
        day, author = line.split('\t')
        if AUTHORS.search(author):
            days[day][repo] += 1

# Each entry: [day, commits, busiest repository that day]
rows = [[d, sum(c.values()), c.most_common(1)[0][0]] for d, c in sorted(days.items())]
print('const COMMITS = ' + json.dumps(rows, separators=(',', ':')) + ';')
