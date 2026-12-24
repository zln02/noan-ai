from pathlib import Path
import re
B='<!--noan-back--><style>#nb-back{position:fixed;left:12px;bottom:12px;z-index:2147483000;display:flex;align-items:center;gap:7px;min-height:48px;padding:0 18px 0 13px;border-radius:24px;background:#fff;color:#16233A;font:800 17px/1 Pretendard,system-ui,"Malgun Gothic",sans-serif;text-decoration:none;box-shadow:0 0 0 1px #16233a30,0 4px 14px #0005}#nb-back svg{width:20px;height:20px}:fullscreen #nb-back,:-webkit-full-screen #nb-back{display:none}@media print{#nb-back{display:none}}</style><a id="nb-back" href="../../recipe.html#%s"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>뒤로 가기</a><script>document.getElementById("nb-back").addEventListener("click",function(e){e.stopPropagation()})</script><!--/noan-back-->'
for f in sorted(Path('make/demo').glob('*.html')):
    s=re.sub(r'<!--noan-back-->.*?<!--/noan-back-->','',f.read_text(encoding='utf-8'),flags=re.S)
    i=s.rindex('</body>');f.write_text(s[:i]+B%f.stem+s[i:],encoding='utf-8')
print('ok')
